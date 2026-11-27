import { createTextButton } from "../common/common.js";
import { getSavedUrls } from "../useState.js";
import { t } from "../i18n/i18n.js";

export function createOpenAllButton(category, count) {
  const btn = createTextButton(t("openAll"), "", () => {
    const urls = (getSavedUrls()[category] || []).map((item) => item.url);
    if (urls.length === 0) return;
    chrome.runtime.sendMessage({ type: "OPEN_URLS", urls });
  });
  btn.disabled = count === 0;
  return btn;
}
