// Chrome Web Store graphic assets.
//
// Chrome 137+ (and Chrome for Testing 131 with --load-extension under some
// conditions) refuse command-line extension loading, so this script drives a
// dedicated Chrome for Testing instance that *does* load the extension, via CDP.
//
//   CHROME_BIN=... node scripts/store-assets.mjs
//
// Outputs into branding/:
//     store-icon-128.png          128x128
//     screenshot-1-newtab.png     1280x800
//     screenshot-2-options.png     1280x800 (light)
//     screenshot-2-options-dark.png 1280x800 (dark)
//     promo-small-440x280.png     440x280
//     promo-marquee-1400x560.png  1400x560

import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "branding");
const extId = "cpnfllfifjpaaonnihjienikkmmnbjal"; // stable: same unpacked path
const CDP = "http://127.0.0.1:9445";

mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function targets() {
  const res = await fetch(`${CDP}/json/list`);
  return res.json();
}

async function connect(url) {
  return new Promise((res, rej) => {
    const ws = new WebSocket(url);
    let id = 0;
    const pending = new Map();
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    });
    ws.addEventListener("error", rej);
    ws.addEventListener("open", () =>
      res({
        send: (method, params = {}) =>
          new Promise((r) => {
            const i = ++id;
            pending.set(i, r);
            ws.send(JSON.stringify({ id: i, method, params }));
          }),
        close: () => ws.close(),
      }),
    );
  });
}

async function openPage(url) {
  await fetch(`${CDP}/json/new?${encodeURIComponent(url)}`, { method: "PUT" }).catch(() => {});
  await sleep(1200);
  const list = await targets();
  const page = list.find((t) => t.type === "page" && t.url.startsWith(url.split("/").slice(0, 3).join("/")));
  return connect((page || list.find((t) => t.type === "page")).webSocketDebuggerUrl);
}

/** Capture, optionally emulating a dark browser, and clamp to the canvas height. */
async function capture(cdp, path, { width = 1280, height = 800, dark = false } = {}) {
  if (dark) {
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-color-scheme", value: "dark" }],
    });
  }
  // Give the page a viewport and screenshot only the area that will appear on the
  // store card; content beyond it is clipped, not scaled.
  await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await sleep(900);
  const res = await cdp.send("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width, height, scale: 1 },
    captureBeyondViewport: false,
  });
  writeFileSync(path, Buffer.from(res.result.data, "base64"));
  console.log("wrote", path.split("/").pop());
}

// ── 1. the settings popover, centred on a clean 1280x800 canvas ───────────
{
  const seed = {
    enabled: true,
    target: "https://dashboard.example.com/",
    countdownSeconds: 0,
    healthCheck: true,
  };
  const cdp = await connect((await targets()).find((t) => t.type === "page").webSocketDebuggerUrl);
  const shot = async (name) => {
    await sleep(600);
    const res = await cdp.send("Page.captureScreenshot", {
      format: "png",
      clip: { x: 0, y: 0, width: 1280, height: 800, scale: 1 },
    });
    writeFileSync(join(outDir, name), Buffer.from(res.result.data, "base64"));
    console.log("wrote", name);
  };

  await cdp.send("Page.navigate", { url: `chrome-extension://${extId}/options.html` });
  await sleep(800);
  await cdp.send("Runtime.evaluate", {
    expression: `chrome.storage.sync.set(${JSON.stringify(seed)}).then(() => location.reload())`,
    awaitPromise: true,
  });
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await sleep(800);
  await shot("screenshot-2-options.png");

  // Dark variant, for the listing's "works in dark mode" claim.
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
  await sleep(200);
  await shot("screenshot-2-options-dark.png");
  cdp.close();
}

// ── 2. the new-tab card ────────────────────────────────────────────────────
{
  const cdp = await openPage(`chrome-extension://${extId}/newtab.html`);
  await sleep(1500);
  await capture(cdp, join(outDir, "screenshot-1-newtab.png"), { dark: true });
  cdp.close();
}

