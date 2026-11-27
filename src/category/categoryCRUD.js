import { getCategories, getSavedUrls, getActiveCategory } from "../useState.js";
import { commit } from "../store.js";
import { DEFAULT_CATEGORY, TRASH_CATEGORY } from "../constants.js";
import { translateCategoryName } from "../i18n/i18n.js";
import { expandedCategories } from "../common/afterEvent.js";

/**
 * 새 이름이 쓸 수 있는지 검사. 쓸 수 없으면 i18n 키를 돌려준다.
 * 같은 이름을 허용하면 기존 카테고리의 URL 이 빈 배열로 덮어써져 사라진다.
 */
export function validateCategoryName(name, currentName = null) {
  if (!name) return "invalidCategoryName";
  if (name === TRASH_CATEGORY || name === translateCategoryName(TRASH_CATEGORY)) return "invalidCategoryName";
  const taken = getCategories().some(
    (c) => c !== currentName && (c === name || translateCategoryName(c) === name)
  );
  return taken ? "categoryExists" : null;
}

export function changeActiveCategory(category) {
  return commit({ activeCategory: category });
}

export function addCategory(name) {
  return commit({
    categories: [...getCategories(), name],
    urls: { [name]: [] },
  });
}

export function updateCategory(oldName, newName) {
  // 이름이 바뀌어도 펼침 상태 유지
  if (expandedCategories.delete(oldName)) expandedCategories.add(newName);
  const savedUrls = getSavedUrls();
  const active = getActiveCategory();
  // 휴지통 항목의 원래 카테고리 이름도 같이 바꿔야 복구가 제자리로 된다
  const trash = (savedUrls[TRASH_CATEGORY] || []).map((item) =>
    item.beforeCategory === oldName ? { ...item, beforeCategory: newName } : item
  );

  return commit({
    categories: getCategories().map((c) => (c === oldName ? newName : c)),
    urls: { [newName]: savedUrls[oldName] || [], [oldName]: null, [TRASH_CATEGORY]: trash },
    ...(active === oldName ? { activeCategory: newName } : {}),
  });
}

// 카테고리 삭제. 안의 URL 은 영구 삭제하지 않고 휴지통으로 옮긴다
// (복구 시 원래 카테고리가 없으면 활성 카테고리로 돌아간다)
export function deleteCategory(category) {
  const savedUrls = getSavedUrls();
  const categories = getCategories().filter((c) => c !== category);
  const active = getActiveCategory();
  const moved = (savedUrls[category] || []).map((item) => ({ ...item, beforeCategory: category }));
  return commit({
    categories,
    urls: { [category]: null, [TRASH_CATEGORY]: [...(savedUrls[TRASH_CATEGORY] || []), ...moved] },
    ...(active === category ? { activeCategory: categories[0] || DEFAULT_CATEGORY } : {}),
  });
}
