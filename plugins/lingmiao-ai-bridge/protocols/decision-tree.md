# AIB 当前研发协议

> 本文件描述 AIB 的目标工作流与当前运行边界。旧的 11 Phase、BMAD → OpenSpec → Superpowers → gstack 接力链和旧 workflow SPEC/BUILD/SHIP 已退出 main 活动入口，仅供历史核对。实现缺口与验收状态见 [实施状态](../../../docs/implementation-status.md)。

## 一、用户入口

### 研发入口

~~~text
/aib:go <目标>
~~~

`aib:go` 只负责识别意图、范围和风险，并选择一个 `dev-*` 或 artifact 入口。员工可以直接使用自然语言，不需要记住 Skill 名称。目标清晰且低风险时直接路由，目标模糊时只问一个关键问题，用户不知道下一步时显示状态感知菜单。它不制定第二套任务状态，也不负责执行完整流程。

无参数 `/aib:go` 或低置信度请求优先显示用户目标菜单：

- 继续当前任务
- 新增或修改功能
- 修复报错或 Bug
- 了解项目或整理文档
- 测试、验收或发布
- 恢复上一次会话

`AskUserQuestion` 只用于选择、确认、菜单和必填变量。普通低风险任务不重复追问，高风险和不可逆动作必须确认。


### 长任务交接入口

~~~text
/aib:handoff [下一步目的]
~~~

`/aib:handoff` 是唯一用户交接入口。默认交接、`--recover`、`--recover --list` 沿用同一入口；`--host`、`--session` 与 `--log` 选择范围明确的来源。ADR-0021：仅确认当前项目/worktree 与会话、完整读取且来源稳定的日志可报告恢复 PASS；混合日志明确 session，目录名只作线索，坏行不回显原文。报告写入 `.aib-runtime/handoff/`，记录 Git binding、来源摘要及 confirmed/inferred/unknown。已有 checkpoint 和历史指针保持原样，仅空 checkpoint 可原子初始化 review-required 指针；相同来源与 scope 复用经校验的报告。恢复不是任务成功或执行授权：`aib:go` 仅选入口，owning Skill 复检当前 Git、正式契约和证据；恢复 BLOCKED 不是任务失败。用户摘要、正式任务状态和宿主原始日志保持原位且只读。

### 诊断和维护入口

~~~text
/aib:doctor
~~~

Doctor 默认诊断并自动维护项目 `.gitignore` 中的 AIB 本机数据托管区，报告实际变更；`--read-only` 保持完全只读，组件 `--check` 和迁移预览不触发默认维护。其他修复、升级、重置、恢复和组件操作展示作用域与脱敏计划，按已有授权或对应确认参数执行。交互层使用结构化菜单提供维护选项。组件名称出现在台账不代表其所有操作已经实现，具体支持范围见实施状态与 Doctor 实际返回。

### 手动仓库维护入口

`/aib:repo-sync` 从当前 Git 工作区发现 GitHub 和 CNB 远端，预览主干差异、清点开放 PR。GitHub PR 合并和跨端同步单独确认；CNB PR 只读核验，由用户手动合并。`--check` 不执行合并、主干更新或推送。此技能仅手动调用，不进入默认研发路由，也不由 Hook 触发。

## 二、产品发现主线

~~~text
dev-discover → dev-prototype → dev-blueprint → dev-mvp
~~~

| 入口 | 主要产出 |
|---|---|
| `dev-discover` | 结构化产品输入、调研结论和未决问题 |
| `dev-prototype` | 高保真原型、页面状态、交互事件和视觉基线 |
| `dev-blueprint` | 产品简报、PRD、功能地图和总体架构 |

已有原型、文档或既有项目可以直接进入对应入口。


### 2.1 自适应需求发现与头脑风暴交互边界

`dev-discover` 是统一需求发现入口。保留 `discovery` 和 `brainstorm` 路由模式，在同一技能内按不确定性、影响、可逆性、决策成本及证据缺口自适应组合 `quick`、`socratic`、`brainstorm`、`research` 策略。复杂或含混的想法无需用户说出模式名称即可进入深度探索；低风险且意图明确的事项直接处理。研究策略复用已有六种 research modes，不增加新的运行状态。

