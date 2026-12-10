# 0003：AIB 底层规则、风险门禁与智能路由优化

| 项目 | 内容 |
|---|---|
| 创建日期 | 2026-11-21（Asia/Shanghai） |
| 最近复核 | 2026-11-22（Asia/Shanghai） |
| 所属仓库 | lingmiao-marketplace |
| 状态 | **风险分层与轻量路由已进入 main；旧规则/guard 已由 ADR-0005 的原生规则、路由和 Doctor 取代；实际宿主与效率/误拦回归仍待验证** |
| 适用范围 | 用户级 P0、项目级 P1/P2、原生 Skill / Doctor 检查、aib:go 路由入口 |
| 目标 | 在保持安全、数据完整性和路由纯度的前提下，减少不必要的强制流程和重复提示 |

## 2026-11-22 复核结论

- **已实现：**用户 P0 位于 `rules/aib-user-p0.md`，项目默认规则位于 `rules/project-p1-p2.template.md`；原生路由注册表为 `config/aib-routes.json`，当前只有 `/aib:go`、`/aib:doctor`、`/aib:handoff` 三个命令入口。路径均相对 `plugins/lingmiao-ai-bridge/`。
- **已替代：**PR #3 的 `aib-base-rules` 和独立 `aib-guard-*` 是历史实现，已从活动目录删除。风险原则继续有效，实际实现按 ADR-0005/0006；`/aib:state` 与旧 workflow 不再是当前入口。
- **代码与契约证据：**`scripts/validate-aib-core.mjs`、`tests/aib-core/core.test.mjs`、`tests/aib-core/host-adapters.test.mjs` 和 `tests/aib-core/doctor.test.mjs` 覆盖入口边界、原生响应、规则同步及阻断。详细结果见 [实施状态](../implementation-status.md)。
- **未验收：**Claude Code、Codex、Cursor 的小修/标准/高风险任务交互、原生选择弹窗、误拦与重路由频率，以及时间/成本效果仍需真实宿主测量。文本契约或模拟 Hook 通过不等于产品交互已经完成验收。

## 1. 背景

模型能力、工具调用和项目自动化程度已经提升。现有底层规则把安全约束、默认行为、工具偏好和流程编排混在同一等级，导致小任务被复杂流程阻断，多个技能重复询问，路由状态和执行状态出现职责重叠。

## 2. 决策

### 2.1 底层规则分级

规则使用三层。当前实现拆为用户级 P0 和项目级 P1/P2，旧 `aib-base-rules` Skill 不再分发：

- P0 不变量：安全、数据完整性、事实真实性、用户已有改动保护、路由技能边界。
- P1 默认行为：语言、表达、任务规模、验证深度和工具自动化。
- P2 工具建议：codebase-memory、LSP、context7、RTK、jq、重试和镜像等效率策略。

P1 和 P2 不得阻断低风险任务。项目本地规则和用户明确要求优先于默认行为。

### 2.2 工作流按风险选择

- 小任务直接执行。
- 标准任务进行聚焦研究、实施和验证。
- 大型或模糊任务进入完整规划流程。
- 只有不可逆动作、产品取舍和大范围变更需要用户确认。
- 验证深度与风险匹配，提示词、文档和配置变更使用语法、引用和代表性行为检查。

### 2.3 门禁分为 PASS、WARN、BLOCKED

| 门禁 | BLOCKED 条件 | WARN 或 PASS 条件 |
|---|---|---|
| worktree | 并行、长期、跨模块任务无法隔离，或用户拒绝高风险隔离 | 单文件、文档、配置小改动且没有冲突迹象 |
| browser | 真实页面验收是交付条件但无法获取浏览器证据 | 静态分析、单元测试或接口测试足够 |
| 结构化交互 | 当前原生 Skill 明确要求选择/确认却无法调用 AskUserQuestion | 无此交互契约的开放式需求探索和结果汇报 |
| shell | 必要的 aib Bash 脚本无可用执行路径 | 有可靠 Node、PowerShell、API 回退，或脚本可跳过 |
| Git remote | 使用错误的发布工具会造成错误仓库操作 | 非发布任务 |

### 2.4 `aib:go` 作为统一前门

员工不需要记住 Skill 名称。`/aib:go` 和自然语言请求都是统一入口，Skill 名称只作为内部路由结果。

路由行为按置信度、风险和当前状态分层：

- 目标清晰且风险低，直接路由并执行
- 存在两个合理起点，只问一个聚焦问题
- 用户没有目标，显示状态感知的下一步菜单
- 涉及产品取舍、不可逆操作、权限、生产、外部发送或文档发布时，使用 `AskUserQuestion` 确认
- 用户明确说“不知道下一步”时，优先展示向导，不要求用户输入 Skill 名称

`aib:go` 仍然只负责识别 `intent`、`scope`、`risk`、`confidence`，选择目标入口并结束当前路由轮次。它不执行完整研发流程，不调用自身，不生成实施计划，不读取项目代码，不写文件。

`go --status` 仅读取注册表白名单中的 `.aib-runtime/checkpoint.json`、`project-context.json` 和 `handoff/index.json`。交接和恢复使用 `/aib:handoff`，维护使用 `/aib:doctor`；`/aib:state` 已退役。正式任务状态归 Plane / Agent-OS，AIB checkpoint 只是本地执行信号。

