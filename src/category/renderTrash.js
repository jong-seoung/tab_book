import { getSavedUrls } from "../useState.js";
import { renderUrls } from "../saveurl/renderUrls.js";
import { emptyTrash } from "../saveurl/urlsCRUD.js";
import { createTextButton } from "../common/common.js";
import { showCustomConfirm } from "../common/confirm.js";
import { createCollapsible } from "./renderCategory.js";
import { t } from "../i18n/i18n.js";
import { TRASH_CATEGORY } from "../constants.js";

export function createTrashCategory() {
  const container = document.getElementById("trashCategoryContainer");
  const count = (getSavedUrls()[TRASH_CATEGORY] || []).length;

  const wrapper = document.createElement("div");
  wrapper.className = "category-wrapper trash-wrapper";

  const header = document.createElement("div");
  header.className = "category-header trash-header";
  header.dataset.category = TRASH_CATEGORY;

  const chevron = document.createElement("span");
  chevron.className = "chevron";
  chevron.setAttribute("aria-hidden", "true");

  const title = document.createElement("span");
  title.className = "category-title";
  title.textContent = t("trash");

  const countEl = document.createElement("span");
  countEl.className = "category-count";
  countEl.textContent = count;

  const titleGroup = document.createElement("div");
  titleGroup.className = "category-title-group";
  titleGroup.append(chevron, title, countEl);

  const buttons = document.createElement("div");
  buttons.className = "category-buttons";
  const emptyBtn = createTextButton(t("emptyTrash"), "danger", () =>
    showCustomConfirm(t("emptyTrashConfirm"), (ok) => ok && emptyTrash())
  );
  emptyBtn.disabled = count === 0;
  buttons.append(emptyBtn);

  header.append(titleGroup, buttons);

  const urlList = renderUrls(TRASH_CATEGORY);
  createCollapsible(header, urlList, TRASH_CATEGORY);

  wrapper.append(header, urlList);
  container.replaceChildren(wrapper);
}
