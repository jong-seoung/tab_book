import { getLocale, setLocale } from "./i18n.js";

const LANGUAGES = [
  { code: "ko", label: "한국어" },
  { code: "en", label: "English" },
];

export function createLanguageDropdown(onLanguageChange) {
  const select = document.createElement("select");
  select.className = "language-select";

  LANGUAGES.forEach(({ code, label }) => {
    const option = document.createElement("option");
    option.value = code;
    option.textContent = label;
    select.appendChild(option);
  });
  select.value = getLocale();

  select.addEventListener("change", () => {
    setLocale(select.value);
    onLanguageChange?.(select.value);
  });
  return select;
}
