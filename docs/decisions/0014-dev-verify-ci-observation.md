# ADR-0014：dev-verify 候选绑定 CI 观察与有限重试契约

- 状态：已批准，第一阶段实现候选
- 日期：2026-11-26
- 范围：灵妙 Agent Harness 的 `dev-verify`
- 依据：ADR-0005、ADR-0006、ADR-0013，及 PR #64 合并后的 main
- 主干基线：`746bdacc6a71ac760df7e89f43b4d714396c2243`

## 1. 背景

`dev-verify` 已经能够验证单条 evidence 的候选 SHA、执行结果、退出码、
artifact 和 CI check inventory，也已经为 Review 生成 immutable
Verify Handoff。当前缺口是：这些规则主要验证已经保存的记录，缺少一个
可复用的、候选绑定的 CI 观察回执，用于表达 first/latest observation、
稳定快照、有限轮询、失败分类和中断后的恢复动作。

如果没有这个回执，宿主 Agent 仍可能在中断、超时、旧 head 或部分 check
列表的情况下重复查询，或者把一次成功的历史结果误用于当前候选。

## 2. 决策

### 2.1 复用既有 Verify Handoff

不创建第二个 evidence index、CI ledger 或 watcher 状态库。新交付意图可
在既有 `verificationHandoff` 内增加可选 `ciObservation`，使用
`verify-ci/v1` 契约。

回执绑定：

- provider；
- expected base ref；
- candidate SHA；
- first/latest observation；
- poll count、interval 和 bounded stop condition；
- 每次观察的 run ID；
- 完整 required-check inventory；
- 每个快照的 canonical digest；
- 非 PASS 结果的 resumeAction。

### 2.2 稳定 PASS

CI 观察只有在以下条件全部满足时才可成为 PASS：

1. 当前 head 与 Verify Candidate 一致；
2. 当前 base/ref 一致；
3. required checks 完整存在；
4. 所有 required checks 均 completed/success；
5. 至少有两次连续观察；
6. 两次观察的 canonical snapshot digest 相同。

旧 head、缺失 check、check 列表不完整、provider error、base drift 或
不稳定结果保持 BLOCKED/NOT_RUN/UNKNOWN，不得成为 PASS。

### 2.3 有限重试

只允许对明确分类为 `transient-provider` 或 `queue` 的失败自动重试一次。
第二次重试，以及 code/test、migration、security、policy、auth、
permission、schema、head-drift、unknown 等结果，必须交给所属阶段或审批
人。

重试继续绑定原 candidate，并保留第一次观察。校验器只分类和校验回执，
不执行重试、不启动 watcher。

### 2.4 恢复和正式状态边界

中断恢复通过现有 `/aib:handoff`、checkpoint 和 resumeAction 完成。
Plane / Agent-OS 仍是正式 Feature、Bug、Task 状态权威。Octop Memory
只接收脱敏 retrospective，不参与 CI gate。

不建设后台 watcher、调度器、telemetry、独立 CI/CD 引擎或第二状态系统。

## 3. 实施与验收边界

第一阶段新增轻量 `verify-contract.mjs`、evidence validator 集成、正负
行为测试、Skill/source-record/registry/ADR 更新。真实 GitHub/CNB polling、
认证、跨设备恢复、浏览器/宿主执行和三宿主验收继续单列为 NOT_RUN。