- 事实先从项目、配置、测试、Git 历史和已提供材料读取。能查到的内容不提问；已批准决定不无故重开。先判断是否真正存在改变产出方向的未决问题。
- 苏格拉底式探索检验目标、假设、价值、替代方案、场景、边界和成功标准；每轮仅推进一个关键问题。意图/动机未明时开放式提问，真正存在选项时使用当前宿主的 `AskUserQuestion` 或已核实等价工具，提供 2–4 个代表性选项，推荐项 label 以“(推荐)”结尾，保留 `Other` 自由输入。唯一合理方向不凑选项。
- 头脑风暴先发散再收敛，比较真实候选方向并给出取舍。用户已明确授权的低风险可逆决定不重复确认，但不得将 Agent 建议冒充用户批准。
- 页面、布局、流程、图示和视觉风格等问题在任一交互策略下均可按需启用 `skills/dev-discover/visual-companion`，首次启动前单独征得同意。视觉选择记录为证据，批准后交给 `dev-prototype` 生成正式原型。
- 用户拒绝视觉伴侣不重复推销；必要的原生交互工具缺失时记录该能力 `BLOCKED`，不把普通文本菜单当作等价实现。允许继续独立工作与真实开放式对话，不能在缺少必要批准时标记 ready。
- 记录已确认决定、授权取舍、假设、未决问题和阻塞性；无关键阻塞并完成必要确认后收敛。暂缓/放弃（`deferred` / `rejected`）是有效结果，不触发开发；不强迫进入下游。
- 头脑风暴按正式发现目录写入 `brainstorm-design.md`，其余策略复用发现记录与未决问题，不创建第二套任务状态、第三方流程或临时原型权威。按批准方向和适用条件交接 `dev-prototype`、`dev-blueprint`、`dev-doc` 或 `dev-refine`。

## 三、项目上下文和文档入口

`dev-doc` 是跨生命周期的文档与项目理解 Skill，提供四种模式：

| 模式 | 用途 |
|---|---|
| `context` | 识别 greenfield、brownfield 或 hybrid，生成项目理解包 |
| `maintain` | 维护 README、CHANGELOG、ADR、API 和运维文档 |
| `publish` | 检查文档一致性和发布前文档完整性 |
| `migrate` | Doctor 发现正式文档候选后，先语义分类和预览，整体确认后迁移并复检；不创建第二套权威 |

祖传项目通常先进入 `dev-doc context`，再进入 `dev-discover` 或 `dev-mvp`。Codebase Memory 负责日常代码查询，复杂棕地项目才由 Doctor 按需调用 Graphify 生成图谱。

Feature 和 Task 保存 `docsImpact`，由 `dev-build` 识别，`dev-verify` 检查，`dev-ship` 完成同步。Hook 只提示文档影响，不自动修改 README、CHANGELOG 或 ADR。

ADR-0016：需要项目背景的入口按需检查 Context Pack v2；缺失时建立、来源失效时局部刷新，普通小任务不强制全仓扫描。Build 提出多类别影响，Verify/Review 绑定候选证据，Ship 冻结后只读核对 docAudit；文档修改形成新候选，不沿用旧 PASS。Graphify 仅显式授权本地按需分析，失败退回源码。

## 四、功能交付主线

~~~text
dev-refine → dev-spec → dev-tasks → dev-build → dev-verify → dev-review → dev-ship
~~~

| 入口 | 主要产出 |
|---|---|
| `dev-refine` | Feature 边界、状态、权限和异常 |
| `dev-spec` | 唯一权威 Feature Spec |
| `dev-tasks` | 唯一权威 Task DAG |
| `dev-build` | 代码、测试和 Git commit |
| `dev-verify` | 测试、浏览器、联调和 CI 证据 |
| `dev-review` | 仓库级代码 Review 和 Review Record |
| `dev-ship` | 发布、Smoke Test 和交付记录 |

项目初次搭建时，在 `dev-blueprint` 后进入 `dev-mvp`，完成后端基础框架和第一条真实闭环。

## 五、代码 Review

~~~text
dev-build → dev-verify → dev-review → dev-ship
~~~

