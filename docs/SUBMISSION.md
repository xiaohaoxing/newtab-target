# 上架资料包 · Chrome Web Store Submission Kit

> 版本 **v1.0.4** ｜ 打包时间以 Release 为准 ｜ 本文件把后台每一栏要填的内容按**填写顺序**排好，复制粘贴即可。

---

## 0. 清单总览

| # | 项目 | 状态 | 备注 |
|---|---|---|---|
| 1 | 开发者账号注册 | ✅ 已完成 | — |
| 2 | 上传包 | ✅ 已就绪 | `newtab-target-v1.0.4.zip`（Release 链接见下） |
| 3 | 商店详情 Store listing | ✅ 已上线 | 见 §3 |
| 4 | 隐私 Privacy | ✅ 已上线 | 见 §4 |
| 5 | 分发 Distribution | ✅ 已上线 | 公开 / 免费 / 全地区 |
| 6 | 图片素材 | ✅ 已生成 | `branding/` 5 个文件，见 §5 |
| 7 | 真机手动验收 | ⬜ 建议先做 | 见 §6 |
| 8 | 提交审核 | ✅ 审核通过 | 见 §7 |

**商店页面（已上架）**

```
https://chromewebstore.google.com/detail/newtab-target/lcoadojncbmofobmiihbnalkohjjgmpl
```

**上传包（v1.0.4）**

```
https://github.com/xiaohaoxing/newtab-target/releases/download/v1.0.4/newtab-target-v1.0.4.zip
```

---

## 1. 开发者账号

打开 <https://chrome.google.com/webstore/devconsole> 首次进入会要求：

- 同意 Developer Agreement & Program Policies
- **支付一次性注册费 $5**
- 填写开发者名称（对用户公开）
- 填写联系邮箱

> 建议用**专门收审核邮件的邮箱**。该邮箱在账号删除后不可复用。

---

## 2. 上传

1. Dev Dashboard → **Add new item / 新增项目**
2. 上传上面的 zip
3. 校验通过后进入编辑页

> ⚠️ 上传的是 **zip**（后台自己解），不是解压后的文件夹。

---

## 3. 商店详情（Store listing）

### 名称 Name

```
NewTab Target
```
（13 字符，上限 45）

### 摘要 Summary

英文（默认，跟随浏览器语言显示）：
```
Send every new tab to a URL you choose, with rules, pinned-tab handling and a reachability check.
```
（97 字符，上限 132）

简体中文：
```
把每个新标签页送到你指定的网址，支持规则、固定标签处理与可达性检查。
```
（34 字符）

### 分类 Category

```
Tools
```

### 语言 Language

- 主要语言：**English (United States)**
- 追加语言：**Chinese (Simplified, 简体中文)**

> 需要在后台把两个语言都加上，分别贴下面的详细介绍。

### 详细描述 — English

```
Chrome does not let you choose what opens in a new tab. NewTab Target adds a single, plain setting for it — plus the handful of options that make it usable day to day.

WHAT IT DOES
• Every new tab opens the URL you configure — a dashboard, a wiki, a search page, anything.
• Three modes: navigate this tab, keep Chrome's new tab and open the target beside it, or show a card with the link.
• Optional reachability check: if a local service is not running, you get a Retry button instead of ERR_CONNECTION_REFUSED.
• Optional countdown (0–30 seconds); press Esc to cancel.
• Pinned tabs can be handled separately so the pinned slot stays intact.
• Wildcard rules let different tabs go to different targets.

WHAT IT DOES NOT DO
• No account, no cloud homepage, no feed, no widgets.
• No analytics, no telemetry, no ads, no remote code.
• No access to page contents, no browsing-history recording.
• The only outbound request is a reachability probe to the URL you configured.

PERMISSIONS
• storage — remember your settings, synced with your Chrome profile.
• tabs — create the separate tab used by "open beside it" and by pinned-tab handling.
• Optional host access — requested only if you click "Grant access"; it lets the extension read the real HTTP status of your target. Declining it changes nothing else.

Open source, MIT licensed: https://github.com/xiaohaoxing/newtab-target
```

### 详细描述 — 简体中文

```
Chrome 不允许你选择新标签页打开什么。NewTab Target 只做一件事，并把它做好：给新标签页一个你自己指定的网址。

主要功能
• 每个新标签页都打开你配置的网址——自建仪表盘、wiki、搜索页，什么都行。
• 三种打开方式：当前标签页跳转、保留 Chrome 新标签页并在旁边另开、只显示一张链接卡片。
• 可选的可达性检查：本地服务没启动时，给你一个「重试」按钮，而不是 ERR_CONNECTION_REFUSED 错误页。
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

### 附加字段 Additional fields

| 字段 | 值 |
|---|---|
| 主页网址 Homepage URL | `https://github.com/xiaohaoxing/newtab-target` |
| 支持网址 Support URL | `https://github.com/xiaohaoxing/newtab-target/issues` |
| 成人内容 Mature content | 否 |

---

## 4. 隐私（Privacy practices）

> 这一页最容易驳回，四栏都要填。

