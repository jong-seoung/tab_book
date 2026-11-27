import { getSavedUrls } from "../useState.js";
import { deleteUrlToButtonX, restoreUrlToButton, updateUrlItem } from "./urlsCRUD.js";
import { attachUrlDragAndDropHandlers } from "../common/dragDropToCategoryAndUrls.js";
import { showUrlEditModal } from "../common/confirm.js";
import { t } from "../i18n/i18n.js";
import { TRASH_CATEGORY } from "../constants.js";

const FALLBACK_ICON = "icons/icon16.png";
const EDIT_ICON_SVG =
  '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zm17.7-10.2a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>';

export function renderUrls(category) {
  const urls = getSavedUrls()[category] || [];
  const isTrash = category === TRASH_CATEGORY;

  const urlList = document.createElement("div");
  urlList.className = "url-list";

  if (urls.length === 0) {
    const empty = document.createElement("div");
    empty.className = "url-list-empty";
    empty.textContent = isTrash ? t("trashEmpty") : t("noSavedUrls");
    urlList.appendChild(empty);
    // 비어 있는 카테고리에도 URL 을 끌어다 놓을 수 있게 드롭 영역 유지
    if (!isTrash) urlList.appendChild(createDropTail(category, 0));
    return urlList;
  }

  urls.forEach((item, index) => {
    urlList.appendChild(createUrlItem(category, item, index, isTrash));
  });

  if (!isTrash) urlList.appendChild(createDropTail(category, urls.length));
  return urlList;
}

function createFavicon(url) {
  const favicon = document.createElement("img");
  favicon.className = "url-favicon";
  favicon.alt = "";
  // 대체 아이콘도 실패하면 onerror 가 무한 반복되므로 한 번만 시도
  favicon.onerror = () => {
    favicon.onerror = null;
    favicon.src = chrome.runtime.getURL(FALLBACK_ICON);
  };
  try {
    const { hostname } = new URL(url);
    favicon.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=32`;
  } catch {
    favicon.src = chrome.runtime.getURL(FALLBACK_ICON);
  }
  return favicon;
}

function createIconButton(className, label, content, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `url-action ${className}`;
  btn.title = label;
  btn.setAttribute("aria-label", label);
  if (content.startsWith("<svg")) btn.innerHTML = content;
  else btn.textContent = content;
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });
  return btn;
}

function createUrlItem(category, item, index, isTrash) {
  const div = document.createElement("div");
  div.className = isTrash ? "url-item trash-item" : "url-item";
  div.draggable = true;
  div.dataset.index = index;
  attachUrlDragAndDropHandlers(div, category, { droppable: !isTrash });

  // 링크: 클릭 시 새 탭에서 열기 (휴지통은 href+리스너가 함께 있어 두 번 열리던 문제 수정)
  const link = document.createElement("button");
  link.type = "button";
  link.className = "url-link";
  link.textContent = item.title || item.url;
  link.title = `${item.title || ""}\n${item.url}`.trim();
  link.addEventListener("click", () => chrome.tabs.create({ url: item.url }));

  const linkWrapper = document.createElement("div");
  linkWrapper.className = "url-link-wrapper";
  linkWrapper.append(createFavicon(item.url), link);

  const actions = document.createElement("div");
  actions.className = "url-actions";

  if (isTrash) {
    const restoreBtn = createIconButton("restoreBtn", t("restore"), t("restore"), () =>
      restoreUrlToButton(item)
    );
    actions.append(restoreBtn);
  } else {
    const editBtn = createIconButton("editBtn", t("edit"), EDIT_ICON_SVG, () =>
      showUrlEditModal(item, (newTitle, newUrl) => updateUrlItem(category, item, newTitle, newUrl))
    );
    actions.append(editBtn);
  }
  actions.append(
    createIconButton("deleteBtn", isTrash ? t("deletePermanently") : t("delete"), "✕", () =>
      deleteUrlToButtonX(category, item)
    )
  );

  div.append(linkWrapper, actions);
  return div;
}

// 목록 맨 끝 드롭 영역 (맨 뒤로 이동)
function createDropTail(category, index) {
  const tail = document.createElement("div");
  tail.className = "url-item url-drop-tail";
  tail.dataset.index = index;
  tail.draggable = false;
  attachUrlDragAndDropHandlers(tail, category, { draggable: false });
  return tail;
}
