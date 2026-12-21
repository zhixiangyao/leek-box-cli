<p align="right">
  <a href="README.md">中文</a> | <strong>English</strong>
</p>

# leek-box-cli(韭菜盒子)

> An interactive terminal stock watchlist dashboard built with [Ink](https://github.com/vadimdemedes/ink). Works on Linux, macOS, and Windows.

[![npm version](https://img.shields.io/npm/v/leek-box-cli)](https://www.npmjs.com/package/leek-box-cli)
[![Downloads per Month](https://img.shields.io/npm/dm/leek-box-cli)](https://npm-stat.com/charts.html?package=leek-box-cli)
[![Downloads per Year](https://img.shields.io/npm/dy/leek-box-cli)](https://npm-stat.com/charts.html?package=leek-box-cli)
[![GitHub stars](https://img.shields.io/github/stars/zhixiangyao/leek-box-cli)](https://github.com/zhixiangyao/leek-box-cli)
[![Node.js](https://img.shields.io/node/v/leek-box-cli)](https://nodejs.org/)
[![pnpm](https://img.shields.io/github/package-json/packageManager/zhixiangyao/leek-box-cli)](https://pnpm.io/)
[![License: MIT](https://img.shields.io/github/license/zhixiangyao/leek-box-cli)](https://github.com/zhixiangyao/leek-box-cli)

## Interface snapshots

### Stock Watchlist

<p align="center">
  <img src="screenshots/en/stock-list.png" alt="Stock watchlist dashboard" width="100%">
</p>

### Menu & Settings

<table>
  <tr>
    <td align="center" width="50%"><strong>Menu</strong></td>
    <td align="center" width="50%"><strong>Settings</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/en/dialog-menu.png" alt="Menu dialog"></td>
    <td><img src="screenshots/en/settings.png" alt="Settings command"></td>
  </tr>
</table>

### Manage Watchlist

<table>
  <tr>
    <td align="center" width="50%"><strong>Add Stock</strong></td>
    <td align="center" width="50%"><strong>Remove Stock</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/en/stock-add.png" alt="Add a stock to the watchlist"></td>
    <td><img src="screenshots/en/stock-remove.png" alt="Remove a stock from the watchlist"></td>
  </tr>
</table>

### Stock Details

<table>
  <tr>
    <td align="center" width="50%"><strong>Intraday</strong></td>
    <td align="center" width="50%"><strong>Five-day</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/en/dialog-stock-detail-intraday.png" alt="Intraday stock chart"></td>
    <td><img src="screenshots/en/dialog-stock-detail-five-day.png" alt="Five-day stock chart"></td>
  </tr>
  <tr>
    <td align="center" width="50%"><strong>Daily</strong></td>
    <td align="center" width="50%"><strong>Weekly</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/en/dialog-stock-detail-day.png" alt="Daily stock chart"></td>
    <td><img src="screenshots/en/dialog-stock-detail-week.png" alt="Weekly stock chart"></td>
  </tr>
  <tr>
    <td align="center" width="50%"><strong>Monthly</strong></td>
    <td align="center" width="50%"><strong>Yearly</strong></td>
  </tr>
  <tr>
    <td><img src="screenshots/en/dialog-stock-detail-month.png" alt="Monthly stock chart"></td>
    <td><img src="screenshots/en/dialog-stock-detail-year.png" alt="Yearly stock chart"></td>
  </tr>
</table>

## Features

- **Real-time dashboard**: Displays the latest price, percentage change, price change, open, high, low, volume, turnover, turnover rate, and total market capitalization for every stock in your watchlist. Refreshes every 5 seconds by default.
- **Row selection and details**: Use `↑`/`↓` (or `j`/`k`) to select a stock and `enter` to open its quote details and trend chart. Press `1`-`6` to switch between intraday, five-day, daily, weekly, monthly, and yearly views.
- **Multiple time frames**: Intraday and five-day minute charts refresh every 30 seconds. Daily, weekly, monthly, and yearly charts refresh every 5 minutes.
- **Refresh controls**: Configure the automatic refresh interval in Settings in 500 ms increments, from 1 to 60 seconds. Refreshes are driven by polling only; removing a stock triggers one extra refresh.
- **Watchlist management**: Add or remove Shanghai, Shenzhen, and Beijing A-shares and ETFs. Stock codes can be entered as `600000`, `sh600000`, `600000.SH`, and other common formats.
- **Resilient display**: Suspended stocks, incomplete quotes, and refresh failures each have a dedicated state. The display recovers automatically after a later poll succeeds.
- **Interface language**: Simplified Chinese, Traditional Chinese, and English. It follows the system language by default and can be pinned in Settings. Switching applies to both interface text and quote units immediately, so `61.1万手` becomes `611.0K lots` in English.

## Controls

- `esc`: Open the menu. If stock details are open, close them first; if the menu is open, close it.
- In the menu, use `↑`/`↓` (or `j`/`k`), `enter`, or a number key to select a command.
- In the dashboard, use `↑`/`↓` (or `j`/`k`, `gg`/`G`) to select a stock, `enter` to open details, `d` to delete the selected stock, and `s` to cycle the change-percent sort.
- On the remove-stocks command, use `↑`/`↓`/`←`/`→` (or `h`/`j`/`k`/`l`) to move the cursor, `space` to toggle, and `enter` to submit.
- In Settings, use `↑`/`↓` (or `j`/`k`) to select an item, `←`/`→` (or `h`/`l`) or `enter` to adjust it, and `d` to restore defaults.
- In Settings, `Language` cycles through `Auto` / `简体中文` / `繁體中文` / `English`; `Auto` follows the system.
- In stock details, press `1`-`6` to switch between `Intraday`, `Five-day`, `Daily`, `Weekly`, `Monthly`, and `Yearly`.
- `q`: Exit when no menu or stock details overlay is open. It does nothing while an overlay is open to prevent accidental exits. While a text input is focused, `q` is treated as input and does not exit.
- The right side of the status bar displays `YYYY-MM-DD HH:MM:SS` in the Asia/Shanghai time zone.

Language detection reads `LC_ALL`, then `LC_MESSAGES`, then `LANG`: `C`/`POSIX` values are skipped.
The first other value selects its matching language, or Simplified Chinese if it is unsupported. Node's
`Intl` system locale is used only when all three are unset or neutral; if it also matches nothing, Simplified Chinese is used.
So `LANG=zh_TW.UTF-8 leek-box-cli` starts in Traditional Chinese and `LANG=en_US.UTF-8 leek-box-cli`
starts in English. A language chosen in Settings takes priority over the system language, and the
`leek-box-cli -h` help text follows the configured language too.

## Requirements

- [Node.js](https://nodejs.org/) >= 26.15.1
- [pnpm](https://pnpm.io/) >= 12.30.1

Market data is retrieved with the native Node.js `fetch` API, with no external runtime dependency such as curl.

## Market Data Sources

- Real-time quotes: Tencent quote API at `https://qt.gtimg.cn/q=...`; GBK-encoded and requires no authentication.
- Intraday data: Tencent minute API at `https://web.ifzq.gtimg.cn/appstock/app/minute/query?code=...`.
- Five-day data: Tencent multi-day minute API at `https://web.ifzq.gtimg.cn/appstock/app/day/query?code=...`.
- Daily, weekly, and monthly data: Tencent forward-adjusted K-line API at `https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=...`.
- Yearly data: Aggregated locally by year from backward-adjusted monthly data returned by the same API.
- Data timeliness and availability depend on the upstream APIs. This project is intended for personal display purposes only.

## Installation and Usage

### Install globally (recommended)

```bash
npm install -g leek-box-cli
# or
pnpm add -g leek-box-cli
# or
yarn global add leek-box-cli
```

Then run it from anywhere:

```bash
leek-box-cli
```

> Requires Node.js 26.15.1+ on the machine that runs the command.

Alternatively, run it once without installing:

```bash
npx leek-box-cli
# or
pnpm dlx leek-box-cli
```

### Run from source

```bash
pnpm install

# Development mode
pnpm dev

# Build and run
pnpm build
pnpm preview
```

You can also select the initial command with a subcommand:

```bash
leek-box-cli               # Stock watchlist dashboard
leek-box-cli stock-list    # Same as above
leek-box-cli stock-add     # Add a stock to the watchlist
leek-box-cli stock-remove  # Remove a stock from the watchlist
leek-box-cli settings      # Configure language, theme, and request parameters
leek-box-cli -v            # Show version information
leek-box-cli -h            # Show help
```

## Settings and Watchlist Storage

Settings and the watchlist are stored together at `$XDG_CONFIG_HOME/leek-box-cli/settings.json`. If `XDG_CONFIG_HOME` is not set, Linux and macOS use `~/.config/leek-box-cli/settings.json`, while Windows uses `%APPDATA%\leek-box-cli\settings.json`.

Windows note: a UTF-8 BOM written by editors such as Notepad is stripped automatically when the config is read, so hand-editing settings.json will not break parsing because of a BOM.

File structure:

```json
{
  "schemaVersion": 2,
  "appVersion": "<app version>",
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

The application reloads the file every time it refreshes the dashboard, so valid external edits to the watchlist take effect on the next refresh. Settings are not hot-reloaded while running; the in-memory settings remain authoritative. It validates `language`, `theme`, and `request`, as well as each stock's `code`, `addedAt`, and duplicate codes when reading. Writes use an inter-process lock and atomic temporary-file replacement to prevent lost concurrent updates and partial JSON files.

Watchlist entries store the code only: names change (ex-dividend dates and the like), so a stored copy goes stale. Names always come from live quotes, and when a quote is unavailable the code is shown on its own.

`language` is one of `auto`, `zh-hans`, `zh-hant`, or `en`. Like `theme.trendColorMode`, the field may be omitted, in which case it is treated as `auto`.
`schemaVersion` is the document format version and `appVersion` is the app version that wrote the file (both may be omitted and default to the current version; `<app version>` in the example is a placeholder).
If `schemaVersion` is higher than this build supports (a config written by a newer release, then a downgrade), the app refuses to read it, prints the config path and asks you to upgrade, so that a rewrite in the older format cannot silently drop fields it does not understand.

## Development Scripts

| Command           | Description                              |
| ----------------- | ---------------------------------------- |
| `pnpm dev`        | Run the source code with tsx             |
| `pnpm build`      | Build `apps/cli/dist/main.mjs` with Vite |
| `pnpm preview`    | Run the build output                     |
| `pnpm mock`       | Seed sample watchlist stocks (`--reset`) |
| `pnpm test`       | Run tests with Vitest                    |
| `pnpm typecheck`  | Run TypeScript type checking             |
| `pnpm lint`       | Run the linter and apply automatic fixes |
| `pnpm lint:check` | Run the linter without modifying files   |
| `pnpm fmt`        | Format the code                          |
| `pnpm fmt:check`  | Check code formatting                    |
| `pnpm release`    | Interactive release (bump version + tag) |

## Release

Releases are handled by `pnpm release`, an interactive Ink command that bumps the version and creates a release commit and tag:

```bash
pnpm release
```

The flow is:

1. Verifies `apps/cli/package.json` has no uncommitted changes and reads the current version.
2. Select the release type: `patch` (0.0.x), `minor` (0.x.0), or `major` (x.0.0); use `↑`/`↓` (or `j`/`k`) + `enter`, or press `1`/`2`/`3` directly.
3. Updates the `version` field in `apps/cli/package.json`, then creates a commit `chore(release): vX.Y.Z` and a tag `vX.Y.Z` (local only).
4. Choose whether to push to the remote: the default is `No, keep local only` to prevent accidental pushes; choosing `Yes` pushes the current branch and the tag to `origin`.

If you skip pushing here, you can push manually later:

```bash
git push && git push origin vX.Y.Z
```

Pushing a `v*` tag triggers GitHub Actions (`.github/workflows/release.yml`): it verifies the tag matches the `apps/cli/package.json` version, runs `fmt:check`, `lint:check`, `typecheck`, `test`, and `build`, creates a GitHub Release, and publishes to npm through npm Trusted publishing (OIDC) with no long-lived token configured.

## Tech Stack

- TypeScript / ESM
- pnpm workspaces + turbo
- Node.js 26 (`fetch`, `util.parseArgs`, `timers/promises`, `Map.prototype.getOrInsertComputed`)
- Ink 8 + React 19
- Zustand 5
- Vite
- oxlint / oxfmt
- Vitest