### 单一用途说明 Single purpose description

```
Redirect the new tab page to a URL the user configures.
```

### 权限理由 Permission justification

**`storage`**
```
Stores the user's target URL, mode and optional rules so the extension works across restarts and syncs with the user's Chrome profile.
```

**`tabs`**
```
Creates a new tab when the user selects "keep Chrome's new tab and open the target beside it", or when a pinned tab triggers the redirect. Also reads the "pinned" flag so pinned tabs can be handled separately.
```

**`optional host permissions`（可选站点访问）**
```
Requested only when the user clicks "Grant access" in the settings page. Used to read the HTTP status code of the user's own target during the optional reachability check. Not required for the core redirect.
```

### 远程代码 Remote code

选择：**No, I am not using remote code.**

依据：扩展无内联脚本、无 `eval`/`new Function`、无远程资源加载，已在 lint 与人工检查中确认。

### 数据使用 Data usage

**收集的数据类型** → 全部**不勾选**（None of the listed categories）

依据：设置保存在用户自己的 `chrome.storage.sync`，不经过任何服务器。

**认证声明** → 三条全部勾选：

- 不出售用户数据给第三方
- 不将用户数据用于与单一用途无关的用途
- 不将用户数据用于判断信用额度

### 隐私政策网址

```
https://github.com/xiaohaoxing/newtab-target/blob/main/PRIVACY.md
```

---

## 5. 图片素材

都在仓库 `branding/`，**直接上传对应文件**：

| 后台字段 | 文件 | 尺寸 |
|---|---|---|
| 商店图标 Store icon | `branding/store-icon-128.png` | 128×128 |
| 截图 Screenshot 1 | `branding/screenshot-1-newtab.png` | 1280×800 |
| 截图 Screenshot 2 | `branding/screenshot-2-options.png` | 1280×800 |
| 小宣传图 Small promo tile | `branding/promo-small-440x280.png` | 440×280 |
| 大宣传图 Marquee promo tile | `branding/promo-marquee-1400x560.png` | 1400×560 |
| 宣传视频 | 不提供 | — |

本地路径：`~/repos/personal/newtab-target/branding/`

---

## 6. 提交前的真机验收（建议）

在**你自己的 Chrome** 上跑一遍：

1. `chrome://extensions/` → 开发者模式 → 加载已解压的扩展程序 → 选 `~/repos/personal/newtab-target/src`
2. 首次安装会自动打开设置页 → 填一个真实网址（如 `https://www.example.com/`）
3. 按 `Ctrl+T`：应当直接打开该网址
4. 把目标改成一个**没启动的本地服务**（如 `http://localhost:9999/`）→ `Ctrl+T`：应出现「目标无法访问 + 重试」卡片
5. 改回正常网址，把模式改为「只显示卡片」→ `Ctrl+T`：应出现链接卡片
6. `chrome://extensions` → 点扩展的「Service worker」→ 控制台应无红色报错

任一步不符合预期，先别提交，把现象告诉我。

---

## 7. 提交审核

点 **Submit for review**，确认弹窗里：

- **勾选**「审核通过后自动发布」= 过审即上线
- **取消勾选** = 延迟发布，过审后有 30 天窗口自己按发布

首次审核通常数小时到数天。审核期间不要重复上传新版本。

---

## 8. 审核风险与应对

| 风险点 | 现状 | 应对 |
|---|---|---|
| 单一用途不清 | 只做新标签页重定向 | §4 已写明，别在描述里扩展功能范围 |
| 权限过宽 | 仅 `storage` + `tabs` | 不要为图省事把 `scripting`/`<all_urls>` 加进必需权限 |
| 隐私政策缺失 | 已提供 | 必须填 URL |
| 远程代码 | 无 | 选「否」 |
| 功能无法验证 | 需要配置目标才能看到效果 | 在描述首段已说明「填一个网址」，审核员能自己配 |
| 与既有扩展重复 | 商店有同类 | 差异化在「可达性检查 + 无账号本地优先」 |
| **无法加载** | 已修复并验证 | 见下 |

已修复的关键问题：Chrome 的 i18n 解析器不接受带下划线的占位符名（`$SECONDS$`），会导致扩展**加载即失败**。
该问题已去除，并在 Chrome for Testing 131 中验证通过（service worker 正常注册）。

---

## 9. 过审后的维护

```bash
cd ~/repos/personal/newtab-target
# 1. 同时改 package.json 与 src/manifest.json 的 version（必须一致）
# 2. 提交
git commit -am "chore: release vX.Y.Z"
# 3. 打 tag 推送，CI 自动打包并发 Release
git tag vX.Y.Z && git push && git push origin vX.Y.Z
```

然后把 Release 里的 zip 上传到后台 → 提交审核。**版本号必须严格递增。**

---

## 附：素材重生成

改过界面后：

```bash
CHROME_BIN="/path/to/Chrome for Testing" npm run assets
```

输出到 `branding/`，需要能加载扩展的 Chrome（Chrome for Testing 131 可用，正式版 Chrome 137+ 不支持命令行加载未打包扩展）。