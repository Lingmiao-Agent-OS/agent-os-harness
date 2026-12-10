# 决策索引与实施状态

> ADR-0000 至 ADR-0009 于 2026-11-22 完成全量复核；同日新增 ADR-0010，记录 App、Harness 与 CloudCLI 的跨仓职责，业务改造尚未实施。2026-11-25 新增 [ADR-0011](0011-formal-document-governance.md)，批准正式研发文档治理与历史迁移，第一阶段 PR #44 已合并；补充决策收敛为 Doctor 轻量校验及变更收据，Agent + Git 执行与回退。同日批准 [ADR-0012](0012-artifact-diag-capability-restoration.md)，恢复并增强原生绘图能力；PR #53 已合并 Archify 第一阶段，交互、导出、浏览器和宿主验收仍待推进。2026-11-26 新增 [ADR-0013](0013-adaptive-delivery-idempotent-providers.md)，批准自适应交付、Delivery Candidate、幂等回执以及 GitHub/CNB Provider 契约；新增 [ADR-0014](0014-dev-verify-ci-observation.md)，批准 dev-verify 候选绑定 CI 观察、稳定快照与有限重试契约。设计权威是 ADR 与 `plugins/lingmiao-ai-bridge/protocols/decision-tree.md`。2026-11-27 新增 [ADR-0018](0018-aib-go-front-door-routing.md)，收口 `aib:go` 的作用域化状态信号、Verify → Review → Ship 条件路由和 `dev-doc/v2` 注册契约；新增 [ADR-0019](0019-doctor-host-maintenance.md)，收口 Doctor 的 settings/Hooks 分层维护与 Context Mode 只读握手探针。2026-11-27 已合并 ADR-0020（插件脚本归属）、ADR-0021（作用域化会话恢复）和 ADR-0022（集成契约边界）；新增 ADR-0023，冻结 PR #21 D01–D13 的 Harness 基线和三方职责边界。当前代码事实、尚缺实现和未完成验收见 [实施状态](../implementation-status.md)。

## 权威顺序

1. `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` 约束当前运行路由。
2. ADR-0005 和 ADR-0006 约束当前目标架构和研发边界。
3. ADR-0000 维护路线图和决策状态。
4. 其他 ADR 记录已批准的专题决策、实验和迁移边界；[ADR-0010](0010-thin-app-and-cloudcli-boundaries.md) 统一 App、Harness 与 CloudCLI 的职责和定制清退边界，不替代当前运行路由；[ADR-0011](0011-formal-document-governance.md) 约束正式文档治理的目标规范，主干已更新路径协议，已安装旧版与既有项目约定继续兼容。
5. 代码、CI、宿主、Provider 和部署记录只证明实施事实，不会改变决策本身。

## 决策状态

| ADR | 主题 | 已实现 / 已批准 | 尚缺实现或验收 |
|---|---|---|---|
| [0000](0000-harness-optimization-roadmap.md) | 总路线图 | 原生核心底座已合并；全量状态已复核 | 路线图仍在实施，不等于整体验收完成 |
| [0001](0001-centralized-project-memory.md) | Octop Memory 与 claude-mem 退役 | 客户端、清退及 REST/MCP 适配；PR #26 已合并、CI PASS | 网页 REST 历史导入与持久任务接入尚缺实现；真实 token/提炼/跨端联调未验收；外仓 App #20 已关闭未合并，清退转入 ADR-0010 后续实施 |
| [0002](0002-retire-ecc-integration.md) | ECC 退出运行态 | main 活动入口与同步链清退完成 | 真实旧缓存升级、跨宿主与旧数据备份恢复验收 |
| [0003](0003-adaptive-aib-rules-routing.md) | 风险分级和轻量路由 | 原生路由与 P0/P1/P2 规则实现 | 真实宿主交互、误拦与路由效果验收 |
| [0004](0004-flow-authority-and-reliability.md) | AIB Hook 与状态可靠性 | 六事件 dispatcher、规则事务、项目根与状态边界实现 | 三宿主真实事件、安装升级与混合版本验收 |
| [0005](0005-skill-and-hook-simplification.md) | Skills、Hooks 和第三方框架瘦身 | 核心架构、20 个 Skill、Doctor、规则同步、Claude 更新适配和宿主日志恢复实现；本轮 CI PASS | 多项 Provider 生命周期和 RTK/Caveman 切换尚缺实现；真实宿主/服务验收未完成 |
| [0006](0006-aib-native-prototype-driven-workflow.md) | 原型驱动的 AIB 原生流程 | 原生入口、契约、Review 校验、brainstorm 交互和宿主日志恢复实现；本轮 CI PASS | Feature/Bug/MVP 与视觉交互实机交付链未验收 |
| [0007](0007-event-driven-decision-layer.md) | JEV 关键事件实验 | 仅批准实验设计 | 未实现、未运行，默认关闭；不计为核心流程已交付能力 |
| [0008](0008-playwright-cli-browser-standard.md) | Playwright CLI 浏览器标准 | 本仓迁移、安装策略和阻断适配 | CLI 兼容版本锁定尚未落实；真实浏览器和跨仓库迁移未验收；此前验收环境依赖 BLOCKED |
| [0009](0009-runtime-storage-and-git-hygiene.md) | 过程文件统一与 Doctor Git 忽略维护 | PR #29 已合并；仓库实现、核心与 Provider CI 矩阵 PASS | macOS/Windows 与真实宿主升级验收；不代表用户电脑已迁移 |
| [0010](0010-thin-app-and-cloudcli-boundaries.md) | App 薄层、Doctor 维护与 CloudCLI 会话边界 | App 保留 Claude Code/Codex 安装与更新，Doctor 借现有宿主 Agent 完成后续环境维护；官方及 Harness 既有交接/恢复能力保留 | 仅记录决策，业务改造尚未实施；参数读取与启动契约待设计验证，Agent 驱动的初始化闭环待落实与实机验证 |
| [0011](0011-formal-document-governance.md) | 正式文档治理、Feature 纵向归档与历史迁移 | PR #44 已合并（四项 CI PASS）；补充决策：轻量计划校验及变更收据已提交候选，Agent + Git 执行与回退 | 候选 CI 待核；实际迁移、回退与三宿主验收 NOT_RUN；不建设独立事务引擎、自动强制回滚、万能引用解析器 |

