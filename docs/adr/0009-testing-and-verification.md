# 0009. 测试与验证

- 状态: 已采纳
- 日期: 2026-12-20

## 背景

Ink 组件的测试同时受终端尺寸, 颜色环境, 系统语言, 真实定时器和配置文件影响. 不隔离这些环境时, 用例会在 CI 和开发机上得到不同结果, 甚至读写用户真实配置.

## 决策

- 一个源文件一个测试文件, `apps/cli/tests/` 的目录镜像 `src/`, 测试路径把 `src/` 换成 `tests/` 并补 `.test` 后缀, 文件名与源文件一致. `apps/cli/tests/architecture.test.ts` 是跨文件守卫的刻意例外, 新增全局约束继续放这里.
- 涉及 settings 或 stocks 的测试必须隔离 `XDG_CONFIG_HOME`.
- 断言渲染帧或文案的测试必须固定语言. `activeLocale` 初值是 zh-hans, 但 `language: auto` 会跟随环境, 所以由 `resetStores()` 和相关 `beforeEach` 显式固定.
- `FORCE_COLOR` 由 `apps/cli/vitest.config.ts` 的 `test.env` 提供, 必须在任何模块加载前生效. chalk 在模块求值时定下颜色档位, 测试文件里再设已经太迟.
- `setupFiles` 先加载 `apps/cli/src/lib/polyfill.ts`, 与生产入口一致. 测试直接 import 源文件, 不经过 `main.tsx`.
- 纯类型文件不计入覆盖率. 全局阈值是防回落基线, 不是目标值.
- 两键序列必须分开写入并让出一拍: Ink 会把同一 tick 的多个字符按粘贴合并处理.
- 使用 fake timers 时只替换 interval, 保留真实 `setTimeout`, 让 Ink 的渲染调度和等待函数继续工作. 推进时钟前先让出真实时间, 等 effect 挂载定时器.
- 架构守卫机械检查本地 import 后缀, 依赖方向和纯状态层不引入 React/Ink.
- 验证命令为 `typecheck`, `lint:check`, `fmt:check`, `test`, `test:coverage`, `build`, `git diff --check`. 交互冒烟使用 PTY 和 160x40 终端.

## 影响

- 新增测试先复用 `apps/cli/tests/helpers/`, 不复制渲染, 按键和等待逻辑.
- 文件命名, 环境隔离和守卫用例的完整流程见 `.agents/skills/add-test/SKILL.md`.
- 新增环境敏感行为时优先加守卫用例, 不只靠人工冒烟.
