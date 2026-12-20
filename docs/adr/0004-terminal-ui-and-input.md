# 0004. 终端界面与输入

- 状态: 已采纳
- 日期: 2026-12-20

## 背景

Ink 的输入, 布局和退出都依赖组件挂载状态. 浮层, 终端尺寸和原始模式之间存在不直观的联动, 分别处理容易出现按键穿透或进程意外退出.

## 决策

- 浮层状态只在 `useOverlayOpen()` 聚合, 数据来自四个浮层 store. 高频 dim 判断使用模块级共享监听的 `useOverlayOpenValue()`, 不为每个 Text 重复订阅四次.
- 浮层打开时底层 command 的 `useInput` 通过 `isActive: !overlayOpen.open` 失活. 共享输入组件的 `isActive` 由调用方传入, 组件不自己读浮层.
- 浮层按键以自身 hint 为准: hint 展示什么就只监听什么. 方向键统一经 `keyDirection()` 识别 vim 的 `h/j/k/l`.
- App 的 `useInput` 常驻注册, 在回调里用 `overlayOpen.open` 早返回. 不使用 `isActive`, 因为尺寸不足时 `WindowSizeGuard` 会卸载整棵子树, 浮层持有的唯一活跃输入随之消失; Ink 会关闭 raw mode 并 unref stdin, 事件循环空转触发 `beforeExit`, 应用在拖动终端尺寸时退出.
- `WindowSizeGuard` 在尺寸达标时用一个终端尺寸的 Box 包住 children, 作为 `full` Card 百分比尺寸的基准. 脱离这个祖先时 `height: '100%'` 没有确定值.
- `full` Card 不自行读取终端尺寸. 测试显式提供给定尺寸的父盒锁定这条契约.
- 网格和滚动条的钳制逻辑因 components 不能 import commands 而各有一份. 改动一处时必须同步另一处, 并由测试锁住落点一致.
- 浮层绘制顺序固定为菜单, 详情, 删除确认, 通用确认; 最后绘制的是最上层, 其余浮层保留挂载和状态.
- 菜单开关直接用 `useDialogMenuStore.highlightedType`, 不再设布尔字段. 菜单被通用确认遮住时保持挂载和高亮.
- 删除确认只在 confirm 阶段接受 n/y, done/error 阶段只接受 esc. 通用确认用于菜单的重置入口: 失败时保留弹窗并显示错误, 成功后菜单仍保持打开.
- 详情只在打开时处理周期数字键, 菜单与详情互斥, 无需互相判断.

## 影响

- 新增输入先确认它属于哪个浮层或 command, 再确定 hint 和监听, 不能只加监听不展示.
- 新增常驻 UI 时评估它是否可能是唯一活跃的 `useInput`; 进程级输入必须留在 App.
