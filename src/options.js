// Options page controller.

import { DEFAULTS, loadConfig, normaliseUrl, RULE_MODES, saveConfig } from "./shared/config.js";

const $ = (id) => document.getElementById(id);

let config = { ...DEFAULTS };
let saveTimer = null;

function flash(text, kind = "") {
  const el = $("status");
  el.textContent = text;
  el.className = `muted center ${kind}`;
  clearTimeout(flash._t);
  flash._t = setTimeout(() => {
    el.textContent = "";
    el.className = "muted center";
  }, 2200);
}

function persist(patch, quiet = false) {
  config = { ...config, ...patch };
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    await saveConfig(patch);
    if (!quiet) flash("Saved", "ok");
  }, 150);
}

// ────────────────────────────── rendering ──────────────────────────────

function render() {
  $("enabled").checked = !!config.enabled;
  $("target").value = config.target || "";
  $("mode").value = config.mode || "replace";
  $("openInNewTabWhen").value = config.openInNewTabWhen || "never";
  $("healthCheck").value = String(config.healthCheck !== false);
  $("countdown").value = Number(config.countdownSeconds) || 0;
  renderRules();
  refreshGrantState();
}

function renderRules() {
  const body = $("rules").querySelector("tbody");
  body.innerHTML = "";

  if (!config.rules.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 4;
    td.className = "muted";
    td.textContent = "No rules yet — every new tab uses the target above.";
    tr.appendChild(td);
    body.appendChild(tr);
    return;
  }

  config.rules.forEach((rule, i) => {
    const tr = document.createElement("tr");

    const tdPattern = document.createElement("td");
    const pattern = document.createElement("input");
    pattern.type = "text";
    pattern.value = rule.pattern || "";
    pattern.placeholder = "*eslint*";
    pattern.spellcheck = false;
    pattern.addEventListener("input", () => updateRule(i, { pattern: pattern.value }));
    tdPattern.appendChild(pattern);

    const tdTarget = document.createElement("td");
    const target = document.createElement("input");
    target.type = "text";
    target.value = rule.target || "";
    target.placeholder = config.target || "http://localhost:3003/";
    target.spellcheck = false;
    target.addEventListener("input", () => updateRule(i, { target: target.value }));
    tdTarget.appendChild(target);

    const tdMode = document.createElement("td");
    const mode = document.createElement("select");
    for (const m of RULE_MODES) {
      const opt = document.createElement("option");
      opt.value = m;
      opt.textContent = m;
      mode.appendChild(opt);
    }
    mode.value = rule.mode || config.mode || "replace";
    mode.addEventListener("change", () => updateRule(i, { mode: mode.value }));
    tdMode.appendChild(mode);

    const tdRemove = document.createElement("td");
    tdRemove.className = "remove";
    const del = document.createElement("button");
    del.type = "button";
    del.textContent = "Remove";
    del.addEventListener("click", () => {
      config.rules.splice(i, 1);
      persist({ rules: config.rules }, true);
      renderRules();
    });
    tdRemove.appendChild(del);

    tr.append(tdPattern, tdTarget, tdMode, tdRemove);
    body.appendChild(tr);
  });
}

function updateRule(i, patch) {
  config.rules[i] = { ...config.rules[i], ...patch };
  persist({ rules: config.rules }, true);
}

async function refreshGrantState() {
  const url = normaliseUrl($("target").value);
  const el = $("grant-state");
  const btn = $("grant");
  if (!url || /^(chrome|chrome-extension|edge|about|file|data):/i.test(url)) {
    el.textContent = "Not needed for this kind of URL.";
    btn.disabled = true;
    return;
  }
  let origin;
  try {
    origin = new URL(url).origin + "/*";
  } catch {
    el.textContent = "Target URL is not valid yet.";
    btn.disabled = true;
    return;
  }
  const granted = await chrome.permissions.contains({ origins: [origin] });
  btn.disabled = granted;
  btn.dataset.origin = origin;
  el.textContent = granted
    ? `Access granted for ${origin}`
    : "Optional — lets the extension read the real status code when probing.";
  el.className = "muted" + (granted ? " ok" : "");
}

// ────────────────────────────── wiring ──────────────────────────────

$("enabled").addEventListener("change", (e) => persist({ enabled: e.target.checked }));

$("target").addEventListener("blur", () => {
  const url = normaliseUrl($("target").value);
  $("target").value = url;
  persist({ target: url });
  refreshGrantState();
});

$("target").addEventListener("input", () => {
  clearTimeout(refreshGrantState._t);
  refreshGrantState._t = setTimeout(refreshGrantState, 400);
});

$("mode").addEventListener("change", (e) => persist({ mode: e.target.value }));
$("openInNewTabWhen").addEventListener("change", (e) => persist({ openInNewTabWhen: e.target.value }));
$("healthCheck").addEventListener("change", (e) => persist({ healthCheck: e.target.value === "true" }));

$("countdown").addEventListener("change", (e) => {
  const n = Math.max(0, Math.min(30, Number(e.target.value) || 0));
  $("countdown").value = n;
  persist({ countdownSeconds: n, showCountdown: n > 0 });
});

$("grant").addEventListener("click", async () => {
  const origin = $("grant").dataset.origin;
  if (!origin) return;
  const ok = await chrome.permissions.request({ origins: [origin] });
  flash(ok ? "Access granted" : "Request dismissed", ok ? "ok" : "bad");
  refreshGrantState();
});

$("add-rule").addEventListener("click", () => {
  config.rules.push({ pattern: "", target: "", mode: config.mode || "replace" });
  persist({ rules: config.rules }, true);
  renderRules();
  const inputs = $("rules").querySelectorAll("tbody tr td:first-child input");
  inputs[inputs.length - 1]?.focus();
});

$("export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "newtab-target-settings.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

$("import").addEventListener("click", () => $("import-file").click());

$("import-file").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const next = { ...DEFAULTS, ...parsed };
    if (!Array.isArray(next.rules)) next.rules = [];
    await saveConfig(next);
    config = next;
    render();
    flash("Imported", "ok");
  } catch (err) {
    flash(`Import failed: ${err.message}`, "bad");
  } finally {
    e.target.value = "";
  }
});

$("reset").addEventListener("click", async () => {
  if (!confirm("Reset all settings to defaults?")) return;
  await chrome.storage.sync.clear();
  config = { ...DEFAULTS };
  render();
  flash("Reset", "ok");
});

// Live-refresh when another window edits the settings.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync") return;
  if (document.activeElement && ["INPUT", "SELECT"].includes(document.activeElement.tagName)) return;
  loadConfig().then((c) => {
    config = c;
    render();
  });
});

(async () => {
  config = await loadConfig();
  render();
})();