// ── 3. promo tiles: same palette as the UI (tokens.css) ────────────────────
const PROMO = (w, h) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden;
    font:14px/1.5 -apple-system,"Segoe UI","PingFang SC",system-ui,sans-serif}
  .root{position:relative;width:${w}px;height:${h}px;background:#0f172a;color:#e2e8f0;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${h > 400 ? 30 : 20}px}
  .glow{position:absolute;border-radius:50%;filter:blur(${h > 400 ? 110 : 70}px);opacity:.42}
  .g1{width:${Math.round(w * 0.45)}px;height:${Math.round(w * 0.45)}px;background:#3b82f6;left:-8%;top:-38%}
  .g2{width:${Math.round(w * 0.36)}px;height:${Math.round(w * 0.36)}px;background:#10b981;right:-6%;bottom:-40%}
  .row{display:flex;align-items:center;gap:${h > 400 ? 26 : 15}px;position:relative;z-index:2}
  .logo{width:${h > 400 ? 104 : 58}px;height:${h > 400 ? 104 : 58}px;border-radius:${h > 400 ? 24 : 14}px;
    background:#1e293b;display:grid;place-items:center;box-shadow:0 16px 40px rgba(2,6,23,.6)}
  .name{font-size:${h > 400 ? 44 : 25}px;font-weight:650;letter-spacing:-.015em;color:#f8fafc}
  .tag{font-size:${h > 400 ? 18 : 12.5}px;color:#94a3b8;margin-top:${h > 400 ? 6 : 3}px}
  .cards{display:flex;gap:${h > 400 ? 14 : 9}px;position:relative;z-index:2}
  .card{background:rgba(255,255,255,.06);border:1px solid rgba(148,163,184,.22);
    border-radius:${h > 400 ? 11 : 8}px;padding:${h > 400 ? "11px 15px" : "7px 10px"};
    display:flex;align-items:center;gap:${h > 400 ? 10 : 7}px;box-shadow:0 10px 30px rgba(2,6,23,.45)}
  .ico{width:${h > 400 ? 30 : 20}px;height:${h > 400 ? 30 : 20}px;border-radius:${h > 400 ? 8 : 6}px;
    display:grid;place-items:center;font-size:${h > 400 ? 13 : 9.5}px;font-weight:700;color:#0f172a}
  .b{background:#3b82f6;color:#fff}.o{background:#f59e0b;color:#1f2937}.g{background:#10b981;color:#062e20}
  .t{font-size:${h > 400 ? 14 : 10.5}px;color:#e2e8f0;font-weight:500;white-space:nowrap}
  .s{font-size:${h > 400 ? 11.5 : 8.5}px;color:#7c8ba1;white-space:nowrap}
</style></head><body>
  <div class="root">
    <div class="glow g1"></div><div class="glow g2"></div>
    <div class="row">
      <div class="logo">
        <svg width="${h > 400 ? 52 : 30}" height="${h > 400 ? 52 : 30}" viewBox="0 0 128 128" fill="none">
          <rect x="14" y="56" width="60" height="16" rx="8" fill="#3b82f6"/>
          <path d="M64 28 L106 64 L64 100 Z" fill="#3b82f6"/>
        </svg>
      </div>
      <div>
        <div class="name">NewTab Target</div>
        <div class="tag">New tabs go where you say.</div>
      </div>
    </div>
    <div class="cards">
      <div class="card"><div class="ico b">◎</div><div><div class="t">Dashboard</div><div class="s">your target URL</div></div></div>
      <div class="card"><div class="ico o">!</div><div><div class="t">Retry card</div><div class="s">target not running</div></div></div>
      <div class="card"><div class="ico g">⌘</div><div><div class="t">Countdown</div><div class="s">Esc to cancel</div></div></div>
    </div>
  </div>
</body></html>`;

for (const [w, h, name] of [
  [440, 280, "promo-small-440x280.png"],
  [1400, 560, "promo-marquee-1400x560.png"],
]) {
  const cdp = await connect((await targets()).find((t) => t.type === "page").webSocketDebuggerUrl);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await cdp.send("Page.navigate", { url: "about:blank" });
  await sleep(300);
  await cdp.send("Page.setDocumentContent", { frameId: (await cdp.send("Page.getFrameTree")).result.frameTree.frame.id, html: PROMO(w, h) });
  await sleep(700);
  const res = await cdp.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  writeFileSync(join(outDir, name), Buffer.from(res.result.data, "base64"));
  console.log("wrote", name);
  cdp.close();
}

// ── 4. store icon: copy the shipped 128px icon ─────────────────────────────
copyFileSync(join(root, "src/icons/icon-128.png"), join(outDir, "store-icon-128.png"));
console.log("wrote store-icon-128.png");

console.log("\nassets:", readdirSync(outDir).sort().join(", "));