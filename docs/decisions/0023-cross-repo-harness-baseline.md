# ADR-0023：跨仓 Harness 基线与职责边界

- 状态：BASELINE
- 日期：2026-11-27
- 上位设计：`Lingmiao-Agent-OS/agent-os-apps` PR #21、ADR-0002、implementation-roadmap
- 适用范围：灵妙 Agent Harness、灵妙 APP、CloudCLI 的跨仓协作
- 相关决策：ADR-0010、ADR-0011、ADR-0013、ADR-0014、ADR-0018、ADR-0019、ADR-0020、ADR-0021、ADR-0022

## 1. 目的

本记录把 PR #21 的 D01–D13 设计收口转换为 Harness 实施基线，先冻结三方职责、只读观察和证据边界，再推进 Host Adapter、Doctor 生命周期和 D13.4 验收。

本记录不替代 PR #21 的设计决策，也不提前批准跨仓发布。PR #21 的 D13.3 仍采用双通道、分组件升级与安全回退，D13.4 仍采用风险自适应与核心场景强制验收。

## 2. 三方职责

每项跨仓能力按入口、执行、观察、验收四个维度记录。

| 能力 | 用户入口 | 执行方 | Harness 观察与验收 |
|---|---|---|---|
| Claude Code/Codex 安装与更新 | APP 桌面 UI | APP 使用官方安装和更新能力 | 诊断结果、实际加载版本、兼容性和证据 |
| CloudCLI 官方 CLI、服务和运行时 | APP 或 CloudCLI UI | CloudCLI | 只读状态、能力、版本、服务和运行证据 |
| Harness 插件、研发组件和项目环境 | 宿主 Agent/APP 入口 | Harness Doctor 与运行中的 Agent | AI 诊断、安装编排、环境治理、恢复、验证 |
| Agent 会话、索引和官方恢复 | CloudCLI | CloudCLI | AIB 交接线索和证据，不建立第二会话权威 |
| Feature、Bug、Task 正式状态 | Agent-OS/Plane | Agent-OS/Plane | 只读投影、候选绑定和证据引用 |

Harness 不实现 APP 的桌面安装器，不接管 CloudCLI 的官方服务或运行时，不读取或复制 APP/CloudCLI 的私有数据库，不建立第二套正式任务或会话状态。

## 3. D01–D13 Harness 映射

| 决策 | Harness 基线目标 | 当前主干事实 | 后续工作 |
|---|---|---|---|
| D01 一站式桌面 | 提供 P0、流程、Doctor 和研发工具 | AIB 路由、Doctor、Skills 已在主干 | APP/CloudCLI 工作台联调 |
| D02 Agent 完全 CloudCLI | 保留 AIB 交接与证据线索，CloudCLI 保持会话权威 | handoff/recover 已有实现 | 明确消费 CloudCLI 只读恢复结果 |
| D03 APP 管本机基础环境 | Harness 管理自身规则、Hooks、研发组件和项目环境 | Doctor 与运行目录治理已实现 | 固化 APP→Harness 维护契约 |
| D04 优先复用与私有环境 | 受控运行目录、组件归属和不越界写入 | `.aib-runtime`、`.lingmiao`、Doctor hygiene 已实现 | 增加跨仓组件和兼容声明 |
| D05 CloudCLI 独立后台 | 不管理 CloudCLI 服务生命周期，只观察并验证 | Harness 未接管 CloudCLI 服务 | 由 CloudCLI 提供只读服务状态 |
| D06 长期 Draft 与分阶段 | 契约先行、证据与授权分离 | ADR/Skill/Verify/Review/Ship 已具备 | 建立三仓关联的 Feature/Delivery 记录 |
| D07 组件安装、版本和制品 | 仅管理 Harness 插件和研发组件 | Doctor 部分组件有 lifecycle，部分显式未实现 | 兼容清单、摘要、签名和组件回退 |
| D08 Provider、凭据和启动 | 读取并验证自身加载和宿主边界 | Host Adapter 有归一化与路径保护 | 冻结参数、凭据和启动顺序契约 |
| D09 Harness 首次安装与 Doctor | 诊断、计划、安装、修复、升级、恢复和验证 | Doctor 分层维护、备份、恢复和 MCP probe 已实现 | 统一只读状态并完成三宿主实机验收 |
| D10 工作区与 CloudCLI UI | 提供项目规则和研发证据契约 | Skill 和 runtime 协议已实现 | APP/CloudCLI 入口和证据回传联调 |
| D11 历史退出与技能分发 | 工程级 Skill 随仓库分发，不扩张 APP 技能中心 | 旧入口清退、Skill 路由和脚本归属已治理 | 旧客户端兼容窗口与迁移验收 |
| D12 过程可视化 | 提供 Feature/Task/Evidence/Review/Delivery 只读投影 | Schema、validator、candidate binding 已存在 | CloudCLI adapter、事件、权限和分页契约 |
| D13 发布与跨仓兼容 | 独立版本、兼容清单、能力检测、双通道和安全回退 | AIB v3.0.4，尚无跨仓 release contract | Preview/Stable、组件回退和 D13.4 门禁 |

