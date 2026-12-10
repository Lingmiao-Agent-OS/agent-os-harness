# 0000：灵妙 Agent Harness（AIB）优化总路线图

| 属性 | 内容 |
|---|---|
| 最近核对 | **2026-11-22；ADR-0000 至 ADR-0009 全量复核，同日新增 ADR-0010 跨仓职责决策**；2026-11-25 增补 ADR-0011 正式文档治理决策（非全量复核） |
| 权威范围 | 决策索引、目标架构和实施状态 |
| 产品名称 | 灵妙 Agent Harness；内部代号为彩虹桥，技术缩写为 AIB |
| 仓库 | `ripotala2024/lingmiao-marketplace` |
| 当前状态 | **原生核心底座已合并 main，Claude 自动更新 PR #25 与 Octop REST 适配 PR #26 均已合并且各自 CI 通过。本轮宿主日志恢复实现和 CI 已通过；部分 Provider 管理、网页 REST 历史导入及浏览器版本锁定仍缺实现；真实宿主、Provider 和跨端服务验收未完成** |

## 一、最终目标

AIB 采用：

- 10 个主链 `dev-*` 原生研发 Skill，加 `dev-debug`、`dev-doc` 和 `dev-review` 三个跨生命周期入口
- 3 个 artifact 产物 Skill
- `aib:go` 统一路由和状态感知菜单
- `/aib:handoff` 统一交接与恢复
- `/aib:doctor` 统一诊断、修复、升级、恢复和可选组件管理
- CNB 作为代码和构建平台
- Octop Memory 作为长期记忆 Provider
- Playwright CLI 作为浏览器工具目标
- Codebase Memory 作为代码智能 Provider
- Claude Code 核心 Hook 固定为六个插件注册，用户 settings.json 默认写入零个 AIB Hook
- Plane / Agent-OS 作为正式任务系统

BMAD、Superpowers、OpenSpec、gstack 不组成默认研发流程。Context Mode 和 image-mcp 是常驻 MCP Provider。RTK、Caveman、Graphify、Context7、DeepWiki、TAS、UUPM、Jeecg、Lark 和 OCR Review Provider 由 Doctor 按需管理。TokenEconomizer 只吸收机制。

“常驻”表示宿主能从插件 manifest 发现并按 MCP 生命周期启动 Provider。它不代表进入 AIB 六个核心 Hook，也不代表 endpoint 或凭证始终可用。Doctor 负责常驻 Provider 的诊断、凭证、修复、升级和恢复。

## 二、决策状态

| ADR | 目标 | 当前事实 |
|---|---|---|
| 0001 | Octop Memory 替代 claude-mem | 客户端和 REST/MCP 适配已具备；网页 REST 历史导入仍缺实现，真实 token、提炼和跨端联调未验收；App 清退 PR #20 已关闭未合并，后续按 ADR-0010 实施 |
| 0002 | ECC 退出运行态 | 代码已合并，安装升级和跨宿主验收待完成 |
| 0003 | 风险分级和轻量路由 | 代码已合并，真实宿主路由回归待完成 |
| 0004 | AIB 自有 Hook 底座 | PR #7 已合并，真实宿主验收待完成 |
| 0005 | Skills、框架和 Hook 瘦身 | 核心底座、CNB Skills、Claude 更新适配和完整日志恢复已实现；部分 Provider 生命周期及互斥切换尚缺实现 |
| 0006 | 原型驱动的 AIB 原生流程 | 原生 Skill、契约、Review、brainstorm 与宿主日志恢复已实现；真实宿主和代表性交付链未验收 |
| 0007 | JEV 关键事件辅助判断 | 独立实验设计已批准，未实现、未运行，默认关闭 |
| 0008 | Playwright CLI 统一浏览器工具 | 本仓迁移代码为 `PASS`；CLI 版本锁定尚未落实，真实浏览器与跨仓库迁移未验收；此前环境依赖为 `BLOCKED` |
| 0009 | 过程文件存储与 Git 忽略 | PR #29 已合并：当前 worktree 的 `.aib-runtime`、Doctor 自动维护忽略和保留源的旧状态迁移；核心与 Provider CI PASS，真实宿主另列 |
| 0010 | App 薄层与跨仓职责 | App 保留 Claude Code/Codex 安装与更新，Doctor 借现有宿主 Agent 完成后续初始化；本轮衔接改造尚未实施，参数读取/启动契约待设计验证；现有官方及 Harness 交接/恢复能力保留 |
| 0011 | 正式研发文档治理与历史迁移 | PR #44 已合并，四项 CI PASS；补充决策及轻量计划校验/变更收据已提交候选，Agent + Git 执行与回退；候选 CI、实际迁移与真实宿主验收待核，不建设独立迁移引擎 |

## 三、当前权威

