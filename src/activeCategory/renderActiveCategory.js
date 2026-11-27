import { getCategories, getActiveCategory } from "../useState.js";
import { changeActiveCategory } from "../category/categoryCRUD.js";
import { translateCategoryName } from "../i18n/i18n.js";
import { TRASH_CATEGORY } from "../constants.js";

const getList = () => document.getElementById("categoryList");
const getToggle = () => document.getElementById("activeCategoryToggle");

function setDropdownOpen(open) {
  getList().classList.toggle("open", open);
  getToggle().setAttribute("aria-expanded", String(open));
}

export function renderActiveCategory() {
  const list = getList();
  const active = getActiveCategory();
  document.getElementById("currentCategory").textContent = translateCategoryName(active);

  list.replaceChildren(
    ...getCategories()
      .filter((category) => category !== TRASH_CATEGORY)
      .map((category) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "category-item";
        item.setAttribute("role", "option");
        item.textContent = translateCategoryName(category);
        if (category === active) {
          item.classList.add("selected");
          item.setAttribute("aria-selected", "true");
        }
        item.addEventListener("click", (e) => {
          e.stopPropagation();
          setDropdownOpen(false);
          if (category !== active) changeActiveCategory(category);
        });
        return item;
      })
  );
}

// 팝업 생애 동안 한 번만 호출 (여러 번 등록되면 토글이 두 번 일어나 드롭다운이 열리지 않던 버그)
export function initCategoryDropdownEvent() {
  getToggle().addEventListener("click", (e) => {
    e.stopPropagation();
    setDropdownOpen(!getList().classList.contains("open"));
  });
  document.addEventListener("click", (e) => {
    if (!getList().contains(e.target)) setDropdownOpen(false);
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && setDropdownOpen(false));
}
