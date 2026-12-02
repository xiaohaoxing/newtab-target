// Tiny manifest/file consistency checker, so `npm run lint` fails on broken packages.
// Directory lint only: it does not require a zip round-trip.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Chrome resolves manifest paths relative to manifest.json's folder, so lint
// checks from the repo root (where manifest.json sits in src/ but pages/ is its sibling).
const manifestDir = join(root, "src");
const problems = [];

const manifest = JSON.parse(readFileSync(join(manifestDir, "manifest.json"), "utf8"));

for (const key of ["manifest_version", "name", "version", "description", "icons"]) {
  if (!manifest[key]) problems.push(`manifest.json is missing "${key}"`);
}
if (manifest.manifest_version !== 3) problems.push("manifest_version must be 3");

// Resolve manifest paths the way Chrome does: relative to the manifest's folder.
const referenced = [
  manifest.chrome_url_overrides?.newtab,
  manifest.options_ui?.page,
  manifest.background?.service_worker,
  ...Object.values(manifest.icons || {}),
  ...Object.values(manifest.action?.default_icon || {}),
].filter(Boolean);

for (const rel of new Set(referenced)) {
  if (!existsSync(resolve(root, rel))) problems.push(`manifest path does not resolve: ${rel}`);
}

if (!manifest.chrome_url_overrides?.newtab) problems.push("chrome_url_overrides.newtab is required");
if (!manifest.permissions?.includes("storage")) problems.push('permissions must include "storage"');

const allowedPermissions = new Set(["storage", "tabs"]);
for (const p of manifest.permissions || []) {
  if (!allowedPermissions.has(p)) problems.push(`unexpected permission "${p}" — keep the permission set minimal`);
}

// HTML entry points must not reference missing files.
const htmlPages = [...new Set([referenced.find((r) => r?.includes("newtab")), referenced.find((r) => r?.includes("options"))].filter(Boolean))];
for (const rel of htmlPages) {
  const abs = resolve(root, rel);
  const html = readFileSync(abs, "utf8");
  const refs = [...html.matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((r) => !/^(https?:|#|data:)/.test(r));
  for (const ref of refs) {
    if (!existsSync(resolve(dirname(abs), ref))) problems.push(`${rel} references a missing file: ${ref}`);
  }
}

// JS modules' relative imports must exist.
const jsFiles = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".js")) jsFiles.push(p);
  }
})(manifestDir);

for (const file of jsFiles) {
  const src = readFileSync(file, "utf8");
  for (const m of src.matchAll(/from\s+"(\.[^"]+)"/g)) {
    if (!existsSync(resolve(dirname(file), m[1]))) {
      problems.push(`${file.replace(root + "/", "")} imports a missing module: ${m[1]}`);
    }
  }
}

if (problems.length) {
  console.error("lint failed:\n" + problems.map((p) => "  - " + p).join("\n"));
  process.exit(1);
}

console.log(`lint ok — ${referenced.length} manifest paths, ${jsFiles.length} modules, ${(manifest.permissions || []).length} permissions`);