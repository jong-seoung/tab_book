import { t, applyI18nToDOM } from "../i18n/i18n.js";
import { createLanguageDropdown } from "../i18n/LanguageToggle.js";

const GUIDE_URL = "https://jongseoung.tistory.com/380";

// 설정 패널 (가이드 링크 / 언어 / 빠른 저장 / 다크 모드)
// 예전에는 hover 로만 열리고 반투명 배경이라 뒤 내용과 겹쳐 읽기 어려웠음 → 클릭 토글 + 불투명 패널
/** @param {() => void} onLocaleChange 언어가 바뀌면 화면을 다시 그리는 콜백 */
export function renderTooltip(onLocaleChange = () => {}) {
  const host = document.getElementById("tool-tips");

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "settings-trigger";
  trigger.setAttribute("aria-haspopup", "true");
  trigger.setAttribute("aria-expanded", "false");
  trigger.innerHTML =
    '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M19.14 12.94a7.07 7.07 0 0 0 0-1.88l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7 7 0 0 0-1.63-.94l-.36-2.54A.5.5 0 0 0 13.9 2.4h-3.84a.5.5 0 0 0-.49.42l-.36 2.54c-.59.24-1.13.56-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.67 8.88a.5.5 0 0 0 .12.64l2.03 1.58a7.07 7.07 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.3.6.22l2.39-.96c.5.38 1.04.7 1.63.94l.36 2.54c.04.24.25.42.49.42h3.84c.24 0 .45-.18.49-.42l.36-2.54c.59-.24 1.13-.56 1.63-.94l2.39.96c.22.08.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/></svg>';

  const panel = document.createElement("div");
  panel.className = "settings-panel";
  panel.hidden = true;

  const setOpen = (open) => {
    panel.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  };
  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(panel.hidden);
  });
  panel.addEventListener("click", (e) => e.stopPropagation());
  document.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));

  const build = () => {
    trigger.title = t("settings");
    trigger.setAttribute("aria-label", t("settings"));
    panel.replaceChildren(buildLinks(), buildOptions(() => {
      onLocaleChange();
      build();
    }));
  };
  build();

  host.replaceChildren(trigger, panel);
}

function buildLinks() {
  const section = document.createElement("div");
  section.className = "settings-section";

  const guide = document.createElement("a");
  guide.className = "settings-link";
  guide.href = GUIDE_URL;
  guide.target = "_blank";
  guide.rel = "noopener noreferrer";
  guide.textContent = t("goToGuide");

  const shortcuts = document.createElement("a");
  shortcuts.className = "settings-link";
  shortcuts.href = "#";
  shortcuts.textContent = t("goToShortcuts");
  shortcuts.addEventListener("click", (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
  });

  section.append(guide, shortcuts);
  return section;
}

function buildOptions(onLocaleChange) {
  const section = document.createElement("div");
  section.className = "settings-section";

  const heading = document.createElement("div");
  heading.className = "settings-heading";
  heading.textContent = t("option");

  const language = createLanguageDropdown(() => {
    // 같은 데이터를 새 언어로 다시 그리기 (예전엔 loadData 재호출로 리스너가 중복 등록됐음)
    applyI18nToDOM();
    onLocaleChange();
  });

  section.append(
    heading,
    settingRow("Language", language),
    settingRow(t("quickSave"), createSwitch("quickSave", t("quickSaveDesc"))),
    settingRow(
      t("darkMode"),
      createSwitch("darkMode", "", (on) => document.body.classList.toggle("dark-mode", on))
    )
  );
  return section;
}

function settingRow(label, control) {
  const row = document.createElement("label");
  row.className = "settings-row";
  const text = document.createElement("span");
  text.textContent = label;
  row.append(text, control);
  return row;
}

/** chrome.storage.sync 의 boolean 값에 연결된 토글 스위치 */
function createSwitch(storageKey, description, onChange = () => {}) {
  const wrapper = document.createElement("span");
  wrapper.className = "switch";
  if (description) wrapper.title = description;

  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("role", "switch");

  const slider = document.createElement("span");
  slider.className = "switch-slider";
  slider.setAttribute("aria-hidden", "true");

  chrome.storage.sync.get([storageKey], (result) => {
    input.checked = result[storageKey] === true;
  });
  input.addEventListener("change", () => {
    onChange(input.checked);
    chrome.storage.sync.set({ [storageKey]: input.checked });
  });

  wrapper.append(input, slider);
  return wrapper;
}
