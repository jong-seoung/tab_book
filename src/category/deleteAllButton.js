import { createTextButton } from "../common/common.js";
import { showCustomConfirm, escapeHtml } from "../common/confirm.js";
import { moveAllUrlsToTrash } from "../saveurl/urlsCRUD.js";
import { t, translateCategoryName } from "../i18n/i18n.js";

export function createDeleteAllButton(category, count) {
  const btn = createTextButton(t("deleteAll"), "danger", () => {
    showCustomConfirm(
      t("deleteAllConfirm", { category: escapeHtml(translateCategoryName(category)) }),
      (ok) => ok && moveAllUrlsToTrash(category)
    );
  });
  btn.disabled = count === 0;
  return btn;
}
