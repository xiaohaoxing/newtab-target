// New-tab shim.
// Chrome forces chrome_url_overrides.newtab to point here; this page decides what to do.

import { localizeDom, t } from "./shared/i18n.js";
import { loadConfig, resolveTarget, shortUrl } from "./shared/config.js";

const $ = (id) => document.getElementById(id);
const CHROME_NEWTAB = "chrome://newtab/";

let cancelled = false;
let timer = null;

localizeDom();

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
      return t("ntReasonTimeout");
    case "network":
      return t("ntReasonNetwork");
    case "empty":
      return t("ntReasonEmpty");
    case "unknown":
      return t("ntReasonUnknown");
    default:
      return reason?.startsWith("http-")
        ? `${t("ntReasonHttp")} (${reason.slice(5)})`
        : t("ntTargetUnavailable");
  }
}

/**
 * Check whether the target is up.
 * Returns "up" | "down" | "unknown".
 *
 * A tight no-cors fetch needs no host permission; an opaque response already proves
 * something answered on that origin. With the origin permission granted we re-probe
 * from the service worker to read the real status code.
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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    await fetch(target, { mode: "no-cors", cache: "no-store", signal: controller.signal });
    return "up";
  } catch {
    return "down";
  } finally {
    clearTimeout(timeout);
  }
}

function navigate(target) {
  try {
    location.replace(target);
  } catch {
    const a = document.createElement("a");
    a.href = target;
    a.click();
  }
}

function goNow(target) {
  if (cancelled) return;
  navigate(target);
}

function startCountdown(target, seconds) {
  show("countdown");
  $("cd-target").textContent = shortUrl(target);
  // One countdown line: "Continuing 3s ·" — the number is appended so no i18n
  // substitution variables are needed.
  let left = seconds;
  const paint = () => {
    $("cd-line").textContent = `${t("ntContinueIn")} ${Math.max(0, left)}s ·`;
  };
  paint();
  const tick = () => {
    if (cancelled) return;
    left -= 1;
    paint();
    if (left <= 0) goNow(target);
    else timer = setTimeout(tick, 1000);
  };
  timer = setTimeout(tick, 1000);
}

function renderOffline(target) {
  show("offline");
  $("offline-target").textContent = target;
  $("offline-reason").textContent = describeReason("network");
  $("retry").onclick = () => {
    show("loading");
    boot();
  };
  $("offline-open-anyway").onclick = () => goNow(target);
  $("offline-settings").onclick = openSettings;
}

function renderError(message, target) {
  show("error");
  $("error-text").textContent = message;
  $("error-settings").onclick = openSettings;
  $("error-default").onclick = goChromeNewTab;
  $("error-open").onclick = () => (target ? goNow(target) : goChromeNewTab());
}

async function boot() {
  cancelled = false;
  const config = await loadConfig();

  // Target and mode for THIS tab. Pinned tabs behave like any other: the pinned slot
  // is preserved for the redirect, so new tabs land on the target in place.
  const me = await chrome.tabs.getCurrent().catch(() => null);
  const urls = me ? [me.url, me.pendingUrl] : [];
  const resolved = resolveTarget(config, urls);
  const mode = resolved.mode;

  const target = String(resolved.target || "").trim();

  if (!config.enabled) {
    goChromeNewTab();
    return;
  }

  if (!target) {
    renderError(t("ntReasonEmpty"), null);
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
    renderOffline(target);
    return;
  }

  if (state === "unknown") {
    renderError(describeReason("unknown"), target);
    $("error-open").hidden = false;
    return;
  }

  $("error-open").hidden = true;
  if (config.showCountdown && config.countdownSeconds > 0) startCountdown(target, config.countdownSeconds);
  else goNow(target);
}

// Escape during a countdown cancels it and leaves a usable card behind.
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || document.body.dataset.state !== "countdown") return;
  cancelled = true;
  clearTimeout(timer);
  show("keep");
  $("keep-link").textContent = t("ntCancelled");
  $("keep-link").removeAttribute("href");
  $("keep-go").onclick = goChromeNewTab;
});

$("cd-cancel").addEventListener("click", () => {
  cancelled = true;
  clearTimeout(timer);
  show("keep");
  $("keep-link").textContent = t("ntCancelled");
});

boot().catch((err) => {
  renderError(String(err?.message || err), null);
});