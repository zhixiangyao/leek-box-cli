# leek-box-cli(韭菜盒子) 项目规范

交互式终端股票自选股看板. 技术栈为 `ink@8.0.0`, `react@19.3.1`, `zustand@5`, Node.js 26, TypeScript ESM 和 Vite. 开发使用 `tsx`, 行情请求使用原生 `fetch`.

仓库使用 pnpm workspaces + turbo 组织为 monorepo: `apps/cli` 是唯一应用, `plugins/oxlint-plugin-comment` 是本地 Oxlint 插件, 共享依赖版本固定在 `pnpm-workspace.yaml` 的 catalog 中.

终端 UI 的 Ink 通用 API (组件, hooks, render) 见 `node_modules/ink/readme.md` (ink 8.x 官方手册).

本文保留实现约定和每次都要遵守的硬约束. 决策原因在 `docs/adr/`, 按需流程在 `.agents/skills/`. `docs/` 只保留 `adr/`, 实现约定直接写入本文. 文档与源码冲突时以源码为唯一事实来源.

## 命令

```bash
pnpm install          # 安装依赖
pnpm dev              # 开发模式运行
pnpm mock             # 向自选股写入 mock 数据, --reset 表示整表替换
pnpm preview          # 运行构建产物
pnpm typecheck        # 类型检查
pnpm build            # 构建单文件 apps/cli/dist/main.mjs
pnpm test             # 运行测试
pnpm test:coverage    # 运行测试并检查覆盖率基线
pnpm fmt              # 格式化 JS/TS/JSON/Markdown/CSS
pnpm fmt:check        # 检查格式, 不写入
pnpm lint             # Oxlint 自动修复
pnpm lint:check       # Oxlint 检查, 不写入
pnpm release          # 交互式创建 release commit 和 tag
```

单个测试文件: `pnpm --filter leek-box-cli exec vitest run tests/<path>/<file>.test.ts`.

`dev`, `mock`, `preview` 和 `release` 通过 pnpm filter 直接运行, 不经过 turbo: 交互式 CLI 需要原始 stdin, turbo 不转发终端输入. 构建, 类型检查和测试使用 turbo 编排.

## 文档

- `README.md` 和 `README-en.md` 面向使用者: 功能, 环境要求, 安装, 使用和数据源, 两者必须同步. `apps/cli/README.md` 与 `apps/cli/README-en.md` 是 npm 包副本, 随根目录同名文件同步.
- `AGENTS.md` 面向开发者和 agent: 命令, 目录大纲, 实现约定和硬约束. 不复述 ADR 的决策细节.
- `docs/` 只保留 `adr/`. ADR 记录非显而易见的决策, 回答 "为什么", 索引和记录规则见 `docs/adr/README.md`.
- `.agents/skills/` 记录按需执行的流程, 例如验证, 新增测试, 新增命令, 新增设置项, 发布和清理注释.

## 文档索引

| 改什么                                 | 先读                                        |
| -------------------------------------- | ------------------------------------------- |
| 文档分层与代码注释                     | `docs/adr/0001-documentation.md`            |
| 命令注册, 路由和分层                   | `docs/adr/0002-cli-and-command-routing.md`  |
| Settings 状态和持久化                  | `docs/adr/0003-settings-persistence.md`     |
| 浮层和输入                             | `docs/adr/0004-terminal-ui-and-input.md`    |
| 公共组件和主题                         | `docs/adr/0011-component-contracts.md`      |
| 语言, 文案键和单位列宽                 | `docs/adr/0005-i18n-and-quote-columns.md`   |
| 轮询, 请求和行情解析                   | `docs/adr/0006-market-data-and-polling.md`  |
| 看板视图和删除流程                     | `docs/adr/0007-stock-list-view-state.md`    |
| 图表和指数角标                         | `docs/adr/0008-chart-rendering.md`          |
| 测试和验证                             | `docs/adr/0009-testing-and-verification.md` |
| 构建和发布                             | `docs/adr/0010-build-and-release.md`        |
| 新增测试, 命令, 设置项, 发布, 清理注释 | `.agents/skills/<name>/SKILL.md`            |

## 核心原则

- 以当前源码为唯一事实来源, 不保留未上线版本的兼容层, migration, deprecated alias 或旧文件格式 fallback.
  `settings.json` 的 `schemaVersion` 只用于**判断** (读到更高版本就拒绝启动), 不是迁移机制.
- 命令渲染, 输入接线, 业务状态和持久化分层, 不把所有逻辑放进 command 组件.
- 共享状态使用 Zustand, React 生命周期和 Ink hooks 留在 React hook 层.
- 文件写入使用锁和原子替换, 所有 settings 与 stocks 修改必须在锁内读取最新文档后合并.
- 中文文案和文档使用 ASCII 标点, 禁止中文全角标点和 U+3000 空格.
- JS/TS 不新增解释性注释, 非显而易见的决策写入 `docs/adr/`.
- 所有本地 import 显式写 `.ts` 或 `.tsx` 后缀.

## 目录大纲

