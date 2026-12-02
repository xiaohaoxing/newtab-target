// Locale helper. All user-visible strings live in _locales/<locale>/messages.json.

/**
 * Translate a key. Substitutions use $NAME$ placeholders in the message.
 * Missing keys fall back to the key itself so a typo shows up loudly in the UI.
 */
export function t(key, substitutions) {
  try {
    const value = chrome.i18n.getMessage(key, substitutions);
    return value || key;
  } catch {
    return key;
  }
}

/** Apply translations to every element that declares a data-i18n* attribute. */
export function localizeDom(root = document) {
  for (const el of root.querySelectorAll("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of root.querySelectorAll("[data-i18n-placeholder]")) {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  }
  for (const el of root.querySelectorAll("[data-i18n-title]")) {
    el.title = t(el.dataset.i18nTitle);
  }
  const lang = (chrome.i18n.getUILanguage?.() || "en").replace("-", "_");
  document.documentElement.lang = lang;
}