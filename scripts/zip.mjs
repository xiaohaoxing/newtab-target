// Build a store-ready zip: src/, pages/ and assets/ only — no repo metadata.

import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(await import("node:fs").then((fs) => fs.promises.readFile(join(root, "package.json"), "utf8")));
const out = join(root, "dist");
const zipPath = join(out, `newtab-target-v${pkg.version}.zip`);

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const required of ["src", "pages", "assets", "icons"]) {
  if (!existsSync(join(root, required))) throw new Error(`missing directory: ${required}`);
}

execFileSync("zip", ["-r", "-q", zipPath, "src", "pages", "assets", "icons"], { cwd: root });
console.log(`wrote ${zipPath.replace(root + "/", "")}`);