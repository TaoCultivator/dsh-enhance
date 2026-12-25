# PR #4 视觉验证补测（dsh-web，Windows 上下文）

对应 PR：`laughmaker/dsh-enhance#4`（head `fix/windows-caption-band-macos-only`）
被测提交：`4e43dfd`（PR）对照 `f6d34ce`（`4e43dfd^`，上游 0.4.5 基线）
验证日期：2026-12-25
结论：**PR 构建产物在真实 dsh-web + DS Bot 表面下的渲染与 PR 修复一致，基线可复现三类 Windows 误伤，PR 全部恢复；点击折叠按钮可收起并恢复侧栏。**

## 1. 环境（隔离，不动用户 profile）

| 项 | 值 |
|---|---|
| OS | Windows 11 专业版 10.0.26200（build 26200） |
| 平台标识 | `navigator.platform = "Win32"` |
| 浏览器 | Google Chrome 152.0.7977.130（headless，`channel: 'chrome'`，由 Playwright 驱动；playwright-core 1.66.1） |
| 视口 | 1440×900 CSS px，`deviceScaleFactor: 1.5`（整图 2160×1350 px） |
| dsh-web | 本机安装的 DSH 运行时 `D:\Ai-XG\DSH\resources\runtime\cli\bin\dsh.cmd`，`--profile prverify --host 127.0.0.1 --port 49611 --no-open`；`DSH_HOME=E:\项目开发\DSH插件开发\DSH-VCP 器灵\.work\upstream-pr\dsh-home`（隔离目录，从默认 `web` 模板创建 profile） |
| 隔离 profile 的 bundle | `@deepseek-ai/dsh-base`、`@deepseek-ai/dsh-web-app`、`dsh-enhance`、`ds-bot@0.4.15`（均为 `dsh plugin --profile prverify add` 安装，profile 位于隔离 `DSH_HOME`） |
| DS Bot 表面来源 | 把 npm `ds-bot@0.4.15` 装进同一隔离 web profile；打开 dsh-web 即加载 DS Bot 表面（标题 `DS Bot`），未复制任何用户数据；默认隔离数据下显示默认主 Bot「Chief」磁贴（对应生产中「三清」磁贴所在的同一 `.bt-tile` 位置/样式） |
| 用户数据 | 没有读取/修改 `~/.dsh` 的 desktop profile、`~/.ds-bot`；所有运行数据、临时 profile、截图都在 `.work/upstream-pr/` 下 |
| 过程注记 | 首次启动隔离 profile 时 PowerShell 变量名与只读 `$HOME` 冲突，在 `C:\Users\songzhenxi\profiles\prverify` 生成了一份空模板；已按 `tools/guard-delete.mjs` 干跑→备份→删除（备份在 `.work/upstream-pr/cleanup-backup-prverify`），父目录 `C:\Users\songzhenxi\profiles` 亦已删并留 MANIFEST。未触碰任何已有 profile |

### 构建产物核验

PR 分支 `4e43dfd` 重新构建（`corepack pnpm build`，tsdown 0.22.14，node 24.22.0）：

| 产物 | 大小 | SHA256 |
|---|---:|---|
| `lib/client.js`（PR） | 6,437,329 B | `0A90F02B1CF408D67CBC41B0FEC68D4AAF7F653F6D92ED940B64DE9C1B8D06B3` |
| `lib/ds-bot.js`（PR） | 5,917,476 B | `97F65FB9A06B4DBED846CAFCA21F8BCADD447277D2B30FD05FEE4F406D45AD53` |
| `lib/index.js`（共同） | 3,280 B | `60FF335D279BC34F2AAD613007E00209EAB16FC565FA36B322A9EE883A04AC49` |
| `lib/client.js`（基线 `f6d34ce`） | 6,435,795 B | `668602424A2CFE5C75A20DDBD19AA3A4667F35877887870938B3A3C557C0BBBC` |
| `lib/ds-bot.js`（基线） | 5,915,955 B | `2FB0AD4D41B1F430CD9875E0B9EE56C1A02C43C831C229665DFBDEE1B37A867D` |

安装用 tgz（`npm pack`，包内即上表 lib）：

- PR：`verify/dsh-enhance-0.4.5-pr.tgz` 2,521,726 B SHA256 `9BCFCDA1130DB3F3D123474832A31D5E03B109689567DD5B300ADA065774F500`
- 基线：`verify/dsh-enhance-0.4.5-base.tgz` 2,520,837 B SHA256 `AAEBA1074E06C9AAC7BA5C424FEC86197695C5011988AE7146BDD19A5B0F8CB0`