表中“已实现”只表示主干代码、协议或静态测试存在，不表示真实宿主或跨仓验收通过。真实验收仍使用 `PASS`、`FAIL`、`SKIPPED`、`NOT_RUN`、`BLOCKED` 记录。

## 4. 跨仓契约优先级

按以下顺序冻结：

1. K4/K8：Host Adapter 维护与加载状态、独立版本、通道、候选和能力声明。
2. K6/K7：Feature/Task/Evidence/Review/Delivery 只读投影、事件快照、增量和断线校正。
3. K5：项目运行规则和按需消费边界。
4. K2/K3：配置、认证、启动前参数、工作区和 CloudCLI 嵌入。

公共状态至少绑定 `scope`、`owner`、`source`、`sourceRevision`、`candidate`、`version`、`channel`、`platform`、`architecture`、`capabilities`、`observedAt`、`operationId`、`verificationStatus`、`evidenceId` 和环境/策略摘要。

内部安装操作可以使用独立生命周期状态。对外验收只使用统一的验证状态，不能把“已计划”或 Provider 自报成功写成验收 PASS。

## 5. 实施顺序

- H0：修正主干事实、版本和职责基线。
- H1：版本化只读 Host Status、Version、Capability、Operation、Event、Diagnostic 契约。
- H2：固化 Host Adapter 与维护/加载状态，保留未实现能力的 NOT_RUN/BLOCKED 语义。
- H3：为 Harness 管理组件增加 Preview/Stable、完整性、升级、恢复和安全回退 Receipt。
- H4：在现有 Verify、Review、Ship 链路中加入 D13.4 核心场景矩阵和逐场景 PASS 门禁。
- APP 和 CloudCLI 在 H1/H2 契约稳定后分别接入，不能反向改变 Harness 的职责边界。

H3 与 H4 可以在 H1 之后并行设计，但最终交付按 H3 后 H4 的顺序验收。跨仓真实验收必须在公共契约、候选版本和证据绑定完成后进行。

## 6. 明确不建设

本基线不建设：

- APP 的 Claude Code/Codex 安装器或桌面 UI；
- CloudCLI 官方 CLI、服务或运行时替代实现；
- Harness 对 CloudCLI 会话数据库的复制；
- 第二套 Plane/Agent-OS 任务账本；
- 第二套 CloudCLI 会话恢复权威；
- 无组件声明、无证据的万能自动回滚执行器；
- 用 Fixture、静态 Schema 或 CI PASS 冒充真实宿主验收。

## 7. 验收约束

D13.4 的风险自适应只影响附加验证面，不能省略核心场景。核心场景至少覆盖 Doctor 生命周期、分组件升级与回退、中断恢复、Host Adapter 只读状态、事件/版本/验收证据链和 APP/CloudCLI 边界。

每个核心场景必须绑定当前候选 SHA、制品摘要、目标平台/宿主、环境摘要、实际操作、观察结果、失败/恢复路径和脱敏附件。缺少设备、权限、认证、制品或候选绑定时记录为 `NOT_RUN` 或 `BLOCKED`，Review 与 Ship 不得放行。

## 8. 当前状态

本记录是跨仓实施基线。它不宣称 D01–D13 已全部实现，也不宣称真实平台验收完成。后续 PR 必须引用本记录和 PR #21 的对应决策，并保持 APP、CloudCLI、Harness 的职责边界。
