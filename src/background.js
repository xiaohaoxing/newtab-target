// Background service worker.
// Its only jobs: open the options page from the toolbar icon, and own the optional
// "can I reach the target?" probe (the new-tab page cannot fetch cross-origin without
// a granted host permission, the worker can once the user grants it from options).

import { loadConfig } from "./shared/config.js";

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason !== "install") return;
  // A fresh install has no target yet: take the user straight to the options page.
  chrome.runtime.openOptionsPage();
});

chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage();
});

/**
 * Probe a target URL.
 * Returns { ok, status, reason }. Never throws.
 *
 * probeMode: "page" (need a readable 2xx/3xx) | "any-response" (any HTTP reply counts)
 */
async function probe(url, timeoutMs, probeMode) {
  if (!url) return { ok: false, reason: "empty" };
  if (/^(chrome|chrome-extension|edge|about|file|data):/i.test(url)) {
    // chrome:// pages cannot be probed from an extension; assume they are fine.
    return { ok: true, reason: "non-http" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(300, timeoutMs || 1500));
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
      credentials: "include",
      redirect: "follow",
    });
    if (probeMode === "any-response") return { ok: true, status: res.status };
    return { ok: res.ok, status: res.status, reason: res.ok ? "ok" : `http-${res.status}` };
  } catch (err) {
    // Cross-origin without a granted host permission also lands here; callers treat it as "unknown".
    return { ok: false, reason: String(err && err.name === "AbortError" ? "timeout" : "network") };
  } finally {
    clearTimeout(timer);
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== "probe") return false;
  (async () => {
    const config = await loadConfig();
    const url = msg.url || config.target;
    const result = await probe(url, config.healthTimeoutMs, msg.probeMode || "page");
    sendResponse(result);
  })();
  return true; // async response
});

/** Used by the options page to list every permission state for the current target. */
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || msg.type !== "permission-state") return false;
  (async () => {
    const config = await loadConfig();
    const url = msg.url || config.target;
    let origin = null;
    try {
      const u = new URL(url);
      origin = `${u.origin}/*`;
    } catch {
      origin = null;
    }
    const granted = origin ? await chrome.permissions.contains({ origins: [origin] }) : false;
    sendResponse({ origin, granted });
  })();
  return true;
});