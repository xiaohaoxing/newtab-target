// Tiny manifest / file consistency checker, so CI fails on broken packages.
//
// Chrome Web Store rules encoded here:
//   - manifest.json at the root of the uploaded zip
//   - every manifest path resolves relative to the manifest's folder
//   - "description" is at most 132 characters
//   - _locales/<code>/messages.json must exist for default_locale, and prefer a
//     "supported_locales" list whenever more than one locale ships

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const extRoot = join(root, "src"); // the extension root == archive root
const problems = [];
const warnings = [];

const manifest = JSON.parse(readFileSync(join(extRoot, "manifest.json"), "utf8"));

for (const key of ["manifest_version", "name", "version", "description", "icons"]) {
  if (!manifest[key]) problems.push(`manifest.json is missing "${key}"`);
}
if (manifest.manifest_version !== 3) problems.push("manifest_version must be 3");

// Resolve every manifest path the way Chrome does: relative to the manifest folder.
const referenced = [
  manifest.chrome_url_overrides?.newtab,
  manifest.options_ui?.page,
  manifest.background?.service_worker,
  ...Object.values(manifest.icons || {}),
  ...Object.values(manifest.action?.default_icon || {}),
].filter(Boolean);

for (const rel of new Set(referenced)) {
  if (!existsSync(resolve(extRoot, rel))) problems.push(`manifest path does not resolve: ${rel}`);
}

if (!manifest.chrome_url_overrides?.newtab) problems.push("chrome_url_overrides.newtab is required");
if (!manifest.permissions?.includes("storage")) problems.push('permissions must include "storage"');

const allowedPermissions = new Set(["storage", "tabs"]);
for (const p of manifest.permissions || []) {
  if (!allowedPermissions.has(p)) problems.push(`unexpected permission "${p}" — keep the permission set minimal`);
}

// ── locale checks (Chrome Web Store: localized listing metadata) ──
const localesDir = join(extRoot, "_locales");
const locales = existsSync(localesDir) ? readdirSync(localesDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : [];

if (locales.length) {
  if (!manifest.default_locale) problems.push("_locales/ exists but manifest.default_locale is missing");
  else if (!locales.includes(manifest.default_locale)) problems.push(`default_locale "${manifest.default_locale}" has no _locales folder`);

  for (const loc of locales) {
    const file = join(localesDir, loc, "messages.json");
    if (!existsSync(file)) {
      problems.push(`_locales/${loc}/messages.json is missing`);
      continue;
    }
    try {
      JSON.parse(readFileSync(file, "utf8"));
    } catch (err) {
      problems.push(`_locales/${loc}/messages.json is not valid JSON: ${err.message}`);
    }
  }

  // __MSG_ placeholders used in the manifest must exist in the default locale.
  const defaults = existsSync(join(localesDir, manifest.default_locale, "messages.json"))
    ? JSON.parse(readFileSync(join(localesDir, manifest.default_locale, "messages.json"), "utf8"))
    : {};
  const manifestJson = readFileSync(join(extRoot, "manifest.json"), "utf8");
  for (const m of manifestJson.matchAll(/__MSG_([A-Za-z0-9_]+)__/g)) {
    if (!defaults[m[1]]) problems.push(`manifest uses __MSG_${m[1]}__ but it is not defined in the default locale`);
  }

  // Keep every locale in sync: same key set as the default locale.
  const baseKeys = new Set(Object.keys(defaults));
  for (const loc of locales.filter((l) => l !== manifest.default_locale)) {
    const other = JSON.parse(readFileSync(join(localesDir, loc, "messages.json"), "utf8"));
    const missing = [...baseKeys].filter((k) => !other[k]);
    const extra = Object.keys(other).filter((k) => !baseKeys.has(k));
    if (missing.length) problems.push(`_locales/${loc} is missing keys: ${missing.join(", ")}`);
    if (extra.length) problems.push(`_locales/${loc} has keys not in the default locale: ${extra.join(", ")}`);
  }

  // Chrome accepts at most 132 characters, but resolved messages can differ per locale.
  for (const loc of locales) {
    const msgs = JSON.parse(readFileSync(join(localesDir, loc, "messages.json"), "utf8"));
    const name = msgs.extName?.message;
    const desc = msgs.extDescription?.message;
    if (!name) problems.push(`_locales/${loc} has no extName`);
    if (!desc) problems.push(`_locales/${loc} has no extDescription`);
    if (desc && desc.length > 132) problems.push(`_locales/${loc} extDescription is ${desc.length} chars (max 132)`);
    if (name && name.length > 45) warnings.push(`_locales/${loc} extName is ${name.length} chars (Chrome Web Store limit is 45)`);
  }

  if (locales.length > 1 && !manifest.supported_locales) {
    warnings.push('more than one locale ships but "supported_locales" is not declared');
  }
} else {
  problems.push("_locales/ is missing — user-visible strings must be localizable");
}

// ── HTML entry points: referenced files and data-i18n keys ──
const htmlPages = [...new Set([manifest.chrome_url_overrides?.newtab, manifest.options_ui?.page].filter(Boolean))];
for (const rel of htmlPages) {
  const abs = resolve(extRoot, rel);
  const html = readFileSync(abs, "utf8");
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((r) => !/^(https?:|#|data:)/.test(r));
  for (const ref of refs) {
    if (!existsSync(resolve(dirname(abs), ref))) problems.push(`${rel} references a missing file: ${ref}`);
  }
  // data-i18n keys must exist in the default locale. Elements also keep their
  // English text as a fallback, so the page stays readable if the script fails.
  const defaults = JSON.parse(readFileSync(join(localesDir, manifest.default_locale, "messages.json"), "utf8"));
  for (const m of html.matchAll(/data-i18n(?:-placeholder|-title)?="([^"]+)"/g)) {
    if (!defaults[m[1]]) problems.push(`${rel} uses data-i18n key "${m[1]}" that is not defined`);
  }
}

// ── JS modules' relative imports must exist ──
const jsFiles = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".js")) jsFiles.push(p);
  }
})(extRoot);

for (const file of jsFiles) {
  const src = readFileSync(file, "utf8");
  for (const m of src.matchAll(/from\s+"(\.[^"]+)"/g)) {
    if (!existsSync(resolve(dirname(file), m[1]))) {
      problems.push(`${file.replace(root + "/", "")} imports a missing module: ${m[1]}`);
    }
  }
}

for (const w of warnings) console.warn("  warn: " + w);

if (problems.length) {
  console.error("lint failed:\n" + problems.map((p) => "  - " + p).join("\n"));
  process.exit(1);
}

console.log(
  `lint ok — ${referenced.length} manifest paths, ${jsFiles.length} modules, ${(manifest.permissions || []).length} permissions, ${locales.length} locales`,
);