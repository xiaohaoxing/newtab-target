// New-tab shim.
// Chrome forces chrome_url_overrides.newtab to point here; this page decides what to do.

import { loadConfig, resolveTarget, shortUrl } from "./shared/config.js";

const $ = (id) => document.getElementById(id);
const CHROME_NEWTAB = "chrome://newtab/";

let cancelled = false;
let timer = null;

function show(sectionId) {
  for (const s of ["loading", "countdown", "offline", "keep", "error"]) {
    const el = $(s);
    if (el) el.hidden = s !== sectionId;
  }
  document.body.dataset.state = sectionId;
}

function goChromeNewTab() {
  // Guard against the override loop: only bounce once. If Chrome does not honour the
  // redirect the user stays on our card, which is still usable.
  location.replace(CHROME_NEWTAB);
}

function openSettings() {
  chrome.runtime.openOptionsPage();
}

function describeReason(reason) {
  switch (reason) {
    case "timeout":
      return "The target did not answer in time.";
    case "network":
      return "The target could not be reached from this machine.";
    case "empty":
      return "No target URL is configured.";
    case "unknown":
      return "Could not verify the target (no host permission granted), so it was not opened automatically.";
    default:
      return reason?.startsWith("http-") ? `The target answered with ${reason.slice(5)}.` : "The target is not available.";
  }
}

/**
 * Check whether the target is up.
 * Returns "up" | "down" | "unknown".
 *
 * We try a tight no-cors fetch first: it needs no host permission, and a resolved
 * opaque response is enough to know "something answered on that origin".
 * If the extension holds the origin permission we re-probe from the service worker
 * to read the real status code.
 */
async function health(target) {
  if (/^(chrome|chrome-extension|edge|about|file|data):/i.test(target)) return "up";

  const state = await chrome.runtime.sendMessage({ type: "permission-state", url: target }).catch(() => null);

  if (state?.granted) {
    const res = await chrome.runtime.sendMessage({ type: "probe", url: target, probeMode: "page" });
    if (!res) return "unknown";
    if (res.reason === "network" || res.reason === "timeout") return "down";
    return res.ok ? "up" : "down";
  }

  // No permission: cheap same-page probe. A network error means nothing is listening.
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 1500);
  try {
    await fetch(target, { mode: "no-cors", cache: "no-store", signal: controller.signal });
    return "up";
  } catch {
    return "down";
  } finally {
    clearTimeout(t);
  }
}

async function navigate(target) {
  // Cross-origin "replace" from an extension page is allowed; fall back to a link if not.
  try {
    location.replace(target);
  } catch {
    const a = document.createElement("a");
    a.href = target;
    a.click();
  }
}

async function startCountdown(target, seconds) {
  show("countdown");
  $("cd-target").textContent = shortUrl(target);
  let left = seconds;
  $("cd-seconds").textContent = String(left);
  const tick = () => {
    if (cancelled) return;
    left -= 1;
    $("cd-seconds").textContent = String(Math.max(0, left));
    if (left <= 0) {
      goNow(target);
    } else {
      timer = setTimeout(tick, 1000);
    }
  };
  timer = setTimeout(tick, 1000);
}

function goNow(target) {
  if (cancelled) return;
  navigate(target);
}

async function boot() {
  const config = await loadConfig();

  // Target and mode for THIS tab (rules may depend on whether the tab is pinned).
  const me = await chrome.tabs.getCurrent().catch(() => null);
  const urls = me ? [me.url, me.pendingUrl] : [];
  const resolved = resolveTarget(config, urls);
  let mode = resolved.mode;

  if (me?.pinned && config.openInNewTabWhen === "pinned") mode = "open-new";

  const target = String(resolved.target || "").trim();

  if (!config.enabled) {
    goChromeNewTab();
    return;
  }

  if (!target) {
    show("error");
    $("error-text").textContent = "No target URL configured.";
    $("error-settings").onclick = openSettings;
    $("error-default").onclick = goChromeNewTab;
    return;
  }

  // ── open-new: park this tab on Chrome's new tab page, open the target beside it ──
  if (mode === "open-new") {
    await chrome.tabs.create({ url: target, active: true }).catch(() => {});
    goChromeNewTab();
    return;
  }

  // ── keep: render a card with a link ──
  if (mode === "keep") {
    show("keep");
    const link = $("keep-link");
    link.href = target;
    link.textContent = shortUrl(target);
    $("keep-go").onclick = () => goNow(target);
    $("keep-default").onclick = goChromeNewTab;
    return;
  }

  // ── replace: optionally verify, optionally count down, then navigate ──
  if (!config.healthCheck) {
    if (config.showCountdown && config.countdownSeconds > 0) startCountdown(target, config.countdownSeconds);
    else goNow(target);
    return;
  }

  const state = await health(target);
  if (cancelled) return;

  if (state === "down") {
    show("offline");
    $("offline-target").textContent = target;
    $("offline-reason").textContent = describeReason("network");
    $("retry").onclick = () => {
      show("loading");
      boot();
    };
    $("offline-open-anyway").onclick = () => goNow(target);
    $("offline-settings").onclick = openSettings;
    return;
  }

  if (state === "unknown") {
    show("error");
    $("error-text").textContent = describeReason("unknown");
    $("error-settings").onclick = openSettings;
    $("error-default").onclick = () => goNow(target);
    $("error-default").textContent = "Open anyway";
    const link = document.createElement("button");
    link.type = "button";
    link.textContent = "Chrome new tab";
    link.onclick = goChromeNewTab;
    $("error-settings").after(link);
    return;
  }

  if (config.showCountdown && config.countdownSeconds > 0) startCountdown(target, config.countdownSeconds);
  else goNow(target);
}

// Escape hatch: Esc cancels a pending countdown and keeps the tab on a card.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    cancelled = true;
    clearTimeout(timer);
    show("keep");
    $("keep-link").href = "#";
    $("keep-link").textContent = "(navigating cancelled — press Ctrl+T for a new tab)";
  }
});

boot().catch((err) => {
  show("error");
  $("error-text").textContent = String(err?.message || err);
  $("error-settings").onclick = openSettings;
  $("error-default").onclick = goChromeNewTab;
});