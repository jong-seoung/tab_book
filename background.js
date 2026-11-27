import { initLocale, t, translateCategoryName } from "./src/i18n/i18n.js";
import { readState, saveTabsToCategory } from "./src/storage.js";

function notify(title, message) {
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icons/icon128.png",
    title,
    message,
    priority: 2,
  });
}

function savedMessage(result, category) {
  const name = translateCategoryName(category);
  if (!result.ok) return t("storageFull").replace(/<[^>]+>/g, " ");
  if (result.nothingToSave) return t("nothingToSave");
  if (result.added === 0) return t("alreadySaved");
  if (result.added === 1) return t("savedToCategory", { category: name });
  return t("savedTabsToCategory", { count: result.added, category: name });
}

async function quickSave(tabs) {
  const { activeCategory } = await readState();
  const result = await saveTabsToCategory(activeCategory, tabs);
  notify(result.ok ? t("saveComplete") : t("saveFailed"), savedMessage(result, activeCategory));
}

// 단축키 처리
chrome.commands.onCommand.addListener(async (command) => {
  // 서비스 워커는 언제든 다시 시작되고, 팝업에서 언어를 바꿔도 이 컨텍스트에는 반영되지 않으므로 매번 읽는다
  await initLocale();

  if (command === "open-popup") {
    chrome.action.openPopup().catch(() => {});
    return;
  }

  if (command === "open-all-tabs") {
    await chrome.storage.local.set({ pendingOpenAll: true });
    chrome.action.openPopup().catch(() => chrome.storage.local.remove("pendingOpenAll"));
    return;
  }

  if (command !== "save-current-tab" && command !== "save-all-tabs") return;

  const { quickSave: isQuickSave } = await chrome.storage.sync.get(["quickSave"]);
  const query =
    command === "save-current-tab"
      ? { active: true, lastFocusedWindow: true, windowType: "normal" }
      : { lastFocusedWindow: true, windowType: "normal" };
  const tabs = (await chrome.tabs.query(query)).map((tab) => ({ title: tab.title, url: tab.url }));
  if (tabs.length === 0) return;

  if (isQuickSave === true) {
    await quickSave(tabs);
    return;
  }

  // 빠른 저장 OFF: 탭 정보를 임시 저장하고 팝업에서 카테고리를 고르게 한다
  await chrome.storage.local.set({ pendingTabs: tabs });
  try {
    await chrome.action.openPopup();
  } catch {
    // 팝업을 열 수 없는 상황(포커스된 창 없음 등)이면 남은 pendingTabs 가 다음에 엉뚱하게
    // 뜨지 않도록 지우고, 활성화 카테고리에 바로 저장한다
    await chrome.storage.local.remove("pendingTabs");
    await quickSave(tabs);
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "NOTIFY") {
    notify(message.title, String(message.message || "").replace(/<[^>]+>/g, " "));
  } else if (message.type === "OPEN_URLS") {
    const urls = (message.urls || []).filter(Boolean);
    if (urls.length === 0) return;
    initLocale().then(() => {
      // 첫 탭만 활성화하고 나머지는 백그라운드로 열어 포커스가 계속 튀지 않게 한다
      urls.forEach((url, i) => chrome.tabs.create({ url, active: i === 0 }));
      notify(t("openAllComplete"), t("openedTabsCount", { count: urls.length }));
    });
  }
});
