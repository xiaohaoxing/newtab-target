// Tiny manifest/file consistency checker, so `npm run lint` fails on broken packages.

import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];

const manifest = JSON.parse(readFileSync(join(root, "src/manifest.json"), "utf8"));

const required = ["manifest_version", "name", "version", "description", "icons"];
for (const key of required) {
  if (!manifest[key]) problems.push(`manifest.json is missing "${key}"`);
}

if (manifest.manifest_version !== 3) problems.push("manifest_version must be 3");

/** Every file referenced from the manifest must exist. */
const referenced = [
  manifest.chrome_url_overrides?.newtab,
  manifest.options_ui?.page,
  manifest.background?.service_worker,
  ...Object.values(manifest.icons || {}),
  manifest.action?.default_icon ? Object.values(manifest.action.default_icon).flat() : [],
].flat().filter(Boolean);

for (const rel of new Set(referenced)) {
  if (!existsSync(join(root, rel))) problems.push(`referenced file is missing: ${rel}`);
}

if (!manifest.chrome_url_overrides?.newtab) problems.push("chrome_url_overrides.newtab is required");
if (!manifest.permissions?.includes("storage")) problems.push('permissions must include "storage"');

const allowedPermissions = new Set(["storage", "tabs"]);
for (const p of manifest.permissions || []) {
  if (!allowedPermissions.has(p)) problems.push(`unexpected permission "${p}" — keep the permission set minimal`);
}

// module scripts imported by the entry points must use relative paths that exist.
const entryFiles = [manifest.background?.service_worker, manifest.chrome_url_overrides?.newtab, manifest.options_ui?.page].filter(Boolean);
for (const entry of entryFiles) {
  const html = entry.endsWith(".html") ? readFileSync(join(root, entry), "utf8") : "";
  const scriptMatches = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => join(dirname(join(root, entry)), m[1]));
  for (const abs of scriptMatches) {
    if (!existsSync(abs)) problems.push(`${entry} references a missing script: ${abs.replace(root + "/", "")}`);
  }
}

if (problems.length) {
  console.error("lint failed:\n" + problems.map((p) => "  - " + p).join("\n"));
  process.exit(1);
}

console.log(`lint ok — ${referenced.length} referenced files, ${manifest.permissions.length} permissions`);