// Locale helper. All user-visible strings live in _locales/<locale>/messages.json.
//
// Language resolution is Chrome's, not ours: `chrome.i18n.getMessage` already returns
// the best match for the extension's UI locale (falling back to `default_locale`).
// We only pick a *supported* locale here, so that a user whose browser runs in, say,
// Japanese still gets the English page instead of a half-translated one.

const SUPPORTED = ["en", "zh_CN"];

/** Chrome's UI language mapped onto one of the locales we ship (e.g. "zh-CN" -> "zh_CN"). */
export function resolveLocale() {
  const raw = (chrome.i18n.getUILanguage?.() || "en").toLowerCase().replace("-", "_");
  if (SUPPORTED.includes(raw)) return raw;
  const base = raw.split("_")[0];
  const match = SUPPORTED.find((l) => l === base || l.split("_")[0] === base);
  return match || "en";
}

/**
 * Translate a key.
 * Missing keys fall back to the key itself so a typo shows up loudly in the UI.
 */
export function t(key) {
  try {
    return chrome.i18n.getMessage(key) || key;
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
  const locale = resolveLocale();
  document.documentElement.lang = locale.replace("_", "-");
  document.documentElement.dataset.locale = locale;
}