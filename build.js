// 빌드 스크립트 (npm 패키지 없이 Node.js 만으로 동작)
//
//   node build.js
//
// 1) manifest.json 생성 — 개발용 "압축해제된 확장 프로그램 로드" 에 사용
//    secrets.json 에 EXTENSION_KEY 가 있으면 넣어서 확장 ID 를 고정하고, 없으면 key 없이 만든다.
// 2) dist/tab-book-<버전>.zip 생성 — Chrome 웹스토어 업로드용
//    스토어가 ID 를 관리하므로 key 는 넣지 않는다. 아래 INCLUDE 에 적힌 파일만 담는다.
// 3) 패키지 검사 — import 경로, 아이콘, _locales 메시지 키가 모두 패키지 안에 있는지 확인

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = __dirname;
const DIST = path.join(ROOT, "dist");

// 웹스토어 패키지에 들어갈 파일/폴더 (README, 템플릿, 빌드 스크립트, secrets 등은 제외)
const INCLUDE = ["popup.html", "popup.js", "background.js", "loadData.js", "css", "src", "icons", "_locales"];

function fail(message) {
  console.error(`\n빌드 실패: ${message}`);
  process.exit(1);
}

/* ---------------- manifest ---------------- */
function readSecretsKey() {
  const secretsPath = path.join(ROOT, "secrets.json");
  if (!fs.existsSync(secretsPath)) return null;
  const secrets = JSON.parse(fs.readFileSync(secretsPath, "utf-8"));
  return secrets.EXTENSION_KEY || null;
}

function buildManifest() {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.template.json"), "utf-8"));
  delete manifest.key;

  const devManifest = { ...manifest };
  const key = readSecretsKey();
  if (key) devManifest.key = key;

  fs.writeFileSync(path.join(ROOT, "manifest.json"), JSON.stringify(devManifest, null, 2) + "\n");
  console.log(`manifest.json 생성 (개발용, ${key ? "고정 ID key 포함" : "key 없음: secrets.json 없음"})`);
  return manifest; // 스토어용은 key 없음
}

/* ---------------- 파일 수집 ---------------- */
function collectFiles() {
  const files = [];
  const walk = (rel) => {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) fail(`${rel} 가 없습니다.`);
    const stat = fs.statSync(abs);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(abs).sort()) {
        if (name.startsWith(".")) continue; // .DS_Store 등
        walk(path.posix.join(rel, name));
      }
    } else {
      files.push(rel);
    }
  };
  INCLUDE.forEach(walk);
  return files;
}

/* ---------------- 패키지 검사 ---------------- */
function verify(manifest, files) {
  const has = new Set(files);
  const errors = [];

  // manifest 가 가리키는 파일
  const referenced = [
    manifest.action?.default_popup,
    manifest.background?.service_worker,
    ...Object.values(manifest.icons || {}),
  ].filter(Boolean);
  referenced.forEach((f) => !has.has(f) && errors.push(`manifest 가 참조하는 ${f} 가 패키지에 없음`));

  // JS import / HTML script·link·img 경로
  for (const file of files) {
    if (!/\.(js|html)$/.test(file)) continue;
    const text = fs.readFileSync(path.join(ROOT, file), "utf-8");
    const refs = [
      ...text.matchAll(/(?:import|export)[^'"`]*?from\s*["'](\.{1,2}\/[^"']+)["']/g),
      ...text.matchAll(/import\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g),
      ...text.matchAll(/(?:src|href)="(?!https?:|#|data:)([^"]+)"/g),
    ].map((m) => m[1]);
    for (const ref of refs) {
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), ref));
      if (!has.has(target)) errors.push(`${file} 가 참조하는 ${ref} 가 패키지에 없음`);
    }
  }

  // _locales: __MSG_x__ 키가 모든 언어에 있는지
  const msgKeys = [...JSON.stringify(manifest).matchAll(/__MSG_(\w+)__/g)].map((m) => m[1]);
  if (msgKeys.length && !manifest.default_locale) errors.push("__MSG_ 를 쓰는데 default_locale 이 없음");
  for (const file of files.filter((f) => /^_locales\/[^/]+\/messages\.json$/.test(f))) {
    let messages;
    try {
      messages = JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf-8"));
    } catch (e) {
      errors.push(`${file} JSON 오류: ${e.message}`);
      continue;
    }
    msgKeys.forEach((k) => !messages[k] && errors.push(`${file} 에 ${k} 없음`));
    const desc = messages.extDescription?.message || "";
    if (desc.length > 132) errors.push(`${file} 설명이 132자를 넘음 (${desc.length}자)`);
  }

  if (errors.length) fail("\n  - " + errors.join("\n  - "));
}

/* ---------------- zip 작성 (외부 패키지 없이) ---------------- */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function dosDateTime(date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

function createZip(entries) {
  const { time, day } = dosDateTime(new Date());
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, "utf-8"); // 항상 / 구분자 (Windows 역슬래시 경로는 스토어에서 문제)
    const compressed = zlib.deflateRawSync(data, { level: 9 });
    const useDeflate = compressed.length < data.length;
    const body = useDeflate ? compressed : data;
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 파일명
    local.writeUInt16LE(useDeflate ? 8 : 0, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, nameBuf, body);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(useDeflate ? 8 : 0, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(day, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBuf);

    offset += local.length + nameBuf.length + body.length;
  }

  const centralSize = centrals.reduce((sum, b) => sum + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);

  return Buffer.concat([...locals, ...centrals, end]);
}

/* ---------------- 실행 ---------------- */
const manifest = buildManifest();
if (!/^\d+(\.\d+){0,3}$/.test(manifest.version)) fail(`version 형식 오류: ${manifest.version}`);

const files = collectFiles();
verify(manifest, files);

const entries = [
  { name: "manifest.json", data: Buffer.from(JSON.stringify(manifest, null, 2) + "\n") },
  ...files.map((f) => ({ name: f, data: fs.readFileSync(path.join(ROOT, f)) })),
];

fs.mkdirSync(DIST, { recursive: true });
const zipPath = path.join(DIST, `tab-book-${manifest.version}.zip`);
fs.writeFileSync(zipPath, createZip(entries));

const kb = (fs.statSync(zipPath).size / 1024).toFixed(1);
console.log(`검사 통과: 파일 ${entries.length}개`);
console.log(`스토어 업로드용 → ${path.relative(ROOT, zipPath)} (${kb}KB, key 없음)`);
