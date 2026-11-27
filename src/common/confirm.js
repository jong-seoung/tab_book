import { t } from "../i18n/i18n.js";

// 사용자 입력(카테고리 이름, URL 제목 등)을 innerHTML 에 넣기 전에 반드시 이스케이프
export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * 공통 모달. contentHTML 은 호출부에서 이스케이프된 값만 넣어야 한다.
 * - 바깥 클릭 / Esc : onCancel
 * - 닫힐 때 문서 keydown 리스너도 함께 정리
 */
function createModal(contentHTML, onCancel) {
  document.querySelector(".custom-modal")?.close();

  const modal = document.createElement("div");
  modal.className = "custom-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.innerHTML = `<div class="custom-modal-content">${contentHTML}</div>`;

  const onKeydown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      cancel();
    }
  };

  function close() {
    document.removeEventListener("keydown", onKeydown, true);
    modal.remove();
  }
  function cancel() {
    close();
    onCancel();
  }

  modal.close = close;
  modal.cancel = cancel;
  modal.addEventListener("click", (e) => {
    if (e.target === modal) cancel();
  });
  document.addEventListener("keydown", onKeydown, true);
  document.body.appendChild(modal);
  return modal;
}

// 한글 IME 조합 중 Enter 는 무시 (조합 확정용 Enter 로 제출되는 문제 방지)
const isSubmitKey = (e) => e.key === "Enter" && !e.isComposing && e.keyCode !== 229;

function buttonsHTML(withCancel = true) {
  return `
    <div class="custom-modal-buttons">
      <button type="button" class="modal-btn primary" data-action="ok">${escapeHtml(t("confirm"))}</button>
      ${withCancel ? `<button type="button" class="modal-btn" data-action="cancel">${escapeHtml(t("cancel"))}</button>` : ""}
    </div>`;
}

/** message 는 신뢰된 번역 문자열(줄바꿈용 <br> 허용). 사용자 값은 t() 파라미터로 넘기기 전에 escapeHtml 할 것 */
export function showCustomConfirm(message, onConfirm, onCancel = () => {}) {
  const modal = createModal(`<p>${message}</p>${buttonsHTML()}`, () => onCancel(false));
  const okBtn = modal.querySelector('[data-action="ok"]');
  okBtn.addEventListener("click", () => {
    modal.close();
    onConfirm(true);
  });
  modal.querySelector('[data-action="cancel"]').addEventListener("click", () => modal.cancel());
  okBtn.focus();
}

export function showCustomAlertOnly(message, onClose = () => {}) {
  const modal = createModal(`<p>${message}</p>${buttonsHTML(false)}`, onClose);
  const okBtn = modal.querySelector('[data-action="ok"]');
  okBtn.addEventListener("click", () => {
    modal.close();
    onClose();
  });
  okBtn.focus();
}

export function showCustomPrompt(message, defaultValue, onSubmit, onCancel = () => {}) {
  const modal = createModal(
    `<p>${message}</p>
     <input type="text" class="modal-input" id="promptInput" value="${escapeHtml(defaultValue)}">
     ${buttonsHTML()}`,
    onCancel
  );

  const input = modal.querySelector("#promptInput");
  const submit = () => {
    modal.close();
    onSubmit(input.value);
  };

  modal.querySelector('[data-action="ok"]').addEventListener("click", submit);
  modal.querySelector('[data-action="cancel"]').addEventListener("click", () => modal.cancel());
  input.addEventListener("keydown", (e) => {
    if (isSubmitKey(e)) submit();
  });
  input.focus();
  input.select();
}

export function showUrlEditModal(item, onSubmit, onCancel = () => {}) {
  const modal = createModal(
    `<div class="url-edit-modal-inner">
       <label for="editTitleInput">${escapeHtml(t("editTitle"))}</label>
       <input type="text" class="modal-input" id="editTitleInput" value="${escapeHtml(item.title || item.url)}">
       <label for="editUrlInput">${escapeHtml(t("editUrl"))}</label>
       <input type="text" class="modal-input" id="editUrlInput" value="${escapeHtml(item.url)}">
     </div>
     ${buttonsHTML()}`,
    onCancel
  );
  modal.querySelector(".custom-modal-content").classList.add("compact");

  const titleInput = modal.querySelector("#editTitleInput");
  const urlInput = modal.querySelector("#editUrlInput");

  const submit = () => {
    const newTitle = titleInput.value.trim();
    const newUrl = urlInput.value.trim();
    if (!newUrl) {
      urlInput.focus();
      return;
    }
    modal.close();
    onSubmit(newTitle || newUrl, newUrl);
  };

  modal.querySelector('[data-action="ok"]').addEventListener("click", submit);
  modal.querySelector('[data-action="cancel"]').addEventListener("click", () => modal.cancel());
  [titleInput, urlInput].forEach((input) =>
    input.addEventListener("keydown", (e) => {
      if (isSubmitKey(e)) submit();
    })
  );
  titleInput.focus();
  titleInput.select();
}