| [0012](0012-artifact-diag-capability-restoration.md) | artifact-diag 原生绘图能力恢复与上游融合 | 已批准；PR #53 已合并历史参考、固定版 Diagram Design 静态校验和 Archify 第一阶段结构运行时 | 交互、几何门禁、导出、自动修复、Playwright/宿主验收及其余图形类型仍待推进 |
| [0013](0013-adaptive-delivery-idempotent-providers.md) | 自适应交付、幂等发布与 GitHub/CNB Provider 契约 | 已批准；本候选实现 Delivery Candidate v2、幂等操作回执、CI/迁移/灰度/回滚确定性校验 | 真实 GitHub/CNB 交付、部署、迁移、回滚、Plane/Agent-OS 和三宿主验收仍 NOT_RUN |
| [0014](0014-dev-verify-ci-observation.md) | dev-verify 候选绑定 CI 观察与有限重试契约 | 已批准；本候选实现 Verify Handoff 内的 CI observation receipt、稳定快照和有限重试分类 | 真实 GitHub/CNB 观察、认证、跨设备恢复、浏览器/宿主和三宿主验收仍 NOT_RUN |

| [0015](0015-adaptive-bug-diagnosis.md) | dev-debug 自适应缺陷诊断与候选绑定修复契约 | 2026-11-26 已批准；PR #66 已合并（526f9cd） | 机器门禁、CI 与实际宿主/Provider 验收分别记录 |
| [0016](0016-adaptive-project-context-documentation.md) | dev-doc 自适应项目上下文与候选绑定文档治理 | 2026-11-26 已批准；PR #67 已合并（619c1d4） | 真实宿主、Provider 与跨项目迁移验收仍 NOT_RUN |
| [0017](0017-generic-image-artifact-contract.md) | 通用图像生成与编辑契约 | 2026-11-26 已批准；PR #68 已合并（b57aeeb） | Provider 实际调用、视觉验收与跨宿主验收仍 NOT_RUN |
| [0018](0018-aib-go-front-door-routing.md) | 统一前门路由信号与验证分流 | 已批准；PR #69 已合并（6a2a026），补齐作用域化状态信号、Verify → Review → Ship 条件菜单、dev-doc/v2 运行契约及回归测试 | 三宿主真实交互与端到端路由验收仍 NOT_RUN |
| [0019](0019-doctor-host-maintenance.md) | Doctor 宿主 settings/Hooks 分层维护与 Context Mode 握手探针 | PR #70 已合并（bd542a6），新增 reset-settings、reset-hooks、私有备份/恢复、脱敏 diff 和可选 MCP initialize/tools/list 探针 | 三宿主真实 settings/Hooks 写入和真实 Provider 冷启动待验收；未实现 Provider lifecycle 仍保持缺口 |
| [0020](0020-plugin-script-ownership.md) | 插件脚本归属与公共契约分层 | PR #71 已合并（`d2c3433`）；四项 CI PASS | 真实宿主升级与远程 Provider 执行 NOT_RUN |
| [0021](0021-scoped-session-recovery.md) | 作用域化会话恢复与安全接续 | PR #72 已合并：来源确认、跨宿主候选、checkpoint 保留、报告复用 | 实际宿主与跨设备恢复 NOT_RUN |
| [0022](0022-integration-contract-boundaries.md) | 集成契约边界收紧 | PR #73 已合并：Doctor 归属、artifact-draw PASS 回执、CNB 退役路由、aib:go 阶段路由和 dev-ship/v2 留存绑定 | 真实宿主/Provider 验收仍 NOT_RUN |
| [0023](0023-cross-repo-harness-baseline.md) | 跨仓 Harness 基线与职责边界 | 已建立 PR #21 D01–D13 的 Harness 映射、入口/执行/观察/验收边界和实施顺序 | H1–H4 契约、真实跨仓联调和 D13.4 实机验收待实施 |

