# 0003. 设置持久化与跨进程锁

- 状态: 已采纳
- 日期: 2026-12-20

## 背景

多个 CLI 实例可能同时修改同一份 `settings.json` 和自选股. 直接覆盖会丢掉其他进程刚写入的字段, 直接写目标文件会在崩溃或并发读取时暴露半份 JSON.

## 决策

- 所有 settings 与 stocks 写入都在 `withFileLock()` 内重读最新文档, 只合并当前操作负责的字段, 再原子替换.
- 配置目录优先级为非空 `XDG_CONFIG_HOME`, Windows `%APPDATA%`, `~/.config`. 空字符串的 `XDG_CONFIG_HOME` 按未设置处理.
- 所有数值设置更新都经过 `normalizeSettings()`, 始终保证 `minimumRequestDurationMs <= requestTimeoutMs`.
- 锁通过同目录临时文件加 hard link 发布: 目标 lock 文件一出现就是完整元数据, 不会暴露空文件. 写入临时文件后 rename 替换目标文件.
- 锁元数据含随机 token, pid 和 createdAt. 释放前校验 token, 避免删掉已被其他进程接管的锁. 存活进程且未超过 30 秒 lease 时不清理.
- 元数据读不懂的锁按残留处理. 只按 mtime 清理会受机器时钟偏移影响: 偏移为正时, 清理可能永远晚于 busy 超时. 因此保留一半等待预算给这类清理, `LOCK_UNREADABLE_GRACE_MS` 由 `LOCK_TIMEOUT_MS` 折半派生, 不再合并成独立常量.
- `parseSettingsDocument()` 按白名单重建文档. 未知字段不会原样写回, 因为当前程序读不懂的新版本字段可能被静默丢掉.
- `schemaVersion` 只用于判断, 不做迁移. 高于当前版本时抛 `SchemaVersionTooNewError`, 读取层不套 "文件损坏" 包装, 重置也拒绝覆盖. 缺失版本按当前版本接受, 下次写盘补齐.
- 该错误带出文件里的 `language`. 文档整体被拒绝时, 只有 "请升级" 这句话仍应使用用户配置的语言.
- `appVersion` 描述写入文档的程序, 每次写盘重新盖章. 它是排查信息, 不参与兼容判断.
- 持久化使用 100ms debounce 合并 patch, 串行写入. 失败保留 pending patch, 后续变更或退出时重试; `stop()` 幂等并 flush.
- 错误上报不能中断持久化. `onPersistenceError` 自身抛出的异常被吞掉, 原始保存错误仍保留在 `persistenceError` 中等待重试.
- 全量重置先在锁内重置文件, 成功后再同步内存; 文件失败时内存不变.

## 影响

- 新增写入路径必须复用锁内读改写函数, 不在调用方先读再写.
- 新增文档字段时区分可选字段和破坏性结构变化; 只有后者增加 `schemaVersion`.
- 股票名称不持久化, 只来自实时行情.
