// Shared option schema + helpers.
// Used by the options page, the background worker and the new-tab shim (via <script>-free import).

// Only keys the settings popover exposes are configurable. Older synced storage may still
// carry `mode` / `openInNewTabWhen` / `delayMs`; they are ignored — the shim always follows
// the target in this tab, and pinned tabs resolve like any other.
export const DEFAULTS = {
  enabled: true,
  target: "http://localhost:3003/",
  showCountdown: true,
  countdownSeconds: 0, // > 0 shows a cancellable countdown before navigating
  rules: [], // [{ id, pattern, target, mode }]
  healthCheck: true, // probe the target before navigating, show help when it is down
  healthTimeoutMs: 1500,
};

export const RULE_MODES = ["replace", "open-new", "keep"];

/** Cheap glob matcher: `*` matches anything, `?` matches one char. */
export function globToRegExp(glob) {
  const escaped = String(glob)
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
    .replace(/\?/g, ".");
  return new RegExp(`^${escaped}$`, "i");
}

/**
 * Pick the first rule whose pattern matches one of the tab's URLs,
 * then fall back to the global settings. First match wins.
 */
export function resolveTarget(config, urls) {
  const list = (urls || []).filter(Boolean);
  for (const rule of config.rules || []) {
    if (!rule || !rule.pattern) continue;
    let re;
    try {
      re = globToRegExp(rule.pattern);
    } catch {
      continue;
    }
    if (list.some((u) => re.test(u))) {
      return {
        target: rule.target || config.target,
        mode: rule.mode || "replace",
        matchedRule: rule.pattern,
      };
    }
  }
  return { target: config.target, mode: "replace", matchedRule: null };
}

export async function loadConfig() {
  const stored = await chrome.storage.sync.get(null);
  const config = { ...DEFAULTS, ...stored };
  if (!Array.isArray(config.rules)) config.rules = [];
  return config;
}

export async function saveConfig(patch) {
  await chrome.storage.sync.set(patch);
}

/** Normalise user input: trim, add a scheme when the host looks like a bare domain. */
export function normaliseUrl(input) {
  const raw = String(input || "").trim();
  if (!raw) return "";
  if (/^(chrome|chrome-extension|edge|about|file|data):/i.test(raw)) return raw;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  return `http://${raw}`;
}

/**
 * Validate what `normaliseUrl` produced. Bare input gets `http://` tacked on, so a typo
 * like "localh ost" would otherwise be saved as a host Chrome only fails on much later.
 * Browsers percent-encode spaces in a host rather than reject it, so check that too.
 */
export function isValidTarget(url) {
  try {
    const u = new URL(url);
    if (!/^(https?|chrome|chrome-extension|edge|about|file|data):$/.test(u.protocol)) return false;
    // No spaces or other junk in the host; IPv6 literals keep their brackets.
    return /^(\[[0-9a-f:.]+\]|[a-z0-9.-]+)(:\d+)?$/i.test(u.hostname) && !/%\d\d/.test(u.hostname);
  } catch {
    return false;
  }
}

/** Turn a raw URL into something short enough for a tab title. */
export function shortUrl(url) {
  try {
    const u = new URL(url);
    return (u.host + (u.pathname === "/" ? "" : u.pathname)).replace(/^www\./, "");
  } catch {
    return url;
  }
}