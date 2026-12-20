---
name: add-test
description: 新增测试文件的命名, 环境隔离, 渲染等待和守卫用例约定.
---

# add-test

## 1. 文件位置和命名

测试放在 `apps/cli/tests/`, 一个源文件一个测试文件, 文件名取自源文件并首字母小写:

- `src/api/index.ts` -> `tests/api.test.ts`.
- `src/commands/StockList/index.tsx` -> `tests/stockList.test.tsx`.
- 命令目录与 settings 目录重名时命令侧带 `Command` 后缀: `tests/settingsCommand.test.tsx`.
- 命令或组件的 `lib.ts` 用 `<feature>Lib.test.ts`.

跨文件全局约束放 `tests/architecture.test.ts`, 不拆成多个无主文件.

## 2. 环境隔离

- 涉及 settings 或 stocks 时隔离 `XDG_CONFIG_HOME`, 不读写用户真实配置.
- 断言渲染帧或文案时固定语言: 使用 `setActiveLocale(DEFAULT_LOCALE)` 或 `resetStores()`.
- 需要文案时用 `t(key)`, 不断言字面量.
- `FORCE_COLOR` 由 `apps/cli/vitest.config.ts` 统一提供, 不要在测试文件里再设置.

## 3. 渲染和按键

共享设施在 `tests/helpers/`:

- `ink.tsx`: `renderInk`, `CaptureOutput`, `createInput`, `plain`, 四种等待和 `unmountApp()`.
- `app.tsx`: `renderApp`, `resetStores`, `assertFrameSize`, `selectedCodeIn`, `isDimmed`, 以及 `stubBoardRows` / `stubRemoveEntries` / `stubMarketIndices`.
- `fixtures.ts`: 行情和自选股夹具.
- `clock.ts`: `CLOCK_PATTERN` 和 `clockIn()`.

两键序列要分开写入并调用 `waitForInput()`, 不能在同一个 tick 里连续写入. 使用 fake timers 时只替换 interval, 推进时钟前先让出真实时间, 等 effect 挂载定时器.

## 4. 守卫用例

- 改动列宽或单位档位时更新 `tests/quoteTable.test.ts` 和 `tests/windowSizeGuard.test.tsx` 的常量.
- 新增 `Settings` 字段时更新 `tests/useSettingsStore.test.ts` 的字段覆盖用例.
- 新增 `Quote` 字段时更新 `tests/useStockListStore.test.ts` 的 `quotesEqual` 覆盖用例.
- 新增数值设置时同步 `SETTING_LIMITS` 和边界覆盖用例.

## 5. 验证

按 `.agents/skills/verify/SKILL.md` 执行完整验证.