- 本路线图、0005、0006 和 decision-tree.md 共同描述当前目标与运行边界。
- App、Harness 与 CloudCLI 的跨仓职责、参数边界和定制清退范围以 [ADR-0010](0010-thin-app-and-cloudcli-boundaries.md) 为准，不把旧 App 分支作为新方案的实施基线。
- 正式研发文档的目标组织和旧框架文档迁移以 [ADR-0011](0011-formal-document-governance.md) 为准；主干已更新 runtime-storage 协议，旧版及既有项目约定继续兼容，不改变 ADR-0009 的本机数据边界。
- 旧 workflow、旧 11 Phase 和旧三体系接力内容只存在于历史归档分支，不构成当前流程。
- 代码、CI、宿主安装、Provider、部署和端到端验收分开记录，不把文档批准写成实施完成。
- Hook 不覆盖用户规则、原型基线、Feature Spec 或正式任务状态。

## 四、实施顺序

1. 保持原生 Skill、契约、Review Record、Bug Record、Project Context Pack、docsImpact、Evidence 和来源清单一致；用对应提交的行为测试和 CI 证明实现。
2. 完整日志恢复已实现并通过本轮 CI：宿主会话候选发现、项目/worktree 隔离、选择、流式解析和时间范围、confirmed/inferred/unknown 分层，以及交接后 checkpoint 下一步指针。真实宿主验收仍待完成。
3. 按实际使用优先级实现 Doctor 缺失的 Provider 生命周期与 RTK/Caveman 互斥切换；组件台账不能代替可执行适配。
4. 补齐 Octop 网页 REST 导入、鉴权与持久作业进度，再完成真实项目 token 的 capture、recall、save、get、history import 和模型提炼联调；外仓 App 清退单独跟踪。
5. 为 Playwright CLI 建立经过验收的版本锁定和兼容矩阵，再验证浏览器安装、真实业务场景与其他仓库迁移。
6. 在 Claude Code、Codex、Cursor 完成新装、升级、恢复、命令发现、MCP 和 Feature/Bug/MVP 交付链验收；Claude 自动升级必须包含旧包 → 原生更新 → reload → 解除阻断。
7. JEV 继续作为默认关闭的独立实验，未经实验实现和结果评审不进入核心流程。整体验收和回滚窗口结束后再按维护策略移除归档分支。
8. 按 ADR-0011 专项统一正式文档路径、Feature 归档与 Doctor/dev-doc 智能迁移；兼容发现已合并；按补充决策补轻量计划校验和变更收据，Agent + Git 负责迁移/引用修复/精确回退，并验收真实交付链。不要求等待其他专题完成，不恢复第三方框架入口。

## 五、事实边界

main 已包含 ADR-0005 的平台底座和原生入口。归档资产已从 main 删除，历史快照位于归档分支，不能被运行时、默认路由、Skill、Hook 或 Provider 引用。

完整逐项状态见[决策索引](README.md)，合并提交、最新 CI 和具体实现缺口见[实施状态](../implementation-status.md)。本次复核更新了全部 ADR 的当前事实，保留原有设计与历史验证记录；没有把缺失实现改写为验收完成，也没有将实验设计当作已交付功能。

## 2026-11-21 历史实施更新

PR #9 已合并到 main，随后归档清理、CNB consolidated Skills 恢复和 Playwright CLI 迁移代码也已进入当前工作树。归档清理后的 GitHub Actions run [44906899013](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44906899013) 的 Node 20/22 路由、契约、核心测试和入口检查通过。CNB CLI 当前宿主为 `BLOCKED`，Playwright 当前宿主浏览器为 `BLOCKED`；Claude Code、Codex、Cursor 的真实 Hook/MCP/路由交付验收仍记录为 `NOT_RUN`。

## 2026-11-22 dev-* 上游运行能力专项复核

本轮保持本 ADR 已批准的权威和存储边界，补齐可执行能力而不恢复旧流程入口。13 个 dev-* 逐项对照 173 份固定上游实现，形成 106 行能力矩阵；`adopted` 对应历史 `absorbed`，新增 `replaced / not-applicable / missing` 明确区分替代、不适用与实现缺口。来源、处置、代码与测试证据见[专项审计](../reviews/dev-upstream-capability-audit-2026-11-22.md)。

研究证据与视觉恢复、Feature/Blueprint/Task/Bug/Evidence/Review/Delivery 机器契约已补齐关键阻断与正负测试；研究数据位于当前 worktree 的 `.aib-runtime/discovery/`，视觉过程仍在 `.aib-runtime/brainstorm/`，正式合同与交付依据留在既有项目路径。只读 frontier 和校验器不接管正式任务状态。

核心/来源/安装包/路由与本地行为测试分别记录；来源 registry 的结构 PASS 不证明执行，所有真实三宿主验收维持 `NOT_RUN`。6 条 P2 能力缺口仍是缺实现，不归并为验收待办。当前不能宣称完整无人值守闭环或全部上游行为已等价吸收；精确验证结果见[实施状态](../implementation-status.md)及专项审计。