`dev-build` 负责实现、测试、构建和局部自检，不执行完整仓库级 Code Review。`dev-verify` 负责客观测试、浏览器、联调和 CI 证据，也不重复完整仓库级 Review。`dev-review` 以固定 base、head 或 commit 为范围，调用 OCR、人工或宿主 Review Provider，生成可追溯 Review Record。OCR 由 Doctor 按需安装，优先 delegation mode。

低风险任务可以跳过仓库级 Review。标准任务完成后执行一次，高风险、安全、跨模块和并行任务可以增加局部 Review。Review Record 结果为 PASS、WAIVED、FAIL、BLOCKED 或 NOT_RUN。修复 Review 问题后只对新增差异增量复审，并引用前一次 Review Record。

## 六、Bug 专项入口

CloudCLI 已绑定的禅道派发按 [工单协议](../skills/dev-debug/references/zentao.md) 处理。该工单的指派、备注和流转由禅道管理，研发验证规则不变。普通未绑定事项仍沿用原有约定。

~~~text
dev-debug → dev-build → dev-verify → dev-review → dev-ship
~~~

`dev-debug` 处理已确认的缺陷、回归、CI 或构建失败、浏览器验收失败、线上异常和性能问题。它产生 Bug Record、执行 checkpoint 和诊断证据，未绑定禅道的正式 Bug 状态仍由 Plane / Agent-OS 管理。

简单错误可以直接修复并记录跳过诊断阶段的理由。间歇性、线上、安全和数据问题需要保留观测证据，必要时先做最小缓解。

## 七、通用产物入口

| Skill | 主要用途 |
|---|---|
| `artifact-draw` | 图片和创意素材 |
| `artifact-ppt` | PPTX、HTML Deck 和 PDF |
| `artifact-diag` | 架构图、流程图、时序图、状态机和 ER 图 |

产物技能可以由研发流程调用，也可以独立使用。

## 八、契约和状态

一个 Feature 只维护一份权威 Feature Spec 和一份权威 Tasks。

AIB 管理：

- 原型和契约版本
- 本地执行 checkpoint
- Git commit
- 测试和浏览器证据
- 恢复提示

Plane / Agent-OS 管正式任务。Octop Memory 管长期经验。用户批准记录、原型基线和正式项目决策不由 Hook 自动覆盖。


### 机器契约与宿主执行证据

- `dev-refine` / `dev-spec` 用 `contracts/feature/validate-feature.mjs` 只读验证单一 Feature 契约；是否批准、需求语义及原型/架构冲突仍由 Agent/负责人判断。
- `dev-tasks` / `dev-build` 用 `contracts/task/validate-task-dag.mjs` 对齐同一 Feature 和全部 AC，并生成只读 ready frontier。阻塞、失败或未完成的依赖不能成为已完成任务的前置；不另存任务状态。
- `dev-debug` 用 `contracts/bug/validate-bug-record.mjs` 区分诊断完成与修复已验证，证据分别绑定诊断提交及修复提交，后续仍经过 Verify → Review。
- `dev-verify` 用 `contracts/evidence/validate-evidence.mjs` 检查候选 SHA、观测时间、命令结果、交互观察及完整 CI checks。缺证据不能写 PASS，Review 的 WAIVED 不是测试成功。
- `dev-review` 固定 Provider 请求与返回范围；`dev-ship` 用 `contracts/delivery/validate-delivery.mjs` 加载保留的 Feature/Task 或 Bug 契约、Review 及复审链、Evidence 与附件，再校验同一候选、AC 覆盖、批准及目标 Smoke。
- 上游能力 registry 的校验范围是 `structural-traceability`：固定上游 revision/blob、运行文件、测试引用、明确的处置与缺口。它不运行测试，也不证明真实宿主执行；有文件、有路由、有标题都不能单独构成能力验收 PASS。

所有运行脚本随安装包分发，根目录由现有共享解析器确定。Claude Code、Codex、Cursor 的实际交互、Provider 调用、正式任务对接和完整 Feature/Bug/MVP 交付另存验收记录；当前未测项保持 `NOT_RUN`。

## 九、执行模式

`dev-build` 按任务特征选择：

- 直接执行
- 轻计划
- 严格计划
- 并行代理
- SDD

