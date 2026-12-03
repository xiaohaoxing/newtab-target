# NewTab Target

[English](README.md) · **简体中文**

> 把 Chrome 的每个新标签页送到你指定的网址——自建仪表盘、wiki、搜索页，什么都行。
> 不上报、不埋点、自身不连外网。约 2 KB 逻辑，两个权限。

Chrome 不允许你设置新标签页的地址，而市面上做这件事的扩展通常不会说明它对你的浏览记录做了什么。
这个扩展只有几百行，你可以从头读到尾。

<!-- 加截图：打开一个新标签页存成 docs/screenshot.png，然后取消下面注释：
-->

## 为什么还要再造一个

多数「新标签页」扩展要么是带云账号的功能堆砌型主页，要么只有一行跳转代码——
一旦目标是个还没启动的本地服务，就只剩一个 `ERR_CONNECTION_REFUSED` 让你盯着。

NewTab Target 建立在三个想法上：

1. **它应该是个跳转，不是个主页。** 你的仪表盘已经存在了，这里只负责打开它。
2. **目标挂掉是正常状态。** 打不开时给你一张带「重试」的卡片和多半需要的那条命令，而不是浏览器错误页。
3. **不同的标签页值得不同的目标。** 可选的通配符规则能让 lint 页、文档页、普通页各去各的地方。

## 安装

**方式 A —— 从 Chrome 应用商店安装（推荐）**

