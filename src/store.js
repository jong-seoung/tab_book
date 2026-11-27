// 화면 상태와 저장소를 함께 갱신하는 진입점 (팝업 전용)
import { getState, setState } from "./useState.js";
import { readState, writeState, trimToQuota } from "./storage.js";
import { TRASH_CATEGORY } from "./constants.js";

// 저장 중에 들어온 외부 변경 알림으로 저장소를 다시 읽으면, 아직 반영되지 않은 예전 값으로
// 화면이 잠깐 되돌아가고 그 사이 사용자가 조작하면 방금 한 변경을 덮어쓸 수 있다.
// 그래서 저장이 진행 중일 때는 동기화를 미뤘다가 마지막 저장이 끝난 뒤 한 번만 한다.
let inflight = 0;
let syncPending = false;
import { showCustomAlertOnly } from "./common/confirm.js";
import { t } from "./i18n/i18n.js";

/**
 * 화면을 먼저 갱신하고 저장소에 쓴다. 저장이 실패하면 사용자에게 알리고
 * 저장소의 실제 값으로 화면을 되돌린다. (예전에는 실패를 무시해서 데이터가 조용히 사라졌음)
 * @param {{urls?: Object<string, Array|null>, categories?: string[], activeCategory?: string}} change
 * @returns {Promise<boolean>} 저장 성공 여부
 */
export async function commit(change) {
  const { categories, activeCategory } = change;
  let { urls } = change;
  const partial = {};

  // 휴지통은 계속 쌓이기만 해서 8KB 제한에 걸리면 삭제 자체가 실패하므로 오래된 것부터 비운다
  if (urls?.[TRASH_CATEGORY]) {
    urls = { ...urls, [TRASH_CATEGORY]: trimToQuota(TRASH_CATEGORY, urls[TRASH_CATEGORY]) };
    change = { ...change, urls };
  }

  if (urls) {
    const savedUrls = { ...getState().savedUrls };
    for (const [category, list] of Object.entries(urls)) {
      if (list === null) delete savedUrls[category];
      else savedUrls[category] = list;
    }
    partial.savedUrls = savedUrls;
  }
  if (categories) partial.categories = categories;
  if (activeCategory !== undefined) partial.activeCategory = activeCategory;
  setState(partial);

  inflight++;
  let result;
  try {
    result = await writeState(change);
  } finally {
    inflight--;
  }
  if (!result.ok) {
    showCustomAlertOnly(t("storageFull"));
    syncPending = true;
  }
  if (inflight === 0 && syncPending) {
    syncPending = false;
    await syncFromStorage();
  }
  return result.ok;
}

/** 저장소 변경 알림을 받았을 때. 저장 중이면 끝난 뒤로 미룬다 */
export function requestSync() {
  if (inflight > 0) syncPending = true;
  else syncFromStorage();
}

/** 저장소 값으로 화면 상태를 맞춘다. 내용이 같으면 다시 그리지 않는다. */
export async function syncFromStorage({ force = false } = {}) {
  const next = await readState();
  if (force || JSON.stringify(next) !== JSON.stringify(getState())) setState(next);
}
