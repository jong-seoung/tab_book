import { addTabsToActiveCategory } from "../saveurl/urlsCRUD.js";
import { showToast } from "../common/toast.js";
import { t, translateCategoryName } from "../i18n/i18n.js";
import { getActiveCategory } from "../useState.js";

// 저장 버튼. 단축키(Alt+S / Alt+Shift+S)와 같은 범위(현재 창)를 저장한다
export function setUpAddUrlButton() {
  const save = (query) => async (e) => {
    e.stopPropagation();
    const tabs = await chrome.tabs.query(query);
    const { ok, added, nothingToSave } = await addTabsToActiveCategory(tabs);
    if (!ok) return; // 실패 안내는 commit 에서 모달로 표시
    const category = translateCategoryName(getActiveCategory());
    showToast(
      nothingToSave
        ? t("nothingToSave")
        : added === 0
        ? t("alreadySaved")
        : added === 1
          ? t("savedToCategory", { category })
          : t("savedTabsToCategory", { count: added, category })
    );
  };

  document.getElementById("save-tab").addEventListener("click", save({ active: true, currentWindow: true }));
  // 예전에는 query({}) 로 모든 창의 탭을 저장해서 단축키 동작(현재 창)과 달랐음
  document.getElementById("save-tabs").addEventListener("click", save({ currentWindow: true }));
}
