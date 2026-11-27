import { getCategories, getSavedUrls } from "../useState.js";
import { attachCategoryDragAndDrop } from "../common/dragDropToCategoryAndUrls.js";
import { createDeleteAllButton } from "./deleteAllButton.js";
import { createOpenAllButton } from "./openAllButton.js";
import { createSettingButton, closeSettingMenu } from "./settingButton.js";
import { addCategory, validateCategoryName } from "./categoryCRUD.js";
import { renderUrls } from "../saveurl/renderUrls.js";
import { t, translateCategoryName } from "../i18n/i18n.js";
import { expandedCategories } from "../common/afterEvent.js";
import { TRASH_CATEGORY } from "../constants.js";

export function renderCategories() {
  const savedUrls = getSavedUrls();
  const categoryContainer = document.getElementById("categoryContainer");

  closeSettingMenu();
  categoryContainer.replaceChildren();

  getCategories()
    .filter((category) => category !== TRASH_CATEGORY)
    .forEach((category) => {
      categoryContainer.appendChild(createCategoryWrapper(category, savedUrls[category] || []));
    });

  // 맨 아래 드롭 영역: 카테고리를 끌어 놓으면 맨 뒤로 이동
  const dropTail = document.createElement("div");
  dropTail.className = "category-wrapper dummy-category-wrapper";
  attachCategoryDragAndDrop(dropTail);
  categoryContainer.appendChild(dropTail);
}

/** 접기/펼치기 가능한 섹션 (일반 카테고리와 휴지통 공용) */
export function createCollapsible(header, urlList, key) {
  const setOpen = (open) => {
    urlList.style.display = open ? "block" : "none";
    header.setAttribute("aria-expanded", String(open));
    header.classList.toggle("open", open);
    if (open) expandedCategories.add(key);
    else expandedCategories.delete(key);
  };
  setOpen(expandedCategories.has(key));

  header.tabIndex = 0;
  header.setAttribute("role", "button");
  header.addEventListener("click", () => setOpen(urlList.style.display !== "block"));
  header.addEventListener("keydown", (e) => {
    if (e.target !== header) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      header.click();
    }
  });
  return setOpen;
}

function createCategoryWrapper(category, urls) {
  const wrapper = document.createElement("div");
  wrapper.className = "category-wrapper";

  const header = createCategoryHeader(category, urls);
  const urlList = renderUrls(category);
  createCollapsible(header, urlList, category);

  wrapper.append(header, urlList);
  return wrapper;
}

function createCategoryHeader(category, urls) {
  const header = document.createElement("div");
  header.className = "category-header";
  header.draggable = true;
  header.dataset.category = category;
  attachCategoryDragAndDrop(header);

  const chevron = document.createElement("span");
  chevron.className = "chevron";
  chevron.setAttribute("aria-hidden", "true");

  const title = document.createElement("span");
  title.className = "category-title";
  title.textContent = translateCategoryName(category);
  title.title = translateCategoryName(category);

  const count = document.createElement("span");
  count.className = "category-count";
  count.textContent = urls.length;

  const titleGroup = document.createElement("div");
  titleGroup.className = "category-title-group";
  titleGroup.append(chevron, title, count);

  // 동작 버튼은 hover/포커스 때만 오른쪽에 겹쳐 보여서 평소엔 이름이 줄 전체를 쓴다
  const buttons = document.createElement("div");
  buttons.className = "category-buttons";
  buttons.append(
    createOpenAllButton(category, urls.length),
    createDeleteAllButton(category, urls.length),
    createSettingButton(category)
  );

  header.append(titleGroup, buttons);
  return header;
}

// + 버튼 (카테고리 추가). 팝업 생애 동안 한 번만 초기화된다
export function createAddCategoryButton() {
  const addCategoryBtn = document.getElementById("addCategoryBtn");
  const newCategoryInput = document.getElementById("newCategoryInput");
  const input = document.getElementById("newCategory");
  const confirmBtn = document.getElementById("confirmAddCategoryBtn");
  const errorText = document.getElementById("newCategoryError");

  const show = () => {
    newCategoryInput.style.display = "flex";
    addCategoryBtn.style.display = "none";
    input.focus();
  };
  const hide = () => {
    newCategoryInput.style.display = "none";
    addCategoryBtn.style.display = "";
    input.value = "";
    errorText.textContent = "";
  };
  const submit = () => {
    const name = input.value.trim();
    const error = validateCategoryName(name);
    if (error) {
      errorText.textContent = t(error);
      input.focus();
      return;
    }
    addCategory(name);
    hide();
  };

  addCategoryBtn.addEventListener("click", show);
  confirmBtn.addEventListener("click", submit);
  input.addEventListener("input", () => (errorText.textContent = ""));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) submit();
    else if (e.key === "Escape") hide();
  });

  // 입력 영역 밖을 클릭하면 닫기
  document.addEventListener("click", (e) => {
    if (newCategoryInput.style.display !== "flex") return;
    if (!newCategoryInput.contains(e.target) && !addCategoryBtn.contains(e.target)) hide();
  });
}
