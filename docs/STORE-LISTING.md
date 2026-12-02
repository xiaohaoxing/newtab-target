# Store listing copy (Chrome Web Store)

Paste-ready text for the Developer Dashboard. `[bracketed]` values are placeholders you
must replace. Nothing here is uploaded automatically.

---

## Name

```
NewTab Target
```

(The `manifest.json` value comes from `_locales/<locale>/messages.json` → `extName`.)

## Summary — max 132 chars (from `extDescription`)

English (`_locales/en/messages.json`):

> Send every new tab to a URL you choose, with rules, pinned-tab handling and a reachability check.

简体中文 (`_locales/zh_CN/messages.json`):

> 把每个新标签页送到你指定的网址，支持规则、固定标签处理与可达性检查。

## Category

**Tools** (primary). A second reasonable choice is *Productivity*; pick one and stay with it.

## Language

Primary: **English (United States)**. Additional: **Chinese (Simplified)**.

## Detailed description — English

```
Chrome does not let you choose what opens in a new tab. NewTab Target adds a single,
plain setting for it — plus the handful of options that make it usable day to day.

WHAT IT DOES
• Every new tab opens the URL you configure (a dashboard, a wiki, a search page, anything).
• Three modes: navigate this tab, keep Chrome's new tab and open the target beside it,
  or show a card with the link.
• Optional reachability check: if a local service is not running, you get a Retry button
  and the command you probably need instead of ERR_CONNECTION_REFUSED.
• Optional countdown (0–30s); press Esc to cancel.
• Pinned tabs can be handled separately so the pinned slot stays intact.
• Wildcard rules let different tabs go to different targets.

WHAT IT DOES NOT DO
• No account, no cloud homepage, no feed, no widgets.
• No analytics, no telemetry, no ads, no remote code.
• No access to page contents or browsing history.
• The only outbound request is a reachability probe to the URL you configured.

PERMISSIONS
• storage — remember your settings, synced with your Chrome profile.
• tabs — create the separate tab used by "open beside it" and by pinned-tab handling.
• Optional host access — requested only if you click "Grant access"; it lets the extension
  read the real HTTP status of your target. Declining it changes nothing else.

Open source, MIT licensed: https://github.com/xiaohaoxing/newtab-target
```

## Detailed description — 简体中文

```
Chrome 不允许你选择新标签页打开什么。NewTab Target 只做一件事，把它做好：给新标签页一个你自己指定的网址。

主要功能
• 每个新标签页都打开你配置的网址——自建仪表盘、wiki、搜索页，什么都行。
• 三种打开方式：当前标签页跳转、保留 Chrome 新标签页并在旁边另开、只显示一张链接卡片。
• 可选的可达性检查：本地服务没启动时，给你一个「重试」按钮和多半需要的那条命令，
  而不是 ERR_CONNECTION_REFUSED 错误页。
• 可选的倒计时（0–30 秒），按 Esc 取消。
• 固定标签页可单独处理，固定位不被占用。
• 通配符规则，让不同的标签页去不同的目标。

它不做什么
• 不需要账号，没有云主页、没有信息流、没有小组件。
• 没有统计、没有遥测、没有广告、没有远程代码。
• 不读取页面内容，不记录浏览历史。
• 唯一的外发请求，是对你自己配置的网址做可达性探测。

权限
• storage —— 保存设置，随 Chrome 账号同步。
• tabs —— 「在旁边另开」与固定标签处理需要创建标签页。
• 可选的站点访问权限 —— 只有你点「授予访问」才会申请，用于读取目标的真实 HTTP 状态码。拒绝授予不影响其它功能。

开源，MIT 协议：https://github.com/xiaohaoxing/newtab-target
```

## Privacy tab answers

**Single purpose description:**

```
Redirect the new tab page to a URL the user configures.
```

**Permission justifications:**

| Permission | Justification to paste |
| --- | --- |
| `storage` | Stores the user's target URL, mode and optional rules so the extension works across restarts and syncs with the user's Chrome profile. |
| `tabs` | Creates a new tab when the user selects "keep Chrome's new tab and open the target beside it", or when a pinned tab triggers the redirect. Also reads the `pinned` flag so pinned tabs can be handled separately. |
| `optional host permissions` | Requested only when the user clicks "Grant access" in the settings page. Used to read the HTTP status code of the user's own target during the optional reachability check. Not required for the core redirect. |

**Are you using remote code?** → **No, I am not using remote code.**

**Data usage checkboxes:**

- Data collected: **None of the listed categories.** (Settings live in `chrome.storage.sync`
  and stay in the user's own profile.)
- Certify: do not sell data to third parties / do not use or transfer for purposes
  unrelated to the single purpose / do not use or transfer to determine creditworthiness.

**Privacy policy URL:**

```
https://github.com/xiaohaoxing/newtab-target/blob/main/PRIVACY.md
```

## Additional fields

| Field | Value |
| --- | --- |
| Homepage URL | `https://github.com/xiaohaoxing/newtab-target` |
| Support URL | `https://github.com/xiaohaoxing/newtab-target/issues` |
| Mature content | No |

## Graphic assets

| Asset | Size | Notes |
| --- | --- | --- |
| Store icon | 128×128 PNG | Reuse `src/icons/icon-128.png` |
| Screenshot | 1280×800 PNG/JPG | At least 1, up to 5. Capture the new tab view and the settings page. |
| Small promo tile | 440×280 PNG/JPG | Required for the listing to be published |
| Marquee promo tile | 1400×560 PNG/JPG | Optional |
| Promo video | YouTube URL | Optional |

## Distribution

- Visibility: **Public**
- Regions: all, unless you want to limit it
- Pricing: **Free**