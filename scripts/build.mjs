// Build two artefacts from one source layout:
//
//   dist/repo/  -> mirrors the repository (manifest.json in src/, pages/ and assets/
//                  beside it). This is what you point Chrome at while developing.
//   dist/newtab-target-v<ver>.zip
//               -> the same tree, zipped, ready for "Load unpacked after unzip" and for
//                  the Chrome Web Store upload.
//
// Chrome resolves every manifest path relative to manifest.json's own folder and
// requires manifest.json at the archive root, so the archive keeps the repo layout
// instead of rewriting paths: src/manifest.json + pages/ + assets/ + icons/.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const out = join(root, "dist");
const stage = join(out, "repo");
const zipPath = join(out, `newtab-target-v${pkg.version}.zip`);

const FILES = ["src", "pages", "assets", "icons", "README.md", "LICENSE"];

rmSync(out, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });

for (const entry of FILES) {
  cpSync(join(root, entry), join(stage, entry), { recursive: true });
}

// The manifest lives in src/ but its paths are written against the repo root
// ("pages/…", "icons/…"). Chrome only accepts that if manifest.json sits at the
// folder it loads, so validate against the package root, not src/.
const manifestDir = stage;
const manifestFile = join(stage, "src", "manifest.json");
const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
const referenced = [
  manifest.chrome_url_overrides?.newtab,
  manifest.options_ui?.page,
  manifest.background?.service_worker,
  ...Object.values(manifest.icons || {}),
  ...Object.values(manifest.action?.default_icon || {}),
].filter(Boolean);

const missing = referenced.filter((rel) => !existsSync(resolve(manifestDir, rel)));
if (missing.length) throw new Error(`manifest paths do not resolve: ${missing.join(", ")}`);

execFileSync("zip", ["-r", "-q", zipPath, ...FILES], { cwd: stage });

console.log(`dist/repo/            <- load this folder in chrome://extensions (Load unpacked)`);
console.log(`dist/newtab-target-v${pkg.version}.zip  <- ${referenced.length} manifest paths verified`);
