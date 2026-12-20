# 0002. CLI 启动与命令路由

- 状态: 已采纳
- 日期: 2026-12-20

## 背景

命令元数据同时服务 CLI 帮助, 菜单, 路由和启动校验. 如果各处分别维护命令列表, 新增命令或修改文案时必然漏配.

## 决策

- `apps/cli/src/navigation/registry.ts` 是命令元数据的唯一来源, 对外只交出 `MessageKey`, 由消费方自行翻译. 注册表不持有组件.
- `apps/cli/src/app.tsx` 的 `COMMAND_COMPONENTS: Record<Command, ComponentType>` 是唯一的组件映射. 类型穷尽保证漏配和多配都编译失败.
- 默认命令只写在 `DEFAULT_COMMAND`, `toCommand()` 和命令 store 初值都取它. 非法命令由入口报成未知命令, 退出码为 2.
- 注册表 title 和命令组件自持的 title 是刻意保留的两份 `MessageKey`: 键名写错由 `MessageKey` 类型拦住, 张冠李戴由各命令自己的测试整串断言拦住.
- Command 的 `index.tsx` 负责渲染, 状态, 输入和副作用放进 hook. 纯终端尺寸派生的值留在 index, 要和业务状态一起计算的尺寸值留在 hook.
- 复杂 store 使用 `createXxxStore(dependencies)` 注入网络, 文件和时间, 不使用 DI 容器. 注入字段用 `typeof` 指向真实函数, 只有没有对应真实函数的字段手写签名.
- 选中行, 滚动位置和排序模式是视图状态, 留在 hook; store 只持有按自选股文件顺序排列的数据. React 组件和 hook 使用窄 selector, 非组件代码用 `useXxxStore.getState()`.
- `parseCli()` 按 `tryLoadSettings()` -> `applyLanguage()` -> `genHelpMessage()` 的顺序执行. 语言必须先就位, 因为之后的错误和帮助文案都要按用户配置的语言渲染.
- 读配置失败时 `tryLoadSettings()` 返回 undefined 文档, 不在参数解析阶段抛错; 真正的读取和修复错误由 `initializeSettings()` 给出. 版本过新的文件仍拒绝读取, 但 `language` 随错误带出, 用于 "请升级" 的文案.
- 未知命令优先于 `-h`/`-v`; `--config foo` 这类未知 flag 不阻断启动, 但独立值可能落入位置参数并被判成未知命令.
- 顶层异常统一转成 `app.runFailed` 和退出码 1. help/version 打印前监听 stdout 的 EPIPE, 下游管道关闭时不产生未处理异常.
- `apps/cli/src/main.tsx` 只做入口接线: 预读文档传给 persistence, 避免启动时再读一次; 设置 router 初值; 使用 alternate screen 渲染; finally 中 flush persistence.
- `apps/cli/src/lib/polyfill.ts` 必须在可能使用 `getOrInsertComputed` 的模块之前求值, 因此它是入口第一个本地 import, 也是 vitest 的 setup 文件.
- 退出只走 Ink `useApp().exit()`, 不调用 `process.exit()`.

## 影响

- 新增命令要改注册表, `COMMAND_COMPONENTS`, 命令自己的 title/hint 键和三份 catalog, 其余派生.
- 启动链路的任何新增副作用都要在 render 前完成, 首屏和首次请求必须读到已 hydrate 的配置.
