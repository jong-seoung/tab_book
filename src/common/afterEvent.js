// 펼친 카테고리 목록. DOM 을 다시 그려도 펼침 상태가 유지되도록 여기서 관리한다
export const expandedCategories = new Set();

// 작업 후 해당 카테고리 목록을 펼친 상태로 유지
export function openUrlListByCategory(category) {
  expandedCategories.add(category);
  const header = [...document.querySelectorAll(".category-header[data-category]")].find(
    (el) => el.dataset.category === category // 이름에 따옴표가 있어도 안전하도록 선택자 대신 비교
  );
  const urlList = header?.nextElementSibling;
  if (urlList?.classList.contains("url-list")) {
    urlList.style.display = "block";
    header.classList.add("open");
    header.setAttribute("aria-expanded", "true");
  }
}