安装后在隔离 profile 的 `node_modules/dsh-enhance/lib/client.js` 实测哈希分别为 `0A90F0…B06B3`（PR）/ `668602…0BBBC`（基线），确认页面加载的确实是 PR 源码构建产物，不是本地 0.4.5-win.* 补丁包。

### Windows 标题栏上下文说明（唯一的模拟点）

dsh-web 在普通 Chrome 里没有 Electron 桌面 preload，因此默认不带 `data-windows-titlebar`（和 `--bt-titlebar-h` 等注入变量），DS Bot 的 `TitleToggle` 组件就不渲染。为了得到与 Windows DSH Desktop 一致的标题栏上下文，`verify-tools/capture-dshweb.mjs` 在页面脚本启动前用 `context.addInitScript` 注入：

- `html[data-windows-titlebar]`
- `--bt-titlebar-h: 40px`（与 `chrome.ts` 顶部注释「desktop preload ... caption height 40px」一致）、`--bt-chrome-top: 0px`、`--bt-caption-start: 0px`、`--bt-left-inset: 280px`、`--dsh-windows-titlebar-height: 40px`、`--dsh-frame-chrome-top: 0px`
- `body[data-bt-os=windows]` 由宿主的 JS 自行设置（已核实）

PR 与基线两次采集使用**完全相同的注入、同一个隔离 profile 数据、同一个 viewport**；除此之外没有任何 DOM/样式改写。`html[data-ds-enhance-mac]` 两次都不存在（模拟 Windows）。完整脚本见 `verify-tools/capture-dshweb.mjs`，逐次结果见 `verify/base-metrics.json`、`verify/pr-metrics.json`、`verify/comparison.json`。

## 2. 截图清单（`verify/`）

均为 1440×900 @1.5x：

| 文件 | 尺寸 | 内容 / 观察 |
|---|---:|---|
| `base-full.png` | 2160×1350 | 基线全窗：左栏只看到 搜索 / 收件箱 / +，**没有「DS Bot」品牌、没有折叠按钮**；它们被压进最顶 5px 带内；右侧齿轮/＋/× 贴在 y=13px（基线 drawer-top 绝对定位） |
| `pr-full.png` | 2160×1350 | PR 全窗：最顶 40px caption band 内只有左上折叠按钮；y=40px 起第二行「DS Bot」品牌 + 搜索 / 收件箱 / +；右侧详情面板的齿轮 / ＋ / × 在 y=40px 起的动作行；Chief 磁贴可见 |
| `base-sidebar.png` | 420×1350 | 基线左栏裁切：只有右上角搜索/收件箱/+，品牌与折叠按钮缺失 |
| `pr-sidebar.png` | 420×1350 | PR 左栏裁切：顶部折叠按钮一行、下方「DS Bot」品牌 + 三动作一行、磁贴正常 |
| `base-details.png` | 480×1350 | 基线右详情面板裁切：动作行在顶部 caption band 内（y=13px，在原生桌面会被标题栏覆盖） |
| `pr-details.png` | 480×1350 | PR 右详情面板裁切：动作行落到宿主 caption band 之下（y=40px），齿轮/＋/× 正常显示 |
| `pr-collapsed.png` | 2160×1350 | 点击折叠按钮后：左栏消失，折叠按钮保留在左上（caption band 内），右侧面板仍在 |
| `pr-restored.png` | 2160×1350 | 再点一次后：左栏恢复展开（`data-left="open"`，280px） |

（`raw-initial.png` 是另一次用独立 DS Bot 0.4.15 桌面应用做的旁证，带首启隐私弹窗，非本 PR 要求的 dsh-web 证据，不用于结论。）

## 3. 关键样式实测（computed style，基线 vs PR）

采集条件：`navigator.platform=Win32`；`html` 同时有 `data-windows-titlebar`、无 `data-ds-enhance-mac`；两边插件 8 份 `ds-bot-enhance/*` 样式表都已加载（其中 `ds-bot-chrome.css` 基线 30,756 字符 → PR 31,696 字符）；页面无 `pageerror`（0/0）。

