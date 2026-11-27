import { getActiveCategory, getCategories, getSavedUrls } from "../useState.js";
import { commit } from "../store.js";
import { mergeTabs } from "../storage.js";
import { TRASH_CATEGORY } from "../constants.js";
import { openUrlListByCategory } from "../common/afterEvent.js";

const listOf = (category) => getSavedUrls()[category] || [];

// "naver.com" 처럼 스킴 없이 입력하면 확장 프로그램 내부 경로로 열리므로 https:// 를 붙인다
export function normalizeUrl(url) {
  const trimmed = url.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

// 팝업 버튼으로 탭 저장
export async function addTabsToActiveCategory(tabs) {
  const category = getActiveCategory();
  const { list, added, nothingToSave } = mergeTabs(listOf(category), tabs);
  const ok = added === 0 || (await commit({ urls: { [category]: list } }));
  openUrlListByCategory(category);
  return { ok, added, nothingToSave };
}

// 제목 / URL 수정
export async function updateUrlItem(category, element, newTitle, newUrl) {
  const list = listOf(category).map((item) =>
    item === element ? { ...item, title: newTitle, url: normalizeUrl(newUrl) } : item
  );
  await commit({ urls: { [category]: list } });
  openUrlListByCategory(category);
}

// x 버튼: 일반 카테고리 -> 휴지통으로 이동 / 휴지통 -> 영구 삭제
export async function deleteUrlToButtonX(category, element) {
  const trash = listOf(TRASH_CATEGORY);

  if (category === TRASH_CATEGORY) {
    await commit({ urls: { [TRASH_CATEGORY]: trash.filter((item) => item !== element) } });
  } else {
    const remaining = listOf(category).filter((item) => item !== element);
    const alreadyInTrash = trash.some(
      (item) => item.url === element.url && item.beforeCategory === category
    );
    const nextTrash = alreadyInTrash ? trash : [...trash, { ...element, beforeCategory: category }];
    await commit({ urls: { [category]: remaining, [TRASH_CATEGORY]: nextTrash } });
  }
  openUrlListByCategory(category);
}

// 휴지통에서 복구. 원래 카테고리가 삭제됐으면 활성 카테고리로 복구한다
// (예전에는 화면에 없는 카테고리 키로 들어가 데이터가 보이지 않게 사라졌음)
export async function restoreUrlToButton(element) {
  const { beforeCategory, ...restored } = element;
  const target = getCategories().includes(beforeCategory) ? beforeCategory : getActiveCategory();

  const trash = listOf(TRASH_CATEGORY).filter((item) => item !== element);
  const targetList = listOf(target);
  const exists = targetList.some((item) => item.url === restored.url);

  await commit({
    urls: {
      [TRASH_CATEGORY]: trash,
      [target]: exists ? targetList : [...targetList, restored],
    },
  });
  openUrlListByCategory(TRASH_CATEGORY);
  openUrlListByCategory(target);
}

// 카테고리의 URL 전체를 휴지통으로
export async function moveAllUrlsToTrash(category) {
  const moved = listOf(category).map((item) => ({ ...item, beforeCategory: category }));
  if (moved.length === 0) return;
  await commit({
    urls: { [category]: [], [TRASH_CATEGORY]: [...listOf(TRASH_CATEGORY), ...moved] },
  });
  openUrlListByCategory(category);
}

export async function emptyTrash() {
  await commit({ urls: { [TRASH_CATEGORY]: [] } });
}

// 다른 카테고리 헤더로 드롭: 맨 뒤에 추가
export async function moveUrlToCategory(fromCategory, fromIndex, toCategory) {
  if (!toCategory || fromCategory === toCategory) return;
  const from = [...listOf(fromCategory)];
  const [moved] = from.splice(fromIndex, 1);
  if (!moved) return;
  const { beforeCategory, ...item } = moved; // 휴지통에서 끌어온 경우 흔적 제거
  await commit({ urls: { [fromCategory]: from, [toCategory]: [...listOf(toCategory), item] } });
  openUrlListByCategory(fromCategory);
  openUrlListByCategory(toCategory);
}

// 같은 카테고리 안에서 순서 변경: toIndex 항목 앞에 끼워 넣는다 (toIndex === length 면 맨 뒤)
export async function moveUrlInsideCategory(category, fromIndex, toIndex) {
  const list = [...listOf(category)];
  if (fromIndex === toIndex || !list[fromIndex]) return;
  const [moved] = list.splice(fromIndex, 1);
  list.splice(fromIndex < toIndex ? toIndex - 1 : toIndex, 0, moved);
  await commit({ urls: { [category]: list } });
  openUrlListByCategory(category);
}