### 2.5 状态感知的用户菜单

无参数 `/aib:go` 或低置信度请求显示面向用户目标的菜单，而不是显示内部 Skill 名称。菜单根据 checkpoint、未完成 Task、Bug、项目上下文、交接候选和文档影响动态排序，常用入口包括：

- 继续当前任务
- 新增或修改功能
- 修复报错或 Bug
- 了解项目或整理文档
- 测试、验收或发布
- 恢复上一次会话

菜单可以保留自由输入项。系统只展示当前最相关的选项，不要求员工记忆完整技能目录。

### 2.6 Skill 注册表

`aib-routes.json` 继续作为运行时路由注册表，但每个目标 Skill 还必须记录：

- `name` 和面向用户的自然语言意图
- 别名和常见表达
- 前置条件和输入产物
- 风险级别和确认策略
- 输出产物
- 可进入的下一步入口

路由摘要、注册表和 `decision-tree.md` 必须通过生成或校验机制保持一致。上游 Skill 名称只出现在来源和迁移记录中，不作为员工的默认入口。

### 2.7 Hook 发现和交互边界

Hook 只发现状态并注入结构化建议，不直接执行完整路由：

- `SessionStart` 发现未完成 checkpoint、候选旧会话或缺失项目上下文时，提示下一步
- `PreCompact` 发现长任务即将压缩时，提示生成交接
- `Stop` 或 `SessionEnd` 发现任务仍有未完成状态时，提示继续、交接或验证

Hook 不调用 `AskUserQuestion`，不启动模型摘要，不覆盖用户规则、正式任务或手写业务文档。当前 dispatcher 可以按 ADR-0004/0005 记录最小机械快照，并受控同步可确认归 AIB 所有的 P0 区块；过程文件遵循 ADR-0009。维护和自动更新的例外边界由 ADR-0005 规定，不构成任意改写文件的权限。Skill 或 `aib:go` 收到恢复信号后，再在需要选择时询问用户是否继续、生成交接、恢复会话或查看摘要。

### 2.8 AskUserQuestion 的使用边界

`AskUserQuestion` 用于选择、确认、菜单和必填变量。开放式需求探索保留自然语言。普通低风险任务不应因为路由而反复追问，复杂任务也只在真正的决策点提问。


## 3. PR #3 首批实施范围（历史记录）

- 重写 aib-base-rules/SKILL.md，并同步中文参考文件。
- 调整 aib-guard-worktree、aib-guard-browser、aib-guard-bmad-ask、aib-guard-shell。
- 精简 go/SKILL.md，并移除状态写入矛盾。
- 更新 CHANGELOG.md。
- 增加本决策文档。

## 4. 验收

- 当前 P0 与项目 P1/P2 规则职责明确，默认分发不重新引入旧 `aib-base-rules` 或 `aib-guard-*`。
- 小任务不会因为 worktree、Tier 或 BMAD 交互规则自动停顿。
- 高风险任务仍然能够被阻断。
- go 的 disallowedTools 与正文保持一致，不再要求写入会话状态文件。
- 触发真实浏览器验收时仍然必须产生浏览器证据。
- 原生 Skill 要求的结构化选择使用 AskUserQuestion；开放式输入和选择中的自由补充按对应 Skill 契约保留。
- 所有修改后的 Markdown 文件可解析，关键名称和技能引用存在。

## 5. 回退

若上线后发现高风险任务未被有效阻断，可收紧对应原生流程或 Doctor 检查的 WARN 条件，并保留本决策文档中的分级结构。回退不恢复旧 guard Skill、全局统一硬阻断或上游流程接力。

## 6. 观测指标

- 低风险任务被门禁阻断比例
- 用户重新指定路由的比例
- 从请求到实际执行的平均轮次
- 高风险操作的确认覆盖率
- 浏览器验收缺证率

## 7. 首批实施追踪（2026-11-21 历史记录）

- [Marketplace PR #3](https://github.com/ripotala2024/lingmiao-marketplace/pull/3) 已合并：P0/P1/P2 分层、PASS/WARN/BLOCKED 风险门禁和轻量路由；PR 的验证主要为 Markdown/frontmatter 检查，不等于完整运行时行为验收。
- 此前 OpenSpec 提案（历史路径 `openspec/changes/aib-flow-authority/proposal.md`）的全局 PRD/Plan deny 与本 ADR 冲突。**该冲突已由正式 [ADR-0004](0004-flow-authority-and-reliability.md) 决策解决：旧提案仅作 Git 历史参考，不执行全局强制 11 Phase；PR #7 已合并对应可靠性修复。**旧提案已不在当前 main，不作为现行实施入口。
- 原文件误占用 0002 编号，已更名为 0003；历史 PR 仍可通过 Git 提交查阅旧路径。
- **未完成**：小修/标准/高风险三类任务的真实 Claude Code/Codex 交互测试、用户重路由/误拦频率、成本和浏览器验收证据需实测；文档和 Hook 的 CI 通过不能替代这些产品效果测量。
