import { deleteCategory, updateCategory, validateCategoryName } from "./categoryCRUD.js";
import { showCustomPrompt, showCustomAlertOnly, escapeHtml } from "../common/confirm.js";
import { t, translateCategoryName } from "../i18n/i18n.js";
import { getCategories } from "../useState.js";
import { TRASH_CATEGORY } from "../constants.js";

// 설정 메뉴는 문서 전체에 하나만 두고 재사용한다.
// (예전에는 렌더할 때마다 카테고리 수만큼 메뉴와 document 클릭 리스너가 계속 쌓였음)
let menu = null;

function getMenu() {
  if (menu) return menu;
  menu = document.createElement("div");
  menu.className = "setting-menu";
  menu.setAttribute("role", "menu");
  document.body.appendChild(menu);
  document.addEventListener("click", closeSettingMenu);
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeSettingMenu());
  return menu;
}

export function closeSettingMenu() {
  document.querySelectorAll(".category-header.menu-open").forEach((h) => h.classList.remove("menu-open"));
  if (menu) {
    menu.style.display = "none";
    menu.dataset.category = "";
  }
}

export function createSettingButton(category) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "setting-button";
  btn.title = t("categorySettings");
  btn.setAttribute("aria-label", t("categorySettings"));
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>';

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const m = getMenu();
    if (m.style.display === "block" && m.dataset.category === category) {
      closeSettingMenu();
      return;
    }
    closeSettingMenu();
    fillMenu(m, category);
    btn.closest(".category-header")?.classList.add("menu-open"); // 메뉴가 열린 동안 버튼 유지
    const rect = btn.getBoundingClientRect();
    m.style.display = "block";
    // 팝업 오른쪽 밖으로 나가지 않도록 위치 보정
    const left = Math.min(rect.left, document.documentElement.clientWidth - m.offsetWidth - 8);
    m.style.left = `${Math.max(8, left)}px`;
    m.style.top = `${rect.bottom + window.scrollY + 2}px`;
  });
  return btn;
}

function menuItem(label, className, onClick) {
  const item = document.createElement("button");
  item.type = "button";
  item.className = `setting-item ${className}`.trim();
  item.setAttribute("role", "menuitem");
  item.textContent = label;
  item.addEventListener("click", (e) => {
    e.stopPropagation();
    closeSettingMenu();
    onClick();
  });
  return item;
}

function fillMenu(m, category) {
  m.dataset.category = category;
  m.replaceChildren(
    menuItem(t("rename"), "", () => promptRename(category)),
    menuItem(t("delete"), "danger", () => promptDelete(category))
  );
}

function promptRename(category, initial = translateCategoryName(category), error = "") {
  const label = escapeHtml(translateCategoryName(category));
  const message = t("renamePrompt", { category: label }) + (error ? `<br><small class="modal-error">${escapeHtml(t(error))}</small>` : "");

  showCustomPrompt(message, initial, (value) => {
    const name = value.trim();
    if (!name || name === category || name === translateCategoryName(category)) return;
    const err = validateCategoryName(name, category);
    if (err) promptRename(category, name, err);
    else updateCategory(category, name);
  });
}

function promptDelete(category, error = false) {
  if (getCategories().filter((c) => c !== TRASH_CATEGORY).length <= 1) {
    showCustomAlertOnly(t("cannotDeleteLastCategory"));
    return;
  }
  const display = translateCategoryName(category);
  const message =
    t("deleteCategoryPrompt", { category: escapeHtml(display) }) +
    (error ? `<br><small class="modal-error">${escapeHtml(t("deleteWrongInput"))}</small>` : "");

  showCustomPrompt(message, "", (value) => {
    const input = value.trim();
    // 화면에 보이는 이름(번역명)과 실제 이름 모두 허용
    if (input === category || input === display) deleteCategory(category);
    else promptDelete(category, true);
  });
}