| 选择器 / 属性 | 基线 0.4.5 | PR `4e43dfd` | 结论 |
|---|---|---|---|
| `.bt-leftcol` `padding-top` | `5px` | `40px`（宿主 caption band） | 基线把左栏顶进标题栏区；PR 交还宿主 |
| `.bt-leftcol` `min-width` | `220px` | `0px`（实际宽 280px） | 基线插件改写了宽度下限 |
| `.bt-leftcol` `-webkit-app-region` | `drag` | `none` | 基线整列是拖窗区（吞点击的根因）；PR 交还宿主 |
| `.bt-side-top` `flex-wrap` | `wrap` | `nowrap` | 基线把宿主一行按钮强行换行 |
| `.bt-side-top` `justify-content` | `flow-end` | `flow-start` | 基线把整排推到右边 |
| `.bt-side-top` `gap` | `3px` | `2px` | 基线改间距 |
| `.bt-side-top` rect | `x=12 y=5 w=256 h=52` | `x=12 y=40 w=256 h=52` | y=5 → y=40，回到标题栏下方 |
| `.bt-brand` `display` | `none` | `flex` | 「DS Bot」品牌字恢复 |
| `.bt-brand` rect | `0×0 @ (0,0)` | `56.5×28 @ (16,52)`（文本 `DS Bot`） | 品牌可见 |
| `.bt-brand` textContent | `DS Bot` | `DS Bot` | DOM 存在，基线被 CSS 隐藏 |
| `.bt-title-toggle` `display` | `none` | `flex` | 折叠按钮恢复可见 |
| `.bt-title-toggle` rect | `0×0` | `28×28 @ (12,6)` | 位于 caption band 左上 |
| `.bt-title-toggle` `position/top/left/z-index` | `fixed/6px/12px/30` | `fixed/6px/12px/30` | 同一宿主规则，仅显示状态不同 |
| `.bt-title-toggle` `pointer-events` / `-webkit-app-region` | `auto` / `no-drag` | `auto` / `no-drag` | 可见时不被禁止点击 |
| `elementFromPoint(按钮中心)` | `DIV.bt-leftcol`（不是按钮） | `svg`（`isToggleOrChild: true`） | 基线按钮位置上命中的是左栏（隐藏情况下）；PR 最上层是按钮自身 SVG |
| `.bt-panel` `padding-top` / rect | `40px` / `x=1120 y=0 320×900` | `40px` / `x=1120 y=0 320×900` | 宿主 caption band 一致 |
| `.bt-panel-view` `padding-top` | `9px` | `0px` | 基线额外的 49-40 补偿消失，动作行回到正常流 |
| `.bt-drawer-top` `position` | `absolute` | `static` | 基线绝对定位到标题栏带；PR 正常流 |
| `.bt-drawer-top` `top` / `right` / `z-index` | `13px` / `20px` / `50` | `auto` / `auto` / `auto` | 基线 y=13 落在 caption band（0–40）内，桌面下被标题栏盖住 |
| `.bt-drawer-top` `display` / `padding` | `flex` / `0px` | `flex` / `6px 12px 2px` | 宿主默认 padding 恢复 |
| `.bt-drawer-top` rect | `x=1322 y=13 w=98 h=40` | `x=1121 y=40 w=319 h=40` | 从右上 98px 小条恢复到整行 |
| `.ds-panel-actions` 数量 | `0` | `0` | 这个单详情面板、无页签（`.bt-ptabs`=0）的场景两边都不插箭头；该重写器在 PR 里按平台跳过由单元测试覆盖（见下） |
| `.bt-panel` / `.bt-drawer-top` / `.bt-title-toggle` DOM 计数 | 1 / 1 / 1 | 1 / 1 / 1 | 控件都存在；差异是布局/显隐是否被插件改写 |

> `--bt-titlebar-h` 取 40px 与上游 `chrome.ts` 中「Windows desktop preload 的 caption 高度」一致；在真实 DSH 桌面里该值由 preload 提供。换用 52px 时所有差值方向相同（仅 `.bt-panel-view` 的补偿因 `max(0, 49-52)=0` 两边都为 0，无法观察该项差异），因此采用 40px 以同时覆盖 panel-view 规则。

## 4. 折叠按钮点击实测

`page.locator('.bt-title-toggle').click()`（点击其中心；上方命中测试已确认按钮可见且为最上层）：

| 步骤 | 基线 0.4.5 | PR `4e43dfd` |
|---|---|---|
| 点击前 | `.bt-leftcol` `data-left=open`，x=0 w=280；`.bt-title-toggle` `display:none` | `.bt-leftcol` `data-left=open`，x=0 w=280；按钮 `display:flex`（28×28 @12,6） |
| 点击 | **失败**：Playwright 4s 超时，元素 `display:none` 不可见（基线把按钮隐藏了） | **成功**；900ms 后 `.bt-leftcol` 从 DOM 移除（`exists:false`），截图为 `pr-collapsed.png` |
| 再点恢复 | — | **成功**；`.bt-leftcol` 回来 `data-left=open` x=0 w=280，截图为 `pr-restored.png` |

