// chrome.storage.sync 접근을 한 곳으로 모은 모듈 (popup / background 공용)
//
// 저장 구조
//   categories      : string[]            카테고리 순서
//   activeCategory  : string
//   "urls:<카테고리>" : {title,url}[]       카테고리별 URL 목록 (휴지통 포함)
//
// sync 저장소는 키 하나당 8KB(QUOTA_BYTES_PER_ITEM) 제한이 있어서
// 예전처럼 savedUrls 한 키에 전부 넣으면 URL 60개 안팎에서 저장이 조용히 실패한다.
// 그래서 카테고리마다 키를 나눠 저장한다. (예전 savedUrls 키는 자동 이전)

import { DEFAULT_CATEGORY, TRASH_CATEGORY } from "./constants.js";

export const URL_KEY_PREFIX = "urls:";
const LEGACY_KEY = "savedUrls";

// chrome.storage.sync 키 하나의 최대 크기(8192 bytes, 키 길이 포함)에 여유를 둔 값
const ITEM_QUOTA_BYTES = 8000;
const byteLength = (str) => new TextEncoder().encode(str).length;

/** 키 하나에 저장될 크기 (Chrome 은 키 + 값의 JSON 문자열 길이로 계산) */
export function itemBytes(category, list) {
  return byteLength(urlKey(category)) + byteLength(JSON.stringify(list));
}

/** 크기 제한을 넘으면 앞쪽(오래된) 항목부터 버려서 맞춘다. 휴지통 전용 */
export function trimToQuota(category, list) {
  let start = 0;
  while (start < list.length && itemBytes(category, list.slice(start)) > ITEM_QUOTA_BYTES) start++;
  return start === 0 ? list : list.slice(start);
}

// 저장할 의미가 없는 탭 (빈 새 탭 등)
const SKIP_URLS = new Set(["about:blank", "chrome://newtab/", "edge://newtab/"]);

export const urlKey = (category) => URL_KEY_PREFIX + category;
export const isUrlKey = (key) => key.startsWith(URL_KEY_PREFIX);

/**
 * 저장소 전체를 읽어 화면에서 쓰는 형태로 돌려준다.
 * 비어 있으면 기본값을 채우고, 예전 포맷이면 이전(migration)한다.
 * @returns {Promise<{categories: string[], savedUrls: Object<string, Array>, activeCategory: string}>}
 */
export async function readState() {
  const all = await chrome.storage.sync.get(null);

  if (all[LEGACY_KEY]) await migrateLegacy(all);

  // 예전 버전의 "같은 이름 카테고리 추가" 버그로 중복이 들어간 데이터도 정리한다
  const rawCategories = Array.isArray(all.categories) ? all.categories : [];
  let categories = [...new Set(rawCategories.filter((c) => typeof c === "string" && c && c !== TRASH_CATEGORY))];
  const savedUrls = {};
  for (const [key, value] of Object.entries(all)) {
    if (isUrlKey(key)) savedUrls[key.slice(URL_KEY_PREFIX.length)] = Array.isArray(value) ? value : [];
  }

  const fixes = {};
  if (categories.length !== rawCategories.length) fixes.categories = categories;
  if (categories.length === 0) {
    categories = [DEFAULT_CATEGORY];
    fixes.categories = categories;
  }
  categories.forEach((c) => (savedUrls[c] ??= []));
  savedUrls[TRASH_CATEGORY] ??= [];

  // 다른 기기에서 삭제됐거나 손상된 activeCategory는 첫 카테고리로 되돌린다
  let activeCategory = all.activeCategory;
  if (!categories.includes(activeCategory)) {
    activeCategory = categories[0];
    fixes.activeCategory = activeCategory;
  }

  if (Object.keys(fixes).length) await chrome.storage.sync.set(fixes);
  return { categories, savedUrls, activeCategory };
}