[**在 Chrome 应用商店安装 NewTab Target**](https://chromewebstore.google.com/detail/newtab-target/lcoadojncbmofobmiihbnalkohjjgmpl)

点上面的链接 → **添加至 Chrome** → 确认即可。之后 Chrome 会自动更新。

**方式 B —— 用 Release 里的 zip（离线 / 手动安装）**

1. 从 [最新 Release](https://github.com/xiaohaoxing/newtab-target/releases/latest) 下载 `newtab-target-v<版本>.zip`
2. **先解压**——Chrome 只能加载解压后的文件夹，不能直接加载 `.zip`
3. 打开 `chrome://extensions/`，右上角开启 **开发者模式**
4. 点 **加载已解压的扩展程序**，选中解压出来的文件夹
5. Chrome 会问一次是否保留该改动，确认即可

> 直接把 `.zip` 交给「加载已解压的扩展程序」会报
> `Could not unzip extension for install`。这是 Chrome 的行为，不是包坏了。

> 从商店安装过的话，先卸载再手动加载，否则会出现两个同名扩展。

**方式 C —— 从源码**

```bash
git clone https://github.com/xiaohaoxing/newtab-target.git
cd newtab-target
```

然后用 **加载已解压的扩展程序** 选中 **`src/`**——它就是扩展根目录（清单在顶层）。
`npm run build` 另外会生成 `dist/newtab-target-v<版本>.zip`，用于上传商店。

首次安装会自动弹出设置层，填个目标地址就完事了——按回车或离开输入框即保存。

## 设置项

全部内容就在一个小弹层里：网址、开关，以及「高级」里的两个控件。界面上不再堆解释文字，少数需要说明的地方放在 ⓘ 提示里。

| 选项 | 作用 |
| --- | --- |
| **网址** | 唯一重要的东西。填 `localhost:3003` 也可以，会自动补上 `http://`。 |
| **启用 / 关闭** | 关掉就回到 Chrome 原生新标签页。 |
| **高级 → 倒计时** | 打开前等待的秒数（`0–30`），按 `Esc` 留下。 |
| **高级 → 先检查目标** | 先探测目标，没人应答时显示「重试」卡片。 |

点工具栏图标、在 `chrome://extensions` 里点「扩展程序选项」，或在新标签页的重试/错误卡片上点「设置」，都能打开这个设置层。

### 规则

规则匹配的是新标签页自身的 URL——也就是扩展自己的
`chrome-extension://…/pages/newtab.html`，所以它适合用来区分 *这个标签是怎么打开的*，
而不是 *你从哪来的*（Chrome 不提供可靠的来源信息）。

```
*incognito*            ->  换成另一个目标
```

规则里写的就是普通通配符：

```
*eslint*               命中 linter 的标签页
http://localhost:*     命中所有本地服务
```

一条规则可以只覆盖目标、只覆盖模式，或两者都覆盖。留空则回落到全局设置。

## 权限

| 权限 | 用途 |
| --- | --- |
| `storage` | 保存设置，随 Chrome 账号同步。 |
| `tabs` | 读取当前标签页的网址，规则匹配时用来判断这个标签是怎么打开的。 |
| `optional_host_permissions` | **可选。** 让你授权过的目标在探测时能读到真实 HTTP 状态码。不授予也能探测，但分不出 200 和 500。 |

任何数据都不会被发出去。没有远程代码、没有统计，除探测你自己配置的目标之外不发任何外部请求。

## 工作原理

```
chrome_url_overrides.newtab ──> pages/newtab.html ──> src/newtab.js
                                                       │
                          ┌────────────────────────────┤
                          │                            │
                     开关关闭?                     解析规则
                          │                            │
                    chrome://newtab      模式: replace | open-new | keep
                                                       │
                                              可达性探测（可选）
                                                       │
                                        通 ──> 跳转    不通 ──> 重试卡片
```

`chrome_url_overrides` 无法在运行时开关，所以这个中转页始终装着，由页面在每次加载时决定做什么。
这也是为什么关闭跳转是立即生效的。

已知限制：Chrome 对扩展在无痕模式下覆盖新标签页的支持跨版本并不稳定，
所以无痕标签页有可能仍显示 Chrome 自带页面。

## 开发

```bash
npm test        # 规则匹配与 URL 归一化的单元测试
npm run lint    # 清单、多语言与引用一致性检查（商店会看的那些）
npm run build   # 生成 dist/newtab-target-v<版本>.zip 与 dist/repo/
```

运行扩展不需要构建步骤：`src/` 就是 Chrome 直接加载的纯 ES 模块。

```
src/                     扩展根目录（== 压缩包根目录）
  manifest.json          MV3，通过 _locales 本地化
  newtab.html/.js/.css   每个新标签页都会跑的中转页
  options.html/.js/.css  设置弹层
  background.js          service worker：打开设置层、可达性探测
  tokens.css             共享设计变量
  shared/config.js       默认值、规则匹配、URL 工具
  shared/i18n.js         两个页面共用的 chrome.i18n 封装
  _locales/en|zh_CN/     所有面向用户的文案
  icons/
scripts/                 检查与构建脚本
test/                    node:test 测试
docs/STORE-LISTING.md    可直接粘贴到 Chrome Web Store 的商店文案
PRIVACY.md               商店链接的隐私政策
```

## 发版

推送 `v*` 标签后会自动打包并发布。

```bash
# 1. 把 package.json 和 src/manifest.json 改成同一个版本号
npm version patch --no-git-tag-version   # 再把 src/manifest.json 里的数字改成一致
# 2. 提交、打标签、推送
git commit -am "chore: release v1.0.4"
git push
git tag v1.0.4 && git push origin v1.0.4
```

接着 `.github/workflows/release.yml` 会：

1. 校验 tag、`src/manifest.json`、`package.json` 三者版本是否一致，不一致直接失败
2. 跑 `npm run lint` 和 `npm test`
3. 跑 `npm run build`（构建同样会拒绝版本不一致）
4. 把 `dist/newtab-target-v<版本>.zip` 挂到 GitHub Release

这个 zip 同时也是上传 Chrome Web Store 用的那个包。

想手动也行：在 *Releases → Assets* 里传 zip。
**不要把 zip 提交进仓库**——放在 Release 里能让 git 历史保持干净，还有稳定的直链。

## 商店素材

`npm run assets` 会启动真实扩展实例截图并输出到 `branding/`：

```
store-icon-128.png         128x128
screenshot-1-newtab.png    1280x800
screenshot-2-options.png   1280x800
promo-small-440x280.png    440x280
promo-marquee-1400x560.png 1400x560
```

需要通过 `CHROME_BIN` 指定一个能加载扩展的 Chrome（Chrome for Testing 131 可以）。

要上架 Chrome 应用商店？后台每一栏要填的内容——商店文案、隐私问答、权限理由、图片素材清单——都在 [docs/SUBMISSION.md](docs/SUBMISSION.md)。

## 路线图

- [ ] 每条规则独立的倒计时
- [ ] 用快捷键一键开关跳转
- [ ] 移植 Firefox（`browser_specific_settings`，`chrome_url_overrides` 用法相同）
- [x] 界面多语言（英文 + 简体中文）

## 许可

MIT —— 见 [LICENSE](LICENSE)。