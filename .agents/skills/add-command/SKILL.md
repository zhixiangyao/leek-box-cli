---
name: add-command
description: 新增一个命令的完整流程. 覆盖注册表, 组件映射, 文案键, 命令分层, 测试和验证.
---

# add-command

按以下顺序新增命令. 注册表, 组件映射和文案缺一不可, 其余内容从注册表派生.

## 1. 注册表

在 `apps/cli/src/navigation/registry.ts` 增加命令名, title 和 description 的 `MessageKey`, 并把它加入命令列表.

不要在这里 import 组件, 也不要新增第二份命令列表.

## 2. 文案

先在 `apps/cli/src/i18n/types.ts` 增加 title, description, 命令标题和 hint 键, 再同步三份 catalog.

命令 title 和 hint 由命令自己解析, 不由 App 传入已翻译字符串. hint 必须与实际监听的按键一致.

## 3. 组件映射

在 `apps/cli/src/app.tsx` 的 `COMMAND_COMPONENTS` 增加 `Record<Command, ComponentType>` 的那一项. 类型会拦住漏配和多配.

## 4. 命令实现

按分层实现:

- `apps/cli/src/commands/<Feature>/index.tsx`: 渲染 Card, StatusBar 和视图.
- `hooks/use<Feature>.ts`: 输入, 订阅, 生命周期和轮询.
- `lib.ts`: 无 React 的纯函数和常量.
- `components/`: 只属于该命令的展示组件.

业务状态和持久化进入 `apps/cli/src/stores/` 或 `apps/cli/src/settings/`, 不要堆在 command 组件里. 共享状态使用 Zustand, React 生命周期和 Ink hooks 留在 hook 层.

## 5. 测试

新增 `apps/cli/tests/<feature>.test.tsx` 或 `apps/cli/tests/<feature>Lib.test.ts`, 至少覆盖:

- 命令自己的 title 和 hint 整串.
- 每个按键, 包括 vim 等价键.
- 浮层打开时底层输入失活.
- 数据为空, 失败和成功路径.

跨文件约束变化时更新 `apps/cli/tests/architecture.test.ts`.

## 6. 文档和验证

命令列表变化时更新 `AGENTS.md` 的命令说明和 `docs/adr/0002-cli-and-command-routing.md` 的路由决策. 然后运行 `.agents/skills/verify/SKILL.md`.
