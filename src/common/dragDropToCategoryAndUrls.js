import { getCategories } from "../useState.js";
import { commit } from "../store.js";
import { moveUrlToCategory, moveUrlInsideCategory } from "../saveurl/urlsCRUD.js";

const DRAG_MIME = "application/x-tab-book";
let currentDragType = null; // "category" | "url" | null

function readDragData(e) {
  try {
    return JSON.parse(e.dataTransfer.getData(DRAG_MIME));
  } catch {
    return null; // 외부에서 끌어온 텍스트 등은 무시
  }
}

function clearDropIndicators() {
  document.querySelectorAll(".drop-target, .drop-before").forEach((el) => {
    el.classList.remove("drop-target", "drop-before");
  });
}

function createDragAndDropHandlers(element, { type, onDrop, onOver, getDragData }) {
  if (getDragData) {
    element.addEventListener("dragstart", (e) => {
      e.stopPropagation();
      currentDragType = type;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData(DRAG_MIME, JSON.stringify(getDragData()));
      element.classList.add("dragging");
    });
    element.addEventListener("dragend", () => {
      currentDragType = null;
      element.classList.remove("dragging");
      clearDropIndicators();
    });
  }

  element.addEventListener("dragover", (e) => {
    if (!currentDragType) return; // 우리 앱 드래그가 아니면 드롭 불가
    if (onOver(e) === false) return;
    e.preventDefault();
  });

  element.addEventListener("dragleave", (e) => {
    if (!element.contains(e.relatedTarget)) element.classList.remove("drop-target", "drop-before");
  });

  element.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    clearDropIndicators();
    const data = readDragData(e);
    if (data) onDrop(data);
  });
}

/* ------------------- 카테고리 헤더 ------------------- */
// 카테고리를 끌어 놓으면 순서 변경, URL 을 끌어 놓으면 그 카테고리로 이동
// header 에 data-category 가 없으면(맨 아래 더미) 맨 뒤로 보낸다
export function attachCategoryDragAndDrop(header) {
  const target = header.dataset.category;
  createDragAndDropHandlers(header, {
    type: "category",
    getDragData: target ? () => ({ type: "category", fromCategory: target }) : null,
    onOver: () => {
      if (currentDragType === "url" && !target) return false;
      header.classList.add(currentDragType === "category" ? "drop-before" : "drop-target");
    },
    onDrop: (data) => {
      if (data.type === "url") moveUrlToCategory(data.fromCategory, data.fromIndex, target);
      else if (data.type === "category") moveCategory(data.fromCategory, target);
    },
  });
}

// from 을 to 앞으로 이동 (to 가 없으면 맨 뒤)
function moveCategory(from, to) {
  if (from === to) return;
  const categories = getCategories().filter((c) => c !== from);
  const index = to === undefined ? categories.length : categories.indexOf(to);
  categories.splice(index, 0, from);
  commit({ categories });
}

/* ------------------- URL 항목 ------------------- */
export function attachUrlDragAndDropHandlers(
  urlItemDiv,
  categoryName,
  { draggable = true, droppable = true } = {}
) {
  createDragAndDropHandlers(urlItemDiv, {
    type: "url",
    getDragData: draggable
      ? () => ({ type: "url", fromCategory: categoryName, fromIndex: Number(urlItemDiv.dataset.index) })
      : null,
    onOver: () => {
      if (!droppable || currentDragType !== "url") return false;
      urlItemDiv.classList.add("drop-before");
    },
    onDrop: (data) => {
      // 카테고리를 URL 위에 놓았을 때 첫 URL 이 움직이던 버그 방지: URL 드래그만 처리
      if (data.type !== "url") return;
      const toIndex = Number(urlItemDiv.dataset.index);
      if (data.fromCategory === categoryName) {
        moveUrlInsideCategory(categoryName, data.fromIndex, toIndex);
      } else {
        moveUrlToCategory(data.fromCategory, data.fromIndex, categoryName);
      }
    },
  });
}
