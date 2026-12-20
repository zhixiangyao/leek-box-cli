# 0006. 行情请求与轮询

- 状态: 已采纳
- 日期: 2026-12-20

## 背景

行情请求同时受轮询间隔, 用户配置的超时和最小耗时影响. 旧请求可能在新请求之后返回, 旧页面或旧周期的结果不能覆盖当前状态.

## 决策

- 所有轮询使用 `usePolling()`. 它在实例内自调度: 挂载后立即执行一次, 单实例最多一个 in-flight task, `intervalMs` 是相邻任务的最小启动间隔.
- 任务结束后只等待 `intervalMs - taskDuration`; 耗时超过间隔时下一轮立即开始, 但不并发. 手动 refresh 在请求中忽略, 不排队.
- 卸载或 `restartKey` 变化时清 timer 并 abort 当前请求. 详情的 `restartKey` 必须包含 code 和 period.
- 所有行情请求套同一个 timing wrapper. 每次请求开始时读取最新 `requestTimeoutMs` 和 `minimumRequestDurationMs`; 配置变化不影响已启动的请求.
- 调用方 signal 与 `AbortSignal.timeout()` 用 `AbortSignal.any()` 合并. `timers/promises` 统一抛 `AbortError`, 因此中止时显式还原调用方的 reason.
- minimum duration 只补成功请求, 失败和 HTTP error 立即返回. 补时期间仍响应调用方中止.
- 实时行情必须先读 `arrayBuffer()` 再用 `TextDecoder('gbk')` 解码. `response.text()` 无法按 GBK 正确解码.
- 腾讯用空格把短名称补齐到固定显示宽度, 解析时去掉全部空白字符, 否则名称列截断会按填充空格计数.
- 年 K 用后复权月 K 在本地按年份聚合: 年末收盘价, 区间最高/最低和累计成交量.
- 可能跨轮次的异步结果必须带代数或当前参数检查. 离开页面再进入时, 上一轮的结果不落地, 也不得清空新一轮的数据.

## 影响

- 新增行情接口复用 timing wrapper 和解析层, 不另写超时, 重试或轮询定时器.
- 新增异步 store 动作时先明确它的失效条件, 再决定用 `generation`, 当前参数还是两者.