备注：Chromium 网页不执行 Electron 原生的 `-webkit-app-region` 窗口拖动命中；因此「点击成功」证明的是页面层可见/可命中，真正的拖动吞点击由同 PR 在 Windows 宿主的实测与 `-webkit-app-region: none` 的 computed 值佐证。

## 5. 自动测试 / 构建（此前已跑，与本轮同一提交）

- `corepack pnpm exec vitest run tests` → **30 files / 293 tests passed**（含新增 `tests/ds-bot-windows-layout.test.ts` 的 Windows/macOS 计算样式对照、静态门控断言、`apply()` 平台开关 mock）。
- `corepack pnpm build` → 成功，产物哈希见 §1；本轮页面加载的 `lib/client.js` 哈希一致。

## 6. 未验 / 限制（如实）

1. **macOS 真机未验**：macOS 保持原规则，仅由单元测试（设 `data-ds-enhance-mac` 后 computed style 仍为原值）与选择器静态断言覆盖。
2. **只覆盖一个视口/主题/数据**：1440×900、浅色、隔离数据单 Bot（Chief）与单一详情面板；未开浏览器页签/多页签，因此 `.ds-panel-actions` 在生产里的插入差异本轮未在画面中体现（两边都是 0），由 vitest 的 mock `apply()` 断言覆盖。
3. **标题栏上下文是注入还原**：dsh-web 普通 Chrome 没有 Electron preload，`data-windows-titlebar` 与 40px caption 变量是 `addInitScript` 注入的（见 §1）；未在真实 DSH Desktop Electron 窗口里跑这份 PR 构建产物（用户桌面上的 desktop profile 保持未动）。真实 Electron 的窗口拖动、`-webkit-app-region` 命中以及原生菜单栏「应用 编辑」不在 dsh-web 中复现。
4. **额外尝试（非结论）**：也把 PR 包装进隔离的 DS Bot 独立桌面应用 0.4.15（`DS_BOT_HOME`/`DS_BOT_SHELL_DATA` 全隔离，CDP 连接）确认了 `ds-bot.ts` 入口加载 8 份样式且 `data-ds-enhance-mac` 不存在；但该截图受首启隐私弹窗遮挡、非 dsh-web 场景，不作为本 PR 验收依据，相关进程已停止。

## 7. 复现命令摘要

```powershell
# 1) 在 PR 提交与父提交各构建一次并打包（见 .work/upstream-pr/repo 与 base-src）
git -C .work/upstream-pr/repo rev-parse HEAD          # 4e43dfd...
corepack pnpm build
npm pack --pack-destination ..\verify --ignore-scripts # 改名保留为 -pr.tgz / -base.tgz

# 2) 隔离 DSH_HOME + 独立 profile prverify（默认 web 模板），装 ds-bot 与 dsh-enhance
$dshHome = "$PWD\.work\upstream-pr\dsh-home"
$env:DSH_HOME = $dshHome; $env:ELECTRON_RUN_AS_NODE='1'
& 'D:\Ai-XG\DSH\resources\runtime\cli\bin\dsh.cmd' --profile prverify --from-default-profile web --help
& 'D:\Ai-XG\DSH\resources\runtime\cli\bin\dsh.cmd' plugin --profile prverify add ds-bot@0.4.15
& 'D:\Ai-XG\DSH\resources\runtime\cli\bin\dsh.cmd' plugin --profile prverify add "$PWD\.work\upstream-pr\verify\dsh-enhance-0.4.5-pr.tgz"
& 'D:\Ai-XG\DSH\resources\runtime\cli\bin\dsh.cmd' --profile prverify --host 127.0.0.1 --port 49611 --no-open

# 3) 用 Playwright Chrome 采集（脚本自动注入 Windows 标题栏上下文）
node capture-dshweb.mjs 'http://127.0.0.1:49611/?token=…' ..\verify pr

# 换基线：停服务 → dsh plugin --profile prverify add ...-base.tgz → 起服务 → capture … base

# 4) 依赖与测试
corepack pnpm install --frozen-lockfile --ignore-scripts
corepack pnpm exec vitest run tests      # 293/293
corepack pnpm build
```

附：`verify/base-metrics.json` 与 `verify/pr-metrics.json` 含每项 computed style、rect、DOM 计数、元素命中、点击结果与全部加载样式表；`verify/comparison.json` 是二者并排。
