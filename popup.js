// popup.js — 팝업 진입점
import { loadData } from "./loadData.js";
import { initLocale, applyI18nToDOM, t, translateCategoryName } from "./src/i18n/i18n.js";
import { readState, saveTabsToCategory } from "./src/storage.js";
import { TRASH_CATEGORY } from "./src/constants.js";

const $ = (id) => document.getElementById(id);
const VIEWS = ["main-content", "category-picker", "open-all-picker"];

// 백그라운드로 메시지를 보내고 전달될 때까지 기다린다 (바로 window.close() 하면 유실될 수 있음)
const sendToBackground = (message) => chrome.runtime.sendMessage(message).catch(() => {});

function showView(id) {
  $("loading").hidden = true;
  VIEWS.forEach((view) => ($(view).hidden = view !== id));
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
    const [, settings, localData] = await Promise.all([
      initLocale(),
      chrome.storage.sync.get(["darkMode"]),
      chrome.storage.local.get(["pendingTabs", "pendingOpenAll"]),
    ]);
    if (settings.darkMode === true) document.body.classList.add("dark-mode");
    applyI18nToDOM();

    if (localData.pendingTabs?.length > 0) {
      await chrome.storage.local.remove("pendingTabs");
      openCategoryPicker(localData.pendingTabs, false);
      return;
    }
    if (localData.pendingOpenAll) {
      await chrome.storage.local.remove("pendingOpenAll");
      openOpenAllPicker(false);
      return;
    }
    await showMain();
  } catch (error) {
    console.error("초기화 중 오류 발생:", error);
    showView("main-content");
  }
});

async function showMain() {
  showView("main-content");
  loadShortcuts();
  await loadData();
}

/* ---------------- 단축키 저장: 카테고리 선택 화면 ---------------- */
async function openCategoryPicker(pendingTabs, keepOpen) {
  showView("category-picker");
  $("picker-title").textContent = t("selectCategory");
  $("picker-tooltip1").textContent =
    pendingTabs.length > 1 ? t("pickerTabsCount", { count: pendingTabs.length }) : t("quickSaveTooltip_1");
  $("picker-tooltip2").textContent = t("quickSaveTooltip_2");

  const { categories, activeCategory } = await readState();
  $("picker-list").replaceChildren(
    ...categories
      .filter((c) => c !== TRASH_CATEGORY)
      .map((category) =>
        pickerButton(translateCategoryName(category), category === activeCategory, () =>
          savePendingToCategory(category, pendingTabs, keepOpen)
        )
      )
  );
  $("picker-list").querySelector(".is-active, button")?.focus();
}

async function savePendingToCategory(category, pendingTabs, keepOpen) {
  const result = await saveTabsToCategory(category, pendingTabs);
  const name = translateCategoryName(category);
  await sendToBackground({
    type: "NOTIFY",
    title: result.ok ? t("saveComplete") : t("saveFailed"),
    message: !result.ok
      ? t("storageFull")
      : result.nothingToSave
        ? t("nothingToSave")
        : result.added === 0
        ? t("alreadySaved")
        : result.added === 1
          ? t("savedToCategory", { category: name })
          : t("savedTabsToCategory", { count: result.added, category: name }),
  });
  if (keepOpen) await showMain();
  else window.close();
}

/* ---------------- 단축키 전체 열기: 카테고리 선택 화면 ---------------- */
async function openOpenAllPicker(keepOpen) {
  showView("open-all-picker");
  $("open-all-title").textContent = t("openAllShortcut");
  $("open-all-tooltip1").textContent = t("openAllTooltip_1");
  $("open-all-tooltip2").textContent = t("openAllTooltip_2");

  const { categories, savedUrls, activeCategory } = await readState();
  const buttons = categories
    .filter((c) => c !== TRASH_CATEGORY && savedUrls[c]?.length > 0)
    .map((category) => {
      const urls = savedUrls[category].map((item) => item.url);
      return pickerButton(
        `${translateCategoryName(category)} (${urls.length})`,
        category === activeCategory,
        async () => {
          await sendToBackground({ type: "OPEN_URLS", urls });
          if (keepOpen) await showMain();
          else window.close();
        }
      );
    });

  if (buttons.length === 0) {
    const empty = document.createElement("p");
    empty.className = "picker-empty";
    empty.textContent = t("noUrlsToOpen");
    buttons.push(empty);
  }
  $("open-all-list").replaceChildren(...buttons);
  $("open-all-list").querySelector(".is-active, button")?.focus();
}

function pickerButton(label, isActive, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = isActive ? "picker-btn is-active" : "picker-btn";
  btn.textContent = label;
  btn.addEventListener("click", onClick, { once: true });
  return btn;
}

function loadShortcuts() {
  chrome.commands.getAll((commands) => {
    const map = { "save-current-tab": "shortcut-save-tab", "save-all-tabs": "shortcut-save-tabs" };
    for (const cmd of commands) {
      const el = map[cmd.name] && $(map[cmd.name]);
      if (el) el.textContent = cmd.shortcut || "";
    }
  });
}

// 팝업이 열린 상태에서 단축키로 저장/전체열기 요청이 들어올 때
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;

  const pendingTabs = changes.pendingTabs?.newValue;
  if (pendingTabs?.length > 0) {
    chrome.storage.local.remove("pendingTabs");
    openCategoryPicker(pendingTabs, true);
  }
  if (changes.pendingOpenAll?.newValue === true) {
    chrome.storage.local.remove("pendingOpenAll");
    openOpenAllPicker(true);
  }
});
