---
name: verify
description: 执行完整的格式化, 静态检查, 类型, 测试, 覆盖率和构建验证, 并在需要时做 PTY 交互冒烟.
---

# verify

按顺序执行. 任何一步失败都先修复, 不要跳过后续步骤.

## 1. 格式

需要写入格式时先格式化改动文件:

```bash
pnpm exec oxfmt <changed-files>
```

然后检查:

```bash
pnpm fmt:check
```

## 2. 静态检查和类型

```bash
pnpm lint:check
pnpm typecheck
```

`comment/no-new-comments` 是错误级别. 出现注释错误时按 `.agents/skills/delete-comment/SKILL.md` 处理.

## 3. 测试和覆盖率

```bash
pnpm test
pnpm test:coverage
```

覆盖率阈值是防回落基线. 新代码应带测试, 确实无法覆盖的分支先说明原因再调整阈值.

## 4. 构建和差异检查

```bash
pnpm build
git diff --check
```

## 5. 交互冒烟

涉及 UI, 输入, 启动或退出时, 用 PTY 和足够终端尺寸运行:

```bash
script -qec "stty cols 160 rows 40; pnpm dev" /dev/null
```

涉及 settings 或 stocks 时设置临时配置目录, 不读写用户真实文件:

```bash
script -qec "stty cols 160 rows 40; XDG_CONFIG_HOME=$(mktemp -d) pnpm dev" /dev/null
```

检查首屏, 命令切换, 浮层, 终端缩放和退出后的持久化. 退出后确认临时目录里的 `settings.json` 合法.

## 6. 报告

列出每条命令的结果. 失败时给出文件和错误, 不要只写 "测试通过".
