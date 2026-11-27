import { createTrashCategory } from "./src/category/renderTrash.js";
import { setUpAddUrlButton } from "./src/activeCategory/saveButton.js";
import { renderTooltip } from "./src/user/toolTip.js";
import { renderActiveCategory, initCategoryDropdownEvent } from "./src/activeCategory/renderActiveCategory.js";
import { renderCategories, createAddCategoryButton } from "./src/category/renderCategory.js";
import { subscribe } from "./src/useState.js";
import { syncFromStorage, requestSync } from "./src/store.js";
import { isDataChange } from "./src/storage.js";

let initialized = false;

function renderAll() {
  renderActiveCategory();
  renderCategories();
  createTrashCategory();
}

/**
 * 메인 화면 초기화. 여러 번 호출돼도 이벤트/구독은 한 번만 등록되고 데이터만 다시 읽는다.
 * (예전에는 호출될 때마다 리스너가 중복 등록돼 드롭다운이 열리지 않고 메뉴가 계속 쌓였음)
 */
export async function loadData() {
  const firstLoad = !initialized;
  if (firstLoad) {
    initialized = true;
    subscribe(renderAll);
    initCategoryDropdownEvent();
    createAddCategoryButton();
    setUpAddUrlButton();
    renderTooltip(renderAll);

    // 백그라운드 단축키 저장, 다른 기기 동기화 등 외부 변경을 화면에 반영
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "sync" && isDataChange(changes)) requestSync();
    });
  }
  await syncFromStorage({ force: firstLoad });
}

