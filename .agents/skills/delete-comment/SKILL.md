---
name: delete-comment
description: 清理 JS/TS 代码中的解释性注释. 将注释归类为同义反复, 借口, 过时和决策记录, 删除前三类并修复借口对应的实现, 把决策记录迁移到 docs/adr.
---

# delete-comment

按以下流程清理仓库中的代码注释. 目标是代码中没有解释性注释, 非显而易见的决策只存在于 `docs/adr/`.

## 1. 盘点

列出 JS/TS 代码中的注释:

```bash
git grep -n -E '^[[:space:]]*(//|/\*|\*)' -- '*.ts' '*.tsx' '*.js' '*.jsx' '*.mjs' '*.cjs'
pnpm lint:check
```

`pnpm lint:check` 会报告所有违反 `comment/no-new-comments` 规则的注释. 规则没有基线, 任何解释性注释都会失败.

## 2. 分类

对每条注释选择一类:

- 同义反复: 内容可以从代码, 类型名或变量名直接看出.
- 借口: 注释在为取巧实现辩护, 例如绕过类型系统或跳过本应处理的逻辑.
- 过时: 引用的文件, 函数, 字段, 行为已不存在.
- 决策记录: 记录非显而易见的权衡, 不变量, 安全规则或跨模块约定.

## 3. 处理

- 同义反复: 直接删除.
- 过时: 直接删除. 如果注释提示了失效的实现, 同时检查代码是否需要修复.
- 借口: 先修复实现, 再删除注释. 修复后运行 `pnpm typecheck` 和生产构建确认.
- 决策记录: 把内容写入 `docs/adr/` 的新记录或已有记录, 在 `docs/adr/README.md` 登记, 然后删除注释.

迁移时保留 "为什么" 和约束, 不要复制实现细节. 一条 ADR 可以汇总同一主题的多条局部注释.

## 4. 验证

```bash
pnpm fmt
pnpm typecheck
pnpm lint:check
pnpm test
pnpm build
```

`pnpm lint:check` 只检查 JS/TS 代码注释. 如果失败, 说明还有解释性注释或规则配置有问题.

## 5. 报告

说明:

- 各分类的注释数量和代表性例子.
- 迁移到 ADR 的决策编号.
- 修复的借口实现.
- 删除的注释行数, 以及剩余注释数量.
- `pnpm typecheck`, `pnpm lint:check`, `pnpm build` 的结果.

## 约束

- 不要删除功能性指令: `oxlint-disable`, `eslint-disable`, `@ts-`, `/// <reference>`, `/*#__PURE__*/` 等. 如果指令本身是借口, 先修复实现.
- 不要新增解释性注释. 需要说明时新增 ADR.
- 非代码文件不在注释检查范围内, 但仍应优先使用 ADR 记录决策.