选择依据包括范围、风险、依赖数量、跨仓库影响、不可逆操作、浏览器验收要求和协作需要。流程选择不依赖 BMAD、Superpowers、OpenSpec 或 gstack 名称。

## 十、验证证据

根据任务性质执行：

- formatter
- lint
- typecheck
- unit test
- API integration
- build
- Playwright CLI
- Playwright Test
- 原型视觉对照
- 前后端联调
- 发布 Smoke Test

每项测试、浏览器和 CI 证据记录 PASS、FAIL、SKIPPED、NOT_RUN 或 BLOCKED。Review Record 单独记录 PASS、WAIVED、FAIL、BLOCKED 或 NOT_RUN。调用过某个 Skill 不代表任务已经验证。

## 十一、外部能力

- CNB：代码仓库和构建平台
- Octop Memory：长期记忆
- Playwright：浏览器运行时
- Codebase Memory：代码结构查询
- Graphify：由 `dev-doc context` 按需调用的复杂棕地图谱 Provider
- OCR：由 `dev-review` 按需编排的仓库级 Review Provider
- Context Mode 是常驻的首选上下文 MCP Provider，插件安装后由宿主直接发现并按 MCP 生命周期启动。它不进入 AIB 六个核心 Hook。
- RTK 和 Caveman 是上下文输出链的替代 Provider，由 Doctor 显式管理，并与 Context Mode 互斥。
- image-mcp 是 `artifact-draw` 的常驻图像 MCP Provider，插件安装后由宿主直接发现。Doctor 负责其凭证、诊断、升级和修复。
- TAS、UUPM、Jeecg、Lark、Graphify、Context7、DeepWiki 和禅道组件：由 Doctor 按需安装
- TokenEconomizer：只吸收仓库事实、工具提案、失败循环和成本账本机制，不作为 AIB 核心 Hook
- BMAD、Superpowers、OpenSpec、gstack：研究和能力来源，不作为当前流程入口

上述 Provider 条目包含目标分工。当前默认 MCP 声明为 Context Mode、Codebase Memory、image-mcp 三项；Context Mode/OCR/浏览器的部分执行适配已实现，RTK/Caveman 切换及多项可选组件生命周期仍未实现。缺失适配不得用“已启用”或“只待验收”代替，见 [实施状态](../../../docs/implementation-status.md)。

## 十二、遗留入口

以下入口已退出 main 的默认路由，旧安装或用户配置中若仍出现，应定向诊断和迁移：

- 旧 `workflow` 编排器
- 旧 11 Phase 表
- 旧三体系接力规则
- 旧 `aib:*` 原生流程候选名称
- BMAD、Superpowers、OpenSpec、gstack 的默认流程入口
- 以旧上游产物作为默认前置的 Flow Guard 规则

它们不应在新文档、Skill routing header、路由配置或新实现中继续作为当前权威。

### Shared requirement clarification

Discover, Refine and Spec follow [requirement-clarification.md](requirement-clarification.md). Refine owns one Feature's business decision frontier; Spec inherits those decisions, uses synthesis/clarification/reconciliation and never repeats discovery. Route substantive conflict to its owner. Low-risk clear Features may finish Refine and Spec sequentially in one run and obtain one final contract approval; high-risk changes require boundary decisions first. Preserve one canonical spec/DAG, existing source IDs and decision pointers. Enhanced Spec association and source-set validation precede Tasks; missing required approval or stale source blocks handoff. The validator is not a semantic decision engine.


### Tasks 专项补充（ADR-0006，2026-11-25）

dev-tasks 支持 create/update/validate，复用 requirement-clarification.md，仅澄清实施组织。增强 task-planning/v1 在同一 dev-tasks/v1 JSON 中记录适用 AC/profile、作用域、显式接口/资源、风险门禁与退役 ID；旧 DAG 结构兼容，已增强不可在更新时静默降级。现有 validator 输出只读依赖前沿和并行候选，不代替实际 Agent 冲突复核或授权；已完成节点需要实际任务/规格摘要绑定的保留证据，批准候选不等于可执行授权。Build/Verify/Review/Ship 继续按既有权威消费；无新增路由、状态机或调度器。