async function migrateLegacy(all) {
  const legacy = all[LEGACY_KEY] || {};
  const payload = {};

  // 예전 버전의 복구 버그로 카테고리 목록에서 빠져 화면에 안 보이던 URL 묶음을 되살린다
  const categories = Array.isArray(all.categories) ? [...all.categories] : [];
  for (const [category, urls] of Object.entries(legacy)) {
    if (category !== TRASH_CATEGORY && !categories.includes(category) && urls?.length > 0) {
      categories.push(category);
    }
  }
  if (categories.length !== (all.categories || []).length) {
    payload.categories = categories;
    all.categories = categories;
  }
  // 이미 새 형식 키가 있는 카테고리는 건드리지 않는다.
  // (이전이 한 번 실패했거나, 아직 업데이트 안 된 다른 기기가 예전 키를 다시 썼을 때
  //  오래된 데이터로 최신 데이터를 덮어쓰지 않기 위해)
  for (const [category, urls] of Object.entries(legacy)) {
    if (urlKey(category) in all) continue;
    payload[urlKey(category)] = urls || [];
    all[urlKey(category)] = urls || [];
  }
  try {
    if (Object.keys(payload).length) await chrome.storage.sync.set(payload);
    await chrome.storage.sync.remove(LEGACY_KEY);
  } catch (error) {
    // 실패하면 예전 키를 남겨 두고 다음에 비어 있는 카테고리만 다시 시도한다
    console.error("저장 형식 이전 실패:", error);
  }
  delete all[LEGACY_KEY];
}

/**
 * 저장소에 변경분을 쓴다. 실패(용량 초과 등)하면 throw 하지 않고 {ok:false} 를 돌려준다.
 * @param {Object} change
 * @param {Object<string, Array|null>} [change.urls] 카테고리 -> URL 목록 (null 이면 키 삭제)
 * @param {string[]} [change.categories]
 * @param {string} [change.activeCategory]
 */
export async function writeState({ urls = {}, categories, activeCategory } = {}) {
  const payload = {};
  const removeKeys = [];
  for (const [category, list] of Object.entries(urls)) {
    if (list === null) removeKeys.push(urlKey(category));
    else payload[urlKey(category)] = list;
  }
  if (categories) payload.categories = categories;
  if (activeCategory !== undefined) payload.activeCategory = activeCategory;

  try {
    if (Object.keys(payload).length) await chrome.storage.sync.set(payload);
    if (removeKeys.length) await chrome.storage.sync.remove(removeKeys);
    return { ok: true };
  } catch (error) {
    console.error("저장 실패:", error);
    return { ok: false, error };
  }
}

/** 저장소 변경 이벤트가 URL/카테고리 데이터에 관한 것인지 */
export function isDataChange(changes) {
  return Object.keys(changes).some(
    (k) => isUrlKey(k) || k === "categories" || k === "activeCategory" || k === LEGACY_KEY
  );
}

/**
 * 탭 목록을 URL 목록에 추가한 새 배열과 실제 추가된 개수를 돌려준다. (URL 기준 중복 제거)
 */
export function mergeTabs(list, tabs) {
  const next = [...(list || [])];
  const seen = new Set(next.map((item) => item.url));
  let added = 0;
  let skipped = 0;
  for (const tab of tabs) {
    if (!tab.url || SKIP_URLS.has(tab.url)) {
      skipped++;
      continue;
    }
    if (seen.has(tab.url)) continue;
    seen.add(tab.url);
    next.push({ title: tab.title || tab.url, url: tab.url });
    added++;
  }
  // skipped === tabs.length 이면 저장할 수 있는 탭이 하나도 없었다는 뜻
  return { list: next, added, nothingToSave: skipped === tabs.length };
}

/** 탭들을 카테고리에 저장 (background / 카테고리 선택 화면에서 사용) */
export async function saveTabsToCategory(category, tabs) {
  const key = urlKey(category);
  const data = await chrome.storage.sync.get(key);
  const { list, added, nothingToSave } = mergeTabs(data[key], tabs);
  if (added === 0) return { ok: true, added, nothingToSave };
  const result = await writeState({ urls: { [category]: list } });
  return { ...result, added, nothingToSave };
}
