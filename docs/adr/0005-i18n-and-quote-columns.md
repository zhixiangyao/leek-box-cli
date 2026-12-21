# 0005. 国际化与行情列

- 状态: 已采纳
- 日期: 2026-12-20

## 背景

界面同时支持简体中文, 繁体中文和英文. 语言检测, 文案键, 数值单位和表格列宽互相影响: 英文表头和单位通常更宽, 语言切换又不能让终端宽度守卫把用户锁在设置页之外.

## 决策

- 语言集合为 `auto | zh-hans | zh-hant | en`. `auto` 按 `LC_ALL` > `LC_MESSAGES` > `LANG` 检测, 再回退 Node `Intl`, 最后回退 zh-hans. 环境变量明确给出不支持的语言时按默认中文处理, 不再回退 Intl.
- `activeLocale` 是从 settings 语言派生的渲染缓存, 不是第二份状态. 生产只由 `parseCli()` 和 settings persistence 写入, `setActiveLocale()` 只供测试.
- `apps/cli/src/i18n/types.ts` 是文案键和类型的唯一来源. 三份 catalog 用 `satisfies Message` 保证缺键和多余键都编译失败.
- `locale.ts` 持有语言常量和检测, `core.ts` 持有 `activeLocale` 与 `t()`, `useTranslation()` 是组件唯一入口. `catalog/index.ts` 只合成三份文案表.
- `{name}` 缺参时保留原文. 只有英文把复数键声明为 `{ one, other }`, 中文和繁体保持普通字符串.
- 复数形态只看 `params.count`, 复数键的计数占位符必须叫 `{count}`. 别名会让漏传 `count` 在编译期无感, 运行时静默落到 `other`.
- 数值单位是数据不是文案, 定义在 `format.ts`. 单位表用 `{ min, scale, decimals, suffix }`, 因为亿/万/手与 B/M/K/lots 是换算关系, 不是单纯换后缀.
- 每档的 `min * scale` 必须落在 1 附近. 否则该档在自己的下界就渲染成两位数, 相当于跳过一个数量级.
- `formatWithUnits()` 向上检查档位: 渲染值达到上一档起点时改用上一档, 避免四舍五入后出现 `1000.0K lots`. 比较前按本档小数位取整, 消除 scale 的浮点误差. 最高档上方没有档位, 超大值自然变宽, 由列宽守卫的取值上限约束.
- 行情列宽按 locale 分开. 英文表头和单位更宽, 名称列按最坏的 4 个 CJK 字符加 `...` 定宽.
- `stockListColumns(locale)` 和 `stockDetailColumns(locale)` 使用 `createTranslator(locale)` 并按 locale 缓存. 返回的列定义是共享的, 调用方不得就地修改; 需要改宽度时先复制.
- `MIN_TERMINAL_COLUMNS` 取全部 locale 的最大看板占宽加 chrome, 不随当前语言变化. 否则恰好满足中文宽度的终端切到英文后会被守卫拦住, 语言再也改不回来.

## 影响

- 新增文案先改 `types.ts`, 再同步三份 catalog.
- 改动列宽或单位档位必须同步 `apps/cli/tests/lib/quoteTable.test.ts` 和 `apps/cli/tests/components/WindowSizeGuard.test.tsx` 的守卫常量.
