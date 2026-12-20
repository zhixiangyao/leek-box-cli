# 0011. 公共组件契约与主题

- 状态: 已采纳
- 日期: 2026-12-20

## 背景

公共组件被多个命令和浮层复用. 尺寸, 输入, 遮罩和主题行为如果由调用方各自实现, 同一界面会出现不同的边界规则.

## 决策

- Card 支持 `full` 或显式宽高, 负责主题边框, 四角和上边框中段内容, 内容 padding, 可选 `mask` 和 footer. 五处边框内容都由 CardCorner 渲染, 固定单行并裁剪溢出.
- 上边框中段跨满内容区并居中, 与四个角同在一行. 它先于四角绘制, 内容过宽时被压住的是中段, 不是标题和角标.
- `full` 把宽高写成 100%, 不自行读取终端尺寸. 它必须有一个确定尺寸的祖先, 由 WindowSizeGuard 尺寸达标分支提供.
- Dialog 使用 absolute 全终端 Box 居中 Card, 外层透明, 让底层 dim 状态可见. 宽度由 `dialogContentWidth()` 和 `dialogWidth()` 统一计算: 内容先套上限, 外层取标题, 内容和 hint 的最大值, 下限 24, 再加 chrome 和预留, 上限为终端宽度减 2.
- Dialog 的 `above` 槽位不参与 Card 宽度, 也不在 Card mask 内. 目前只有菜单用它搭配 AppLogo.
- AppLogo 是两行等宽 ASCII art, 宽度不得超过 `MIN_TERMINAL_COLUMNS`. 它不铺 mask, 也不接受宽度参数.
- SpaceMask 用 absolute 空格铺满内容区. 测量只在需要 mask 的 Card 内进行, 首帧尚未测量时不渲染.
- ScrollBox 用 Ink 8 的 `contentOffsetY` 移动整份列表. 视口必须保留 `flexBasis={0}`, 否则内容高于视口时表头会被 flex 收缩挤掉. 可视行数取 `useBoxMetrics` 的 clientHeight.
- CheckboxGrid 的 `columnCount` 和 `columnGap` 是必填 prop, 组件不读取终端尺寸. 列数由 `gridColumnCount()` 按最小单元格宽度 24 推导并钳制到 2 到 8.
- 网格通过 key 重挂载清空勾选. `defaultCursor` 和 `onCursorChange` 只在挂载时读取, 用于删除后把光标放回原下标.
- TextInput 的 value 和 submitted 是组件本地状态. 业务 store 保存 `error` 和 `resetToken`; token 变化清空输入并重新激活.
- TextInput 激活期间通过 `useInputFocusStore` 引用计数, 让 App 忽略 q. esc 仍打开菜单, 是输入页的返回入口, TextInput 不消费 escape.
- 主题只定义颜色. Card 用 primary 边框, Text 默认用 foreground, StatusBar bright 用 accent, 菜单高亮用 highlight, 命令标题用 primary. 涨跌色, error, warning 和 success 是语义色, 显式 color 优先.

## 影响

- 新增公共组件时先明确尺寸, 输入和主题契约, 再由命令组合, 不在命令里复制公式.
- 修改网格或滚动钳制时同步 commands 侧和 components 侧两份实现, 测试必须锁住落点一致.
