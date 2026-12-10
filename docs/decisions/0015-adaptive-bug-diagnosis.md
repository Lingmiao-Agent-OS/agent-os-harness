# ADR-0015：自适应缺陷诊断与候选绑定修复契约

- 状态：2026-11-26 已批准；第一阶段 PR #66 已合并（main 526f9cd）；真实宿主与 Provider 验收仍按实际证据记录
- 基线：main `9fad7a901bfa5adbc8ef61b391a61d73825421b7`，PR #65 已合并
- 关联：ADR-0005 H19、0006 §三、0009、0013、0014
- 适用：灵妙 Agent Harness 原生 dev-debug / Build / Verify / Review / Ship

## 1. 背景

v1 已吸收根因优先、最小复现、单变量探针、先红后绿和三次失败停止方法。现有 validator 允许仅有 PASS 的复现作为根因证据，未绑定相同场景的红绿结果；修复提交必须等于交付候选，不能正确表达后续集成；CI observation、尝试历史和恢复缺少结构化绑定。

## 2. 正式决策（用户批准）

### D1：分离 source / fix / candidate SHA

保留唯一 Bug Record 及原始失败、每次修复和观察历史。sourceCommit 是故障源版本，fixCommit 是实际根因修复版本，candidateSha 是最终交付候选。不得重新标记旧证据。交付时证明 source→fix→candidate 的 Git 祖先关系并验证当前候选。rebase/squash/cherry-pick 导致历史不再是祖先时，保留历史记录，重新建立当前源/修复证据链并明确人工确认，不凭摘要放行。候选冻结后生成观察收据，避免 Git 自引用。

从 Verify CI 转入 Debug 时引用已保留的原始 evidence index 中的 verify-ci/v1，绑定 repository/provider/base/candidate/run/observation time/check/snapshot 和完整 handoff digest。复用现有 verify-contract，不另设 CI ledger。

### D2：风险自适应红绿回归

落实 ADR-0005/0006 的 quick / standard / strict。快速模式允许一个明确假设及编译器等原生失败/恢复循环；标准模式 3–5 个初始可证伪假设；严格模式覆盖生产、安全、数据、并发、性能、迁移、间歇性风险。任何模式均需要原始 FAIL、确认根因的观察、同一场景的红绿配对、原始重放及适用的相邻行为/清理。场景、测试/fixture/预期/重置定义摘要不可更改；故障版本新增测试时记录隔离测试补丁摘要。确无正确自动化测试 seam，可采用可重复观察的替代重放，记录理由和限度。无法复现或无法观测不声称修复完成。生产默认只读；缓解不等于修复。

扩展统一 evidence 的诊断角色和按场景观测字段，保留失败、超时、取消、部分结果和副作用。性能/间歇性需固定基线、样本、阈值和真实结果。确定性校验只校验保留的声明与关联，语义、真实执行及安全性仍由 Agent/Provider 负责。

### D3：有限重试和三次失败后独立架构复审

复用 ADR-0014 分类及同一候选最多一次自动 transient-provider/queue 重试；未知结果先查询，不盲目重发。区分 probe / retry / repair；实际失败修复计数持久保留。三次失败后不得开始第四次修复，除非有独立架构复审证据、明确授权及重新计划；不重置历史。历史故障、当前分支引入、外部问题和未知归属应区分，不能仅据推断豁免当前验收。

利用原有 checkpoint、handoff 和工作树/Git 发现恢复，先查正式 Bug 和现有记录，发现已执行的修复/测试/远程副作用时复用有效收据，输入变化时重验受影响证据。歧义、未知副作用和并行冲突阻断；不创建第二套 tracker、锁服务、watcher 或调度器。

### D4：脱敏经验项目优先写入 Octop Memory

Agent 自动筛选值得复用的技术经验，经脱敏后复用已配置的 Octop Memory 显式保存入口；默认项目范围，跨项目共享仅在既有策略授权时允许。不发送原始日志、客户信息、凭据、私有载荷或完整对话。保留经验摘要指纹/保存回执，未知结果先确认，失败记录 NOT_RUN/BLOCKED；记忆不是交付门禁或正式状态权威。Plane / Agent-OS 独占正式 Bug 身份、负责人和生命周期；已有授权集成可幂等更新并保留外部回执，无连接时仅有临时本地诊断引用。

## 3. 实施与兼容

增强原有 Bug Record schema、validator、evidence/Verify/Delivery gates、Skill/routes/source registry；旧 dev-debug/v1 记录继续可读、历史交付契约保持兼容，新 dev-ship/v2 Bug 交付不得使用 v1 绕过增强门禁。跨候选的候选回归必须为当前 SHA 的独立新观察，Verify Handoff 冻结 Bug Digest、验收矩阵和当前证据，Review 继续绑定同一 Handoff。禁止独立诊断引擎、第二 evidence index、后台调度、额外 Hook 或状态系统。

单元/fixture、静态门禁与真实宿主验收分别记账。真实 Claude Code/Codex/Cursor、GitHub/CNB 观察、生产、浏览器、Plane、Octop 和跨设备恢复须单列 NOT_RUN，不能由机器契约 PASS 替代。第一阶段未实现的自动执行能力由 Agent 按 Skill 运行，校验器不执行修复、重试、外部状态更新或记忆上传。
