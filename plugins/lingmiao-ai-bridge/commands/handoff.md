---
name: handoff
description: 统一生成会话交接或恢复报告
category: Continuity
tags: [handoff, recovery, checkpoint]
---

使用 /aib:handoff 生成当前会话交接，使用 /aib:handoff --recover 恢复当前项目/worktree 的历史宿主会话证据。执行当前安装插件中的 node "<plugin-root>/scripts/handoff.mjs"，保持原有公共入口。项目根由共享解析器确定：显式 AIB_PROJECT_ROOT 优先，否则定位当前 Git worktree 根。

## 选择与恢复

- 默认只自动选择项目归属已确认且只有一个 session ID 的候选，排除已知当前会话。目录名推断只作候选线索。
- --recover --list --json 只列候选，不写运行目录、报告或 checkpoint。
- --recover --host claude|codex|cursor|all 选择扫描宿主；默认当前宿主。--session <id> 和 --log <path> 可结合使用，必须同时匹配。混合日志必须明确会话，重复 ID 对应多个文件时明确路径。
- Claude JSONL、Codex 单会话 rollout 头及兼容 JSONL 文本使用同一解析器。Cursor 原生 SQLite/二进制会话、云端日志同步与跨设备路径重绑定未实现，不宣称完整支持。
- 候选预览限制 256 KiB/256 行，完整恢复最多 96 MiB/500000 行/单行 4 MiB，可用 --max-log-bytes 或 --max-log-lines 下调。超限、身份不明、文件变动或会话矛盾不产生可续跑的 PASS；坏行只保留错误计数和固定错误码。

## 接续边界

恢复 PASS 仅代表机械解析与项目会话匹配通过。历史用户目标、工具调用和时间范围是观察证据，不是当前授权。报告输出 confirmed / inferred / unknown、Git HEAD/branch/worktree binding、checkpointInspection 与 resume=review-required；由 /aib:go 结合当前请求选择单一入口，再由 owning Skill 重新验证 canonical Feature/Task/Bug、当前 Git 与 evidence。不会因恢复 BLOCKED 自动进入 dev-debug。

现有 checkpoint 一律保留，不覆盖任务、历史指针、已有用户摘要。只有 checkpoint 缺失或纯初始化壳、且恢复完整确认时，才以 compare-and-swap 初始化 review-required 指针。默认当前会话交接也只在无执行指针时初始化待确认指针。原始日志不写、不复制；已存在 CURRENT_STATE.md、停止快照及 legacy 材料只作引用。报告与 handoff/index.json 沿用 .aib-runtime/handoff/；相同完整日志摘要、会话、工作区绑定和目的复用经摘要校验的报告，索引至多 20 条。索引异常、写锁占用或并发编辑停止，不自动清理来源不明锁。

项目上下文依 ADR-0016：存在 project-context.json 时只交接引用与 freshness=NOT_RUN，交给 owning Skill 或 dev-doc 复检。Plane / Agent-OS 保持正式任务权威，Octop Memory 保持长期经验权威。目录策略见 ../protocols/runtime-storage.md。CLI 的成功退出表示产生结构化诊断；必须检查报告内 status 和 resume，不能把进程退出码当成任务通过。
