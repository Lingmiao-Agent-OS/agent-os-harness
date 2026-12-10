# ADR-0021：作用域化会话恢复与安全接续

- 日期：2026-11-27
- 状态：候选实施，等待 PR 验证及合并
- 继承：ADR-0005、0006、0009、0016、0018、0020

## 背景

现有 handoff 可以输出恢复摘要，但目录名推断、混合 JSONL 的跨会话记录、Codex 单头 ID、截断日志与陈旧 checkpoint 之间的证据边界不足。普通交接或恢复直接替换已有下一步指针，也可能破坏现行任务。重复恢复产生重复报告和历史指针。

## 决策

1. 保留现有唯一入口 aib:handoff、checkpoint.json 和 handoff/index.json，不增加状态账本、常驻进程或恢复数据库。脚本归属沿用 ADR-0020。
2. 候选确认只基于宿主 envelope 项目路径和会话标识。单会话 Codex rollout 的 session_meta 头可绑定其后未重复标 ID 的记录；混合会话要求显式选择，禁止用嵌套工具参数当宿主身份。默认排除已知活跃会话；跨宿主扫描通过 --host，--list 只读。明确指定文件不免除项目与会话校验。
3. 预览 256 KiB/256 行、最多 80 候选；解析最多 96 MiB/500000 行、单行 4 MiB。完整来源摘要与文件身份复核、解析错误计数；坏行不回显内容。截断或身份歧义时 BLOCKED。脱敏为有限模式与最小摘要，不承诺识别任意秘密。
4. 恢复 PASS 是日志解析与会话项目匹配，不代表任务就绪。binding 保存当前 project/worktree/HEAD/branch；checkpointInspection 区分 missing/current/stale/unbound/blocked。历史源分支/提交仅是观察。现有执行 checkpoint 原样保留；空 checkpoint 才以摘要 CAS 初始化 review-required 指针。非 Git 项目不伪造 Git 绑定。
5. aib:go 只根据当前请求和既有允许的状态文件选入口，恢复指针必须复核；owning Skill 重新验证 Git、Feature/Task/Bug 及证据。恢复阻断不是开发失败，不能擅自执行历史指令。
6. 相同完整日志摘要、会话、当前绑定和交接目的，在最近 20 条索引中复用已校验报告。写锁和摘要 CAS 防止常见并发覆盖；遇未知锁、损坏索引、已修改报告停止。不引入多文件事务引擎或自动清理未知锁。
7. 维持原始日志只读、用户摘要只引用、Plane/Agent-OS 正式任务权威、Octop Memory 长期经验权威。真实 Claude/Codex/Cursor 宿主验证、Cursor 原生 SQLite/二进制会话、跨设备源映射及远程同步分别记录，后两者本轮不新增实现。

## 验收

- Claude 既有隔离、长日志和明确来源 fixture；Codex rollout 头、混合项目会话、未确认来源、选择器冲突、截断、脱敏、活跃会话排除。
- 只读列表、旧 checkpoint 保留、重复恢复、报告篡改、损坏索引、占用写锁及摘要 CAS。
- aib:go v4 状态面不扩展；新旧公开入口、安装包 smoke、核心 Node 20/22 与 Context Mode 冷启动 Node 22/24。
