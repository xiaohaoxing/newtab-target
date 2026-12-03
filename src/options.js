// Settings popover controller.
// One job: a URL that takes effect. Everything else lives behind "Advanced".

import { DEFAULTS, isValidTarget, loadConfig, normaliseUrl, saveConfig } from "./shared/config.js";
import { localizeDom, t } from "./shared/i18n.js";

const $ = (id) => document.getElementById(id);

localizeDom();

let config = { ...await loadConfig() };

// ────────────────────────────── save ──────────────────────────────

async function persist(patch) {
  config = { ...config, ...patch };
  await saveConfig(patch);
}

/** Commit the URL box (trimming and adding a scheme). Returns the saved URL, or "". */
async function commitTarget() {
  const url = normaliseUrl($("target").value.trim());
  // Never store something that cannot be opened; leave the text so it can be fixed.
  if (!isValidTarget(url)) {
    renderStatus();
    return "";
  }
  if (url !== $("target").value) $("target").value = url;
  await persist({ target: url });
  renderStatus();
  return url;
}

// ────────────────────────────── render ──────────────────────────────

/**
 * The only copy on the sheet: a problem with the field, shown while it is being fixed.
 * Everything explanatory lives in tooltips instead.
 */
function renderStatus() {
  const typed = $("target").value.trim();
  const problem = typed && !isValidTarget(normaliseUrl(typed));
  const hint = $("hint");
  hint.textContent = problem ? t("optTargetInvalid") : "";
  hint.classList.toggle("bad", !!problem);
  hint.hidden = !problem;
  // Only a valid URL can be committed; Done and Enter stay disabled otherwise.
  $("go").disabled = !typed || !!problem;
}

function render() {
  $("enabled").checked = !!config.enabled;
  $("target").value = config.target || "";
  $("countdown").value = Number(config.countdownSeconds) || 0;
  $("healthCheck").checked = config.healthCheck !== false;
  document.body.classList.toggle("is-disabled", !config.enabled);
  renderStatus();
}

// ────────────────────────────── wiring ──────────────────────────────

// Blur commits. Clicking "Done" blurs first, so the save triggered by the blur and the
// one from submit would race; share a single in-flight commit between them.
let committing = null;
const commit = () => (committing ??= commitTarget().finally(() => { committing = null; }));

$("target").addEventListener("blur", commit);
$("target").addEventListener("input", renderStatus);

// Enter and "Done" both commit; "Done" also closes the popover.
$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  await commit();
  window.close();
});

$("enabled").addEventListener("change", async (e) => {
  await persist({ enabled: e.target.checked });
  document.body.classList.toggle("is-disabled", !config.enabled);
  renderStatus();
});

$("countdown").addEventListener("change", async (e) => {
  const n = Math.max(0, Math.min(30, Number(e.target.value) || 0));
  e.target.value = n;
  await persist({ countdownSeconds: n, showCountdown: n > 0 });
});

$("healthCheck").addEventListener("change", async (e) => {
  await persist({ healthCheck: e.target.checked });
});

// Keep another window's edits in sync, unless the user is mid-edit here.
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area !== "sync") return;
  if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
  loadConfig().then((c) => {
    config = { ...DEFAULTS, ...c };
    render();
  });
});

render();
$("target").focus();