“已批准”“已合并”“CI PASS”“真实验收 PASS”是不同维度。未实现的操作继续保留为实现缺口，不能合并到 `NOT_RUN` 的实机待办中。历史 PR、测试数量和 CI 链接只证明当时的版本；当前活动入口不再引用已删除的旧测试或旧 guard。

## dev-* 上游能力专项复核

本轮不修改已批准决策：以固定上游实现核对 13 个 dev-*，补研究/视觉恢复与交付机器门禁，173 个来源 blob 和 106 条能力完整记录于[专项审计](../reviews/dev-upstream-capability-audit-2026-11-22.md)。静态/行为/真实宿主证据分列，剩余 6 条 P2 实现缺口显式保留，三宿主仍为 NOT_RUN。

## 当前默认入口

- `/aib:go` 统一路由和状态感知菜单
- `/aib:handoff`、`/aib:handoff --recover` 统一交接和恢复
- `/aib:doctor` 负责诊断、规则迁移、修复、升级、恢复和可选组件管理
- 过程文件和 Git 边界由 [runtime-storage.md](../../plugins/lingmiao-ai-bridge/protocols/runtime-storage.md) 统一；Doctor 默认自动维护本机目录的忽略规则，`--read-only` 保留纯诊断
- 原生 Skill 交付链为 `dev-build → dev-verify → dev-review → dev-ship`

旧 workflow、旧 11 Phase、旧三体系接力和上游流程技能不在默认路由中。Context Mode 和 image-mcp 是常驻 MCP Provider。RTK、Caveman、Graphify、Context7、DeepWiki、TAS、UUPM、Jeecg、Lark 和 OCR Review Provider 由 Doctor 按需管理。Plane / Agent-OS 管正式任务，AIB 管本地 checkpoint、上下文引用和 evidence，Octop Memory 管长期经验。

## ADR-0016

[自适应项目上下文与候选绑定文档治理](0016-adaptive-project-context-documentation.md)：PR #67 已合并到 main。项目上下文 v2、候选绑定文档审计、文档影响检查、Graphify 边界和文档迁移治理已进入主干；真实宿主与 Provider 验收分列。

## ADR-0017

[通用图像生成与编辑契约、Provider 能力发现与非破坏交付](0017-generic-image-artifact-contract.md)：PR #68 已合并到 main。artifact-draw 已升级为通用 image-artifact/v2，增加只读 schema/validator、引用图角色、能力快照、紧凑 Provider 回执、精确内容与来源保护规则，并解除对单一 image-mcp Provider 的硬依赖。真实 Provider/宿主生成、视觉验收和跨宿主验收待分别记录。

## ADR-0018

[统一前门路由信号与验证分流](0018-aib-go-front-door-routing.md)：本 PR 补齐作用域化状态信号、Verify → Review → Ship 条件菜单、dev-doc/v2 运行契约及回归测试。三宿主真实交互与端到端路由验收仍 NOT_RUN。

## ADR-0019

[Doctor 宿主 settings 与 Hooks 分层维护](0019-doctor-host-maintenance.md)：候选实现增加 `--reset-settings`、`--reset-hooks`、对应私有备份/恢复及 `--probe` 下的 Context Mode MCP handshake；第三方内容和未验证宿主保持保护或 `NOT_RUN`。

## ADR-0020

[插件脚本归属与公共契约分层](0020-plugin-script-ownership.md)：PR #71 已合并；只调整 Harness 源码职责和引用路径，保留运行契约及已批准的项目文档治理边界。旧内部路径对照见 ADR。

## ADR-0021

[作用域化会话恢复与安全接续](0021-scoped-session-recovery.md)：同一 handoff 入口、报告和索引，增强完整来源确认、checkpoint 新旧状态判断、只读候选列表、重复恢复和 go 接续保护。PR #72 已合并到 main；真实宿主与跨设备恢复仍 NOT_RUN。

## ADR-0022

[集成契约边界收紧](0022-integration-contract-boundaries.md)：PR #73 已将 Doctor 归属识别、通用图像回执的 PASS 门槛、CNB 退役路由清理、aib:go 阶段分流，以及 dev-ship/v2 对留存 Verify/Review 记录的交叉绑定合并到 main。

## ADR-0023

[跨仓 Harness 基线与职责边界](0023-cross-repo-harness-baseline.md)：冻结灵妙 APP、CloudCLI 与 Harness 的职责、只读状态、候选版本和证据边界；真实跨仓宿主验收仍按 `PASS/FAIL/NOT_RUN/BLOCKED` 记录。

## ADR-0024

[可视化推理契约与解释性图示路径](0024-visual-reasoning-contract.md)：在保留 Visual Companion、artifact-diag 和 dev-prototype 边界的前提下，增加 `aib.visualization/v1` 解释性 Mermaid/SVG 产物，接入复杂设计、Debug 和 Verify 的触发与 stale 规则。CloudCLI/APP 消费和真实宿主验收属于后续阶段。

## ADR-0025

[原型到代码的视觉与交互保真闭环](0025-prototype-visual-fidelity-loop.md)：候选实施；冻结批准渲染证据、开发前读图、逐状态/视口对照及交付门禁。待仓库回归与 WCP 真机验证。
