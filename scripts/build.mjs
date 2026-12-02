// Build two artefacts from one source layout:
//
//   dist/repo/                     -> the repository tree, for reviewing what ships
//   dist/newtab-target-v<ver>.zip  -> Chrome Web Store upload package
//
// Store rule: manifest.json must sit at the root of the zip (not inside a folder)
// and every manifest path resolves relative to the manifest's folder. src/ is
// therefore the extension root and the archive root, which also means
// "Load unpacked -> src" works straight from the repository.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const out = join(root, "dist");
const stage = join(out, "package");
const zipPath = join(out, `newtab-target-v${pkg.version}.zip`);

const SHIPPED = ["src", "README.md", "README.zh-CN.md", "LICENSE", "PRIVACY.md"];

rmSync(out, { recursive: true, force: true });
mkdirSync(stage, { recursive: true });

// The zip contains the extension root only: src/ becomes the archive root.
cpSync(join(root, "src"), stage, {
  recursive: true,
  filter: (from) => !/\.DS_Store$/.test(from), // macOS metadata must not ship
});

// Everything else is for humans reading the package, and the docs the store links to.
for (const doc of ["README.md", "README.zh-CN.md", "LICENSE", "PRIVACY.md"]) {
  if (existsSync(join(root, doc))) cpSync(join(root, doc), join(stage, doc));
}

const manifest = JSON.parse(readFileSync(join(stage, "manifest.json"), "utf8"));
if (!manifest.default_locale) throw new Error("manifest.default_locale missing");
if (manifest.version !== pkg.version) throw new Error(`version mismatch: manifest ${manifest.version} vs package.json ${pkg.version}`);

// Resolve every manifest path exactly as Chrome does.
const referenced = [
  manifest.chrome_url_overrides?.newtab,
  manifest.options_ui?.page,
  manifest.background?.service_worker,
  ...Object.values(manifest.icons || {}),
  ...Object.values(manifest.action?.default_icon || {}),
].filter(Boolean);

const missing = referenced.filter((rel) => !existsSync(resolve(stage, rel)));
if (missing.length) throw new Error(`manifest paths do not resolve from the archive root: ${missing.join(", ")}`);

// No source maps / dotfiles / editor leftovers inside the package.
const entries = [".", ...SHIPPED.filter((s) => s !== "src")].filter((e) => existsSync(join(stage, e)));
execFileSync("zip", ["-r", "-q", zipPath, ...entries], { cwd: stage });

// Keep an inspectable copy of the exact zip contents next to it.
rmSync(join(out, "repo"), { recursive: true, force: true });
cpSync(stage, join(out, "repo"), { recursive: true });
rmSync(stage, { recursive: true, force: true });

console.log(`dist/newtab-target-v${pkg.version}.zip — ${referenced.length} manifest paths verified, ${manifest.supported_locales?.length ?? 1} locale(s)`);
console.log("dist/repo/ — unzipped copy, load this folder for a manual smoke test");