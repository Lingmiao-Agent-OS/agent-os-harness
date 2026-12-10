# AIB 实施状态入口

最近复核：2026-11-22。ADR-0005/0006 的核心契约、原生入口、六事件 dispatcher、Doctor、机械交接和规则迁移已合并 main；此处不再维护旧实施分支状态。

- [仓库实施状态](../../../docs/implementation-status.md) 是实现事实、CI 证据、尚缺实现和真实验收的统一记录。
- [决策索引](../../../docs/decisions/README.md) 与 [路线图](../../../docs/decisions/0000-harness-optimization-roadmap.md) 记录每项 ADR 的目标和完成边界。
- 原生 Skill 来源与吸收范围保留在各 `skills/*/source-record.md`。
- 宿主日志恢复、多项可选 Provider 生命周期和历史导入 REST 页面仍有实现缺口；三宿主真实会话验收不能由 Node fixture 替代。
- Plane / Agent-OS 仍是正式任务状态的权威来源。
