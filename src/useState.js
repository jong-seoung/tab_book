// 팝업 화면 상태 (단일 스토어)
// - setState 한 번에 렌더 한 번
// - subscribe 는 Set 으로 관리해서 같은 함수를 여러 번 등록해도 한 번만 호출된다
import { DEFAULT_CATEGORY } from "./constants.js";

let state = {
  categories: [DEFAULT_CATEGORY],
  savedUrls: {},
  activeCategory: DEFAULT_CATEGORY,
};
const listeners = new Set();

export const getState = () => state;
export const getCategories = () => state.categories;
export const getSavedUrls = () => state.savedUrls;
export const getActiveCategory = () => state.activeCategory;

export function setState(partial) {
  state = { ...state, ...partial };
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
