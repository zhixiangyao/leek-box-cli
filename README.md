<p align="right">
  <strong>中文</strong> | <a href="README-en.md">English</a>
</p>

# leek-box-cli(韭菜盒子)

> 基于 [Ink](https://github.com/vadimdemedes/ink) 的交互式终端自选股票看板, 支持 Linux, macOS 和 Windows.

[![npm version](https://img.shields.io/npm/v/leek-box-cli)](https://www.npmjs.com/package/leek-box-cli)
[![Downloads per Month](https://img.shields.io/npm/dm/leek-box-cli)](https://npm-stat.com/charts.html?package=leek-box-cli)
[![Downloads per Year](https://img.shields.io/npm/dy/leek-box-cli)](https://npm-stat.com/charts.html?package=leek-box-cli)
[![GitHub stars](https://img.shields.io/github/stars/zhixiangyao/leek-box-cli)](https://github.com/zhixiangyao/leek-box-cli)
[![Node.js](https://img.shields.io/node/v/leek-box-cli)](https://nodejs.org/)
[![pnpm](https://img.shields.io/github/package-json/packageManager/zhixiangyao/leek-box-cli)](https://pnpm.io/)
[![License: MIT](https://img.shields.io/github/license/zhixiangyao/leek-box-cli)](https://github.com/zhixiangyao/leek-box-cli)

## 截图

### 自选股票看板

<p align="center">
  <img src="screenshots/zh-hans/stock-list.png" alt="自选股票看板" width="100%">
</p>

### 菜单与设置

<table>
  <tr>
    <td align="center" width="50%"><strong>菜单</strong></td>
    <td align="center" width="50%"><strong>设置</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/zh-hans/dialog-menu.png" alt="菜单对话框"></td>
    <td><img src="screenshots/zh-hans/settings.png" alt="设置界面"></td>
  </tr>
</table>

### 自选股管理

<table>
  <tr>
    <td align="center" width="50%"><strong>添加自选股</strong></td>
    <td align="center" width="50%"><strong>删除自选股</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/zh-hans/stock-add.png" alt="添加自选股界面"></td>
    <td><img src="screenshots/zh-hans/stock-remove.png" alt="删除自选股界面"></td>
  </tr>
</table>

### 股票详情

<table>
  <tr>
    <td align="center" width="50%"><strong>分时</strong></td>
    <td align="center" width="50%"><strong>五日</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/zh-hans/dialog-stock-detail-intraday.png" alt="分时走势图"></td>
    <td><img src="screenshots/zh-hans/dialog-stock-detail-five-day.png" alt="五日走势图"></td>
  </tr>
  <tr>
    <td align="center" width="50%"><strong>日 K</strong></td>
    <td align="center" width="50%"><strong>周 K</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/zh-hans/dialog-stock-detail-day.png" alt="日 K 走势图"></td>
    <td><img src="screenshots/zh-hans/dialog-stock-detail-week.png" alt="周 K 走势图"></td>
  </tr>
  <tr>
    <td align="center" width="50%"><strong>月 K</strong></td>
    <td align="center" width="50%"><strong>年 K</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/zh-hans/dialog-stock-detail-month.png" alt="月 K 走势图"></td>
    <td><img src="screenshots/zh-hans/dialog-stock-detail-year.png" alt="年 K 走势图"></td>
  </tr>
</table>

## 功能

- **实时看板**: 启动即展示自选股的现价, 涨跌幅, 涨跌额, 今开, 最高, 最低, 成交量, 成交额, 换手率和总市值; 默认每 5 秒刷新.
- **行选择与详情**: `↑`/`↓` (或 `j`/`k`) 选择股票, `enter` 打开基础行情和趋势图; 数字键 `1`-`6` 切换分时, 五日, 日 K, 周 K, 月 K 和年 K.
- **多周期行情**: 分时与五日分钟走势每 30 秒刷新; 日 K, 周 K, 月 K 和年 K 每 5 分钟刷新.
- **刷新控制**: 在设置命令以 500 ms 步进调整自动刷新间隔, 范围为 1-60 秒. 刷新只由轮询驱动, 删除自选股成功后会额外刷新一次.
- **自选股管理**: 支持添加, 删除沪深北 A 股与 ETF; 股票代码可写为 `600000`, `sh600000`, `600000.SH` 等形式.
- **容错展示**: 停牌, 部分行情缺失和刷新失败均有独立状态; 后续轮询成功后自动恢复.
- **界面语言**: 支持简体中文, 繁体中文和英文; 默认跟随系统语言, 也可在设置命令固定.
  切换后界面文案与行情单位立即生效, 例如 `61.1万手` 在英文下显示为 `611.0K lots`.

## 交互方式

- `esc`: 打开菜单; 详情已打开时优先关闭详情, 菜单已打开时关闭菜单.
- 菜单内使用 `↑`/`↓` (或 `j`/`k`), `enter` 或数字键选择命令.
- 看板内使用 `↑`/`↓` (或 `j`/`k`) 或 `gg`/`G` 选择, `enter` 查看详情, `d` 删除选中股票, `s` 切换涨跌幅排序.
- 删除自选股命令用 `↑`/`↓`/`←`/`→` (或 `h`/`j`/`k`/`l`) 移动光标, `空格` 勾选, `enter` 提交.
- 设置命令使用 `↑`/`↓` (或 `j`/`k`) 选择配置, 使用 `←`/`→` (或 `h`/`l`) 或 `enter` 调整; `d` 恢复默认值.
- 设置命令的 `界面语言` 在 `自动` / `简体中文` / `繁體中文` / `English` 之间循环; `自动` 表示跟随系统.
- 股票详情内使用 `1`-`6` 切换 `分时`, `五日`, `日 K`, `周 K`, `月 K`, `年 K`.
- `q`: 没有菜单或详情浮层时退出; 浮层打开时不退出, 避免误触. 文本输入框聚焦时 `q` 作为输入字符, 不触发退出.
- 状态栏右侧显示 Asia/Shanghai 时区的 `YYYY-MM-DD HH:MM:SS`.

语言检测顺序为 `LC_ALL`, `LC_MESSAGES`, `LANG`: 跳过 `C`/`POSIX`, 首个其他取值若能识别就使用对应语言, 无法识别则使用简体中文. 三项都未设置或为 `C`/`POSIX` 时使用 Node 的 `Intl` 系统区域, 仍无法识别时使用简体中文. 例如 `LANG=zh_TW.UTF-8 leek-box-cli` 会以繁体启动,
`LANG=en_US.UTF-8 leek-box-cli` 会以英文启动; 设置命令里选定的语言优先于系统语言,
`leek-box-cli -h` 的帮助文本也遵循已配置的语言.

## 环境要求

- [Node.js](https://nodejs.org/) >= 26.15.1
- [pnpm](https://pnpm.io/) >= 12.30.1

行情通过 Node.js 原生 `fetch` 获取, 无 curl 等外部运行工具依赖.

## 行情数据源

- 实时行情: 腾讯行情接口 `https://qt.gtimg.cn/q=...`, GBK 编码, 无需鉴权.
- 当日分时: 腾讯分时接口 `https://web.ifzq.gtimg.cn/appstock/app/minute/query?code=...`.
- 五日分时: 腾讯多日分时接口 `https://web.ifzq.gtimg.cn/appstock/app/day/query?code=...`.
- 日 K, 周 K, 月 K: 腾讯前复权 K 线接口 `https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=...`.
- 年 K: 使用同一接口的后复权月 K, 在本地按年份聚合.
- 数据实时性和可用性以接口实际返回为准, 仅用于个人展示用途.

## 安装与运行

### 全局安装 (推荐)

```bash
npm install -g leek-box-cli
# 或
pnpm add -g leek-box-cli
# 或
yarn global add leek-box-cli
```

之后即可在任意目录运行:

```bash
leek-box-cli
```

> 运行命令的机器需要 Node.js 26.15.1+.

也可以免安装直接运行一次:

```bash
npx leek-box-cli
# 或
pnpm dlx leek-box-cli
```

### 从源码运行

```bash
pnpm install

# 开发模式
pnpm dev

# 构建并运行
pnpm build
pnpm preview
```

也可以通过子命令指定初始命令:

```bash
leek-box-cli               # 自选股票看板
leek-box-cli stock-list    # 同上
leek-box-cli stock-add     # 添加自选股
leek-box-cli stock-remove  # 删除自选股
leek-box-cli settings      # 设置界面语言, 主题与请求参数
leek-box-cli -v            # 查看版本
leek-box-cli -h            # 查看帮助
```

## 设置与自选股存储

设置与自选股一起保存在 `$XDG_CONFIG_HOME/leek-box-cli/settings.json`; 未设置 `XDG_CONFIG_HOME` 时, Linux 和 macOS 使用 `~/.config/leek-box-cli/settings.json`, Windows 使用 `%APPDATA%\leek-box-cli\settings.json`.

Windows 兼容说明: 读取配置时会自动去除记事本等编辑器写入的 UTF-8 BOM, 因此手动编辑 settings.json 后不会因 BOM 导致解析失败.

文件结构为:

```json
{
  "schemaVersion": 2,
  "appVersion": "<程序版本>",
  "language": "auto",
  "theme": {
    "preset": "classic",
    "trendColorMode": "red-up",
    "borderStyle": "round"
  },
  "request": {
    "timeoutMs": 8000,
    "minimumDurationMs": 0,
    "quotePollIntervalMs": 5000,
    "minuteChartPollIntervalMs": 30000,
    "klinePollIntervalMs": 300000
  },
  "stocks": [
    {
      "code": "sh600000",
      "addedAt": "2026-08-20T00:00:00.000Z"
    }
  ]
}
```

程序每次刷新看板都会重新读取文件, 因此自选股的合法外部编辑会在下一轮刷新生效. 设置项在运行期间以内存状态为准, 不会热更新外部修改. 读取时会校验 `language`, `theme`, `request` 以及每只股票的 `code`, `addedAt` 和重复代码; 写入使用进程间锁与临时文件原子替换, 避免并发读改写丢失和半截 JSON.

自选股只存代码: 名称会随除息等情况变动, 存下来的那份会过期, 因此名称一律取自实时行情 (行情取不到时只显示代码).

`language` 取值为 `auto`, `zh-hans`, `zh-hant` 或 `en`; 该字段与 `theme.trendColorMode` 一样可以省略, 省略时按 `auto` 处理.
`schemaVersion` 是文档格式版本, `appVersion` 是写入这份文件的应用版本 (两者都可以省略, 省略时按当前版本处理; 示例里的 `<程序版本>` 是占位).
如果文件里的 `schemaVersion` 高于当前程序支持的版本 (用新版本写过配置后又降级运行), 当前程序会拒绝读取, 提示升级并给出配置文件路径,
以免按旧格式重写时丢掉读不懂的字段.

## 开发脚本

| 命令              | 说明                                    |
| ----------------- | --------------------------------------- |
| `pnpm dev`        | 使用 tsx 运行源码                       |
| `pnpm build`      | 使用 Vite 构建 `apps/cli/dist/main.mjs` |
| `pnpm preview`    | 运行构建产物                            |
| `pnpm mock`       | 写入示例自选股, --reset 覆盖            |
| `pnpm test`       | 使用 Vitest 运行测试                    |
| `pnpm typecheck`  | TypeScript 类型检查                     |
| `pnpm lint`       | Lint 并自动修复                         |
| `pnpm lint:check` | 仅检查 Lint                             |
| `pnpm fmt`        | 格式化代码                              |
| `pnpm fmt:check`  | 检查格式                                |
| `pnpm release`    | 交互式发布 (递增版本 + tag)             |

## 发布

发布通过 `pnpm release` 完成, 这是基于 Ink 的交互式命令, 负责递增版本, 创建 release commit 和 tag:

```bash
pnpm release
```

执行流程:

1. 校验 `apps/cli/package.json` 无未提交改动, 并读取当前版本.
2. 选择发布类型: `patch` (0.0.x), `minor` (0.x.0) 或 `major` (x.0.0); 使用 `↑`/`↓` (或 `j`/`k`) + `enter`, 或直接按 `1`/`2`/`3`.
3. 自动更新 `apps/cli/package.json` 的 `version`, 创建提交 `chore(release): vX.Y.Z` 和标签 `vX.Y.Z` (仅本地).
4. 选择是否推送到远端: 默认为 `否, 仅保留本地`, 防止误推送; 选择 `是` 会把当前分支和标签一并推送到 `origin`.

若此处未推送, 之后可手动推送:

```bash
git push && git push origin vX.Y.Z
```

推送 `v*` 标签会触发 GitHub Actions (`.github/workflows/release.yml`): 校验标签与 `apps/cli/package.json` 版本一致, 依次执行 `fmt:check`, `lint:check`, `typecheck`, `test` 和 `build`, 创建 GitHub Release, 并通过 npm Trusted publishing (OIDC) 发布到 npm, 无需配置长期 token.

## 技术栈

- TypeScript / ESM
- pnpm workspaces + turbo
- Node.js 26 (`fetch`, `util.parseArgs`, `timers/promises`, `Map.prototype.getOrInsertComputed`)
- Ink 8 + React 19
- Zustand 5
- Vite
- oxlint / oxfmt
- Vitest
