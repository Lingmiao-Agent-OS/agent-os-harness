# ADR-0013：自适应交付、幂等发布与 GitHub/CNB Provider 契约

- 状态：已批准，第一阶段实现候选
- 日期：2026-11-26
- 范围：灵妙 Agent Harness 的 `dev-ship`
- 依据：ADR-0005、ADR-0006、ADR-0009、ADR-0011，以及 PR #60、#61、#62、#63 合并后的 main
- 主干基线：`9221b9b30c946e1abaedabcd17674fbb228214b4`

## 1. 背景

现有 `dev-ship` 已经能够消费 Feature/Bug、Task DAG、Verify Evidence
和 Review Record，并通过 `validate-delivery.mjs` 对候选 SHA、Git inventory、
Review chain、证据、批准和 release/deploy Smoke 做只读校验。

PR #63 又增加了 Verify Handoff 与 immutable Review Tuple 的绑定。但交付
目标之间仍缺少共同的候选身份和幂等回执：PR、merge、release、CNB build、
artifact、staging、canary、production、migration 和 rollback 可能由不同
Agent 操作，当前主要依赖 Skill 文本提醒重查远程状态，容易在中断或超时后
重复创建、重复提交或错误重试。

## 2. 决策

### 2.1 一个 Delivery Candidate

新交付使用现有 canonical delivery record 的 `dev-ship/v2` 增强契约。
候选固定 repository、branch、base、merge-base、candidate SHA、tree/diff
fingerprint、Feature/Task/Verify/Review digest、policy 和 environment
digest，并计算确定性的 `candidateId`。

旧 `dev-ship/v1` 记录继续可读取；不为 v2 创建第二个 delivery ledger。

### 2.2 幂等远程操作

所有远程操作使用：

`shipRef/candidateId/target/environment/operation`

作为 idempotency key。每个操作都记录 provider、request digest、attempt、
remote id、观察状态、时间和 resume action。

远程查询失败、权限失败、结果多于一个、超时未知或 candidate 不匹配时，
必须保持 `UNKNOWN` / `BLOCKED`，不得推断不存在或盲目重放。

### 2.3 GitHub 与 CNB Provider

GitHub 负责 PR、checks、merge、tag 和 release 的事实观察。CNB 在项目策略
启用时负责 build、test、image/OCI、staging、canary、production 和 status
观察。两者都是执行 Provider，不拥有 AIB、Plane/Agent-OS 或 Review 状态。

使用现有 CNB Review Runner、cnb-setup 和官方 CLI/API 边界；不建设常驻
Runner、独立 CI/CD 引擎、后台 watcher、调度器或第二状态系统。

### 2.4 CI 诊断和有限重试

CI 状态必须区分 PASS、PENDING、FAIL、NO_CHECKS、ERROR、UNKNOWN，并记录
candidate-bound observations、poll/stop 信息和 resume action。

Agent 可以诊断失败类型，但不能以模型判断替代 CI 事实。默认只有明确的
transient provider/queue failure 自动重试一次；第二次重试必须获得批准。
代码、测试、migration、security、policy、auth、permission、schema、
unknown 和 candidate drift 不自动重试。

### 2.5 发布安全

版本与 CHANGELOG 服从项目 release policy，必须识别新版本、同候选已有版本、
漂移和队列冲突。检测到 migration 时记录 plan/digest、兼容性、dry-run、
锁/备份风险、forward strategy 和 rollback strategy，优先使用
expand → migrate → verify → contract。

不可逆 migration 需要显式批准和备份/PITR 或分阶段恢复计划。不会建设自动
migration engine，也不会默认运行 down migration。

测试、staging、canary 和 production 是分离 target。production PASS 必须
同时匹配 candidate SHA、artifact digest、deployment revision、environment、
health 和业务 Smoke。旧版本 HTTP 200 不能证明本次部署成功。

Rollback 必须显式授权；保留原始失败，读取实际 landed merge shape，必要时
使用 revert PR。未知 merge shape、冲突、回滚部署失败或健康未验证均为
ROLLBACK_PENDING，不自动回滚、不绕过分支保护。

### 2.6 正式状态和经验闭环

Plane / Agent-OS 继续拥有 Feature、Bug、Task 正式状态。已有集成可使用
幂等键更新正式系统并保存外部 receipt；更新失败时保持 NOT_RUN/BLOCKED，
不在 AIB 中复制正式状态。

Octop Memory 只接收脱敏的 delivery retrospective 和经验指针，不参与
发布门禁，也不成为第二套交付账本。

## 3. 明确不建设的能力

- gstack 命令、Bun runtime、telemetry、Conductor 和 Aside；
- gstack 全局 budget/receipt store；
- detached background phase runner；
- 独立 CI/CD 引擎或调度器；
- 自动数据库迁移执行器；
- 自动 rollback executor；
- AIB 内部第二套 Plane/Agent-OS/发布状态库；
- 用 Provider “完成”直接替代 AIB Review/Ship 判定。

## 4. 实施与验收边界

第一阶段实现 v2 candidate、operation receipt、CI observation、migration/
rollout/rollback 结构和确定性校验；第二阶段接入 GitHub/CNB Provider 的
规范化观察与操作计划。所有真实 CNB/GitHub 运行、镜像/OCI、部署、迁移、
回滚、Plane/Agent-OS 更新和三宿主验收均单独记录，未运行前保持 NOT_RUN。

