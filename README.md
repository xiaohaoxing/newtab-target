# NewTab Target

**English** · [简体中文](README.zh-CN.md)

> Send every Chrome new tab to a URL you choose — a self-hosted dashboard, a wiki, a search page, anything.
> No tracking, no telemetry, no network access of its own. About 2 KB of logic and two permissions.

Chrome does not let you set a new tab URL, and the extensions that do it are usually opaque
about what they do with your browsing. This one is a few hundred lines you can read end to end.

<!-- Add a screenshot: open a new tab and save it as docs/screenshot.png, then uncomment:
-->

## Why another one

Most "new tab" extensions are either feature-bloated homepages with a cloud account, or
one-liners that redirect but leave you staring at `ERR_CONNECTION_REFUSED` whenever the
target is a local service that is not running yet.

NewTab Target is built around three ideas:

1. **It should be a redirect, not a homepage.** Your dashboard already exists; this just opens it.
2. **A dead target is a normal state.** If the target is unreachable you get a card with a
   Retry button and the command you probably need, not a browser error page.
3. **Different tabs deserve different targets.** Optional wildcard rules let linter tabs,
   docs tabs and ordinary tabs go to different places.

## Install

**Option A — from the Chrome Web Store (recommended)**

[**Install NewTab Target from the Chrome Web Store**](https://chromewebstore.google.com/detail/newtab-target/lcoadojncbmofobmiihbnalkohjjgmpl)

Open the link, click **Add to Chrome** and confirm. Chrome keeps it updated from then on.

**Option B — from the release zip (offline / manual install)**

1. Download `newtab-target-v<version>.zip` from the [latest release](https://github.com/xiaohaoxing/newtab-target/releases/latest)
2. **Unzip it** — Chrome cannot load a `.zip` file, only an unzipped folder
3. Open `chrome://extensions/`, enable **Developer mode** (top right)
4. Click **Load unpacked** and pick the unzipped folder
5. Chrome asks once whether you want to keep the change — confirm

> Pointing *Load unpacked* at the `.zip` itself fails with
> `Could not unzip extension for install`. That is Chrome's behaviour, not a broken package.

> If you installed from the store, remove that copy first — otherwise you end up with two
> extensions sharing a name.

**Option C — from source**

```bash
git clone https://github.com/xiaohaoxing/newtab-target.git
cd newtab-target
```

Then load **`src/`** through *Load unpacked* — it is the extension root (manifest at the top).
`npm run build` additionally produces `dist/newtab-target-v<version>.zip` for the store.

The first install opens the settings popover. Set a target and you are done — it saves
when you press Enter or leave the field.

## Settings

Everything fits in one small popover: the URL, an on/off switch, and two controls behind
**Advanced**. There is no explanatory copy on screen — the few things worth knowing sit
behind a small ⓘ tooltip.

| Option | What it does |
| --- | --- |
| **URL** | The one thing that matters. `localhost:3003` is fine — `http://` is added for you. |
| **On / off** | Off gives you Chrome's normal new tab page back. |
| **Advanced → countdown** | Seconds before opening (`0–30`). Press `Esc` to stay. |
| **Advanced → check target first** | Probe the target and show a Retry card when nothing answers. |

The popover opens from the toolbar icon, from `chrome://extensions` → *Extension options*,
and from the Retry/error card on the new tab page.

### Rules

Rules are evaluated against the new tab's URL — which is the extension's own
`chrome-extension://…/pages/newtab.html`, so use them to distinguish *how* the tab was opened
rather than *where you came from* (Chrome does not expose a reliable opener).

```
*incognito*            ->  a different target
```

Patterns are plain globs:

```
*eslint*               matches the linter's tab
http://localhost:*     matches every local service
```

A rule may override the target, the mode, or both. Empty fields fall back to the global settings.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Save your settings, synced with your Chrome profile. |
| `tabs` | Read the current tab's URL so rule matching can tell how a tab was opened. |
| `optional_host_permissions` | **Optional.** Lets the extension read the real HTTP status when probing a target you granted. Without it, the probe still works but cannot distinguish a 200 from a 500. |

Nothing is ever sent anywhere. There is no remote code, no analytics, no external requests
except the reachability probe to the target you configured.

## How it works

```
chrome_url_overrides.newtab ──> pages/newtab.html ──> src/newtab.js
                                                       │
                          ┌────────────────────────────┤
                          │                            │
                    enabled? off                 resolve rules
                          │                            │
                    chrome://newtab      mode: replace | open-new | keep
                                                       │
                                              health probe (optional)
                                                       │
                                        up ──> navigate     down ──> retry card
```

`chrome_url_overrides` cannot be toggled at runtime, so the shim is always installed and the
page decides what to do on every load. That is also why disabling redirection is instant.

Known limitation: Chrome does not allow extensions to override the new tab page in incognito
reliably across versions, so incognito tabs may show Chrome's page.

## Development

```bash
npm test        # unit tests for rule matching and URL normalisation
npm run lint    # manifest, locale and reference consistency (what the store checks)
npm run build   # dist/newtab-target-v<version>.zip + dist/repo/
```

No build step is required to run the extension: `src/` is plain ES modules loaded directly
by Chrome.

```
src/                     the extension root (== archive root)
  manifest.json          MV3, localized via _locales
  newtab.html/.js/.css   the shim that runs on every new tab
  options.html/.js/.css  the settings popover
  background.js          service worker: opens the settings popover, reachability probe
  tokens.css             shared design tokens
  shared/config.js       defaults, rule matching, URL helpers
  shared/i18n.js         chrome.i18n wrapper used by both pages
  _locales/en|zh_CN/     every user-visible string
  icons/
scripts/                 lint + build
test/                    node:test suites
docs/STORE-LISTING.md    paste-ready Chrome Web Store listing copy
PRIVACY.md               privacy policy linked from the store
```

## Releasing

Pushing a `v*` tag builds the package and publishes it automatically.

```bash
# 1. bump package.json AND src/manifest.json to the same version
npm version patch --no-git-tag-version   # then mirror the number in src/manifest.json
# 2. commit, tag, push
git commit -am "chore: release v1.0.4"
git push
git tag v1.0.4 && git push origin v1.0.4
```

`.github/workflows/release.yml` then:

1. fails if the tag, `src/manifest.json` and `package.json` versions disagree
2. runs `npm run lint` and `npm test`
3. runs `npm run build` (`npm run build` also refuses a version mismatch)
4. attaches `dist/newtab-target-v<version>.zip` to a GitHub Release

The same zip is what you upload to the Chrome Web Store.

Prefer doing it by hand? Upload the zip under *Releases → Assets*.
Never commit a zip to the repository — release assets keep the git history small and stay
downloadable at a stable URL.

## Store assets

`npm run assets` captures the store images from a live extension instance into `branding/`:

```
store-icon-128.png         128x128
screenshot-1-newtab.png    1280x800
screenshot-2-options.png   1280x800
promo-small-440x280.png    440x280
promo-marquee-1400x560.png 1400x560
```

It needs an extension-capable Chrome via `CHROME_BIN` (Chrome for Testing 131 works).

Shipping to the Chrome Web Store? Everything the dashboard asks for — listing copy, privacy answers, permission justifications and the asset checklist — is in [docs/SUBMISSION.md](docs/SUBMISSION.md).

## Roadmap

- [ ] Per-rule countdown
- [ ] Keyboard shortcut to toggle redirection
- [ ] Firefox port (`browser_specific_settings`, `chrome_url_overrides` works the same)
- [x] Translate the UI (English + 简体中文)

## License

MIT — see [LICENSE](LICENSE).