```text
package.json                 根脚本, 工作区工具链和 catalog 引用
pnpm-workspace.yaml          workspace 包范围与共享依赖版本 catalog
turbo.json                   构建, 类型检查和测试任务编排
apps/cli/
  src/main.tsx               入口接线: run(), Ink render, persistence start/stop
  src/app.tsx                全局 esc/q 输入, COMMAND_COMPONENTS, 浮层绘制顺序
  src/i18n/                  叶子模块: types.ts 键的唯一来源, locale.ts, core.ts, catalog/
  src/navigation/            命令导航域, 只依赖 i18n; registry.ts 是命令元数据唯一来源
  src/cli/                   args.ts parseCli(), run.ts 启动流程与顶层错误
  src/commands/<Feature>/    index.tsx 渲染, hooks/ 输入与订阅, components/ 专用展示, lib.ts 纯函数
  src/components/            公共组件与复合弹窗 (Card, Dialog, TextInput, CheckboxGrid 等)
  src/hooks/                 usePolling, useOverlayOpen, useClock, useTheme, useTranslation
  src/stores/                Zustand 状态机与业务动作; 复杂 store 用 createXxxStore(dependencies)
  src/api/                   HTTP 请求, 腾讯响应解析器, 代码归一化与 timing wrapper
  src/settings/              schema, file, lock, persistence
  src/lib/                   纯工具: format, error, is, keys, yesNo, quoteTable, version, polyfill
  tests/                     镜像 src/ 目录结构, 一个源文件一个测试文件; tests/helpers/ 是共享设施
  scripts/                   mock 与 release
plugins/oxlint-plugin-comment/  本地 Oxlint 注释规则插件
docs/adr/                    架构决策记录
.agents/skills/              按需执行的流程
```

依赖方向保持为:

```text
commands/components -> hooks/stores -> settings/file -> settings/schema -> lib
components -> navigation (DialogMenu 读 MENU_ITEMS; navigation 不反向 import commands)
main -> cli/run + navigation/registry + settings/persistence -> stores -> settings/file
cli/run -> cli/args + navigation/registry (未知命令的可用命令列表)
api/lib/tools -> stores/useSettingsStore (读取最新请求配置; api 唯一的 stores 依赖)
navigation -> i18n (只依赖 i18n 类型, 不 import commands)
lib, settings/{schema,file,lock,persistence}, api, cli, stores, hooks/useTranslation, main -> i18n
```

## 硬约束

架构:

- `apps/cli/src/i18n/**` 是叶子层, 只依赖 `node:process`; i18n 不得 import lib/settings/stores, lib/settings 也不得为拿文案类型反向定义领域类型.
- navigation 与 components 不 import commands; 中性组件不 import 具体 command.
- React 生命周期, `useInput`, Ink ref 和布局测量不得进入 store, `apps/cli/src/lib` 或 `apps/cli/src/settings`.
- 不新增第二份路由, overlay 状态, poll interval 或 settings 状态. 命令元数据只来自 registry, 组件映射只在 app.tsx, 浮层聚合只在 `useOverlayOpen()`, 间隔只来自 `useSettingsStore`.
- command 不复制 Card, StatusBar, registry 或 persistence 逻辑.

状态和持久化:

- settings 与 stocks 的每次写入都走 `withFileLock` 加原子 replace, 锁内重读最新文档后合并.
- 不在多个 store 中保存同一配置字段; 非组件代码读写其他 store 用 `useXxxStore.getState()`, 不通过 selector 订阅.
- 不直接修改 Zustand store 内部字段绕过 action (测试 setup 和明确初始化除外).
- 不新增兼容 alias, migration 或 deprecated API, 除非任务明确要求.

UI 和输入:

- 浮层打开时底层 command 与本组件输入一律失活 (`isActive: !overlayOpen.open`), 共享组件的 `isActive` 由 command 传入.
- 浮层按键以自身 hint 为准: hint 展示什么按键, 监听就只处理什么按键.
- 方向键都有 vim 等价键 `h`/`j`/`k`/`l`, 判定统一走 `apps/cli/src/lib/keys.ts` 的 `keyDirection`.
- 所有退出走 Ink `useApp().exit()`, 不调用 `process.exit()`; 所有持久化在退出前 flush.

文案和命名:

- 显示文案只放 catalog, 组件与常量表存 `MessageKey` 并在渲染处解析; 新增键先改 `types.ts`, 再三份 catalog 同步补齐.
- 复数键的计数占位符必须叫 `{count}`; 数值单位是数据不是文案, 定义在 `apps/cli/src/lib/format.ts`.
- 中文文案和文档只用 ASCII 标点, 禁止全角标点, 顿号, U+3000 和 emoji.
- store 类型带 feature 前缀 (`StockListRow`), 共用类型 `StockEntry` 除外; HTTP 用 `fetchX`, 文件用 `loadX`; 同一种数据在各层同名.
- 本地 import 显式写 `.ts` 或 `.tsx` 后缀.

测试:

- 测试目录镜像 `src/`, 一个源文件一个测试文件, 测试路径把 `src/` 换成 `tests/` 并补 `.test` 后缀; 跨文件守卫放 `apps/cli/tests/architecture.test.ts`.
- 测试必须隔离 `XDG_CONFIG_HOME`, 涉及渲染帧或文案时固定语言 (`setActiveLocale(DEFAULT_LOCALE)`).
- 改动 `ColumnSpec.widths`, `format.ts` 单位档位或 `Settings` 字段时必须同步对应的守卫用例.

## 验证

修改后至少运行:

```bash
pnpm typecheck
pnpm lint:check
pnpm fmt:check
pnpm test
pnpm test:coverage
pnpm build
git diff --check
```

需要写入格式时先运行 `pnpm exec oxfmt <changed-files>`.

交互冒烟需要 PTY 和足够终端尺寸:

```bash
script -qec "stty cols 160 rows 40; XDG_CONFIG_HOME=$(mktemp -d) pnpm dev" /dev/null
```

涉及 settings 或 stocks 时设置临时 `XDG_CONFIG_HOME`.

完整流程见 `.agents/skills/verify/SKILL.md`.
