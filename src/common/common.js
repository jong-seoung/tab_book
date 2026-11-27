/**
 * 카테고리 헤더 등에 쓰는 작은 텍스트 버튼.
 * 색은 CSS 클래스(variant)로 지정해서 다크 모드에서도 보이게 한다.
 * (예전에는 style.color = "black" 을 인라인으로 넣어 다크 모드에서 버튼이 보이지 않았음)
 */
export function createTextButton(label, variant, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `text-btn ${variant || ""}`.trim();
  btn.textContent = label;
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation(); // 헤더 접기/펼치기 방지
    onClick(e);
  });
  return btn;
}
