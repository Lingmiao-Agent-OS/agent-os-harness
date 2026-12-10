# 0006：AIB 原生、原型驱动的研发工作流

| 属性 | 内容 |
|---|---|
| 日期 | 2026-11-21 |
| 状态 | **目标工作流已确定，原生 Skills、契约、来源提取记录和宿主日志恢复实现已进入本轮分支；本轮 CI 已通过，真实宿主恢复验收待完成，Feature/Bug/MVP/发布交付链验收仍待完成** |
| 最近复核 | 2026-11-22；当前事实与缺口见本文末尾 |
| 仓库 | `ripotala2024/lingmiao-marketplace` |
| 关联 | [0003](0003-adaptive-aib-rules-routing.md)、[0004](0004-flow-authority-and-reliability.md)、[0005](0005-skill-and-hook-simplification.md)、[0007](0007-event-driven-decision-layer.md)、[0008](0008-playwright-cli-browser-standard.md)、[0009](0009-runtime-storage-and-git-hygiene.md) |

## 一、最终工作流

AIB 使用两条研发主线和一条 Bug 专项旁路：

### 产品发现主线

~~~text
dev-discover → dev-prototype → dev-blueprint → dev-mvp
~~~

### 功能交付主线

~~~text
dev-refine → dev-spec → dev-tasks → dev-build → dev-verify → dev-review → dev-ship
~~~

### Bug 专项旁路

~~~text
dev-debug → dev-build → dev-verify → dev-review → dev-ship
~~~

已确认代码已经修复时，`dev-debug` 可以直接转入 `dev-verify`。简单修改可以直接进入 `dev-build` 或 `dev-verify`。产品发现、Feature 交付和 Bug 修复可以从已有材料进入合适入口，也可以在发现新事实后回到前一阶段。

旧的 BMAD → OpenSpec → Superpowers → gstack 接力链、旧的 11 Phase、旧的 workflow SPEC/BUILD/SHIP 不再是现行研发流程。

### 统一入口和渐进式交互

所有员工都可以从自然语言或 `/aib:go` 开始，不需要记住 Skill 名称。

- 目标清晰且风险低时直接进入合适入口
- 任务模糊时只提出一个关键澄清问题
- 用户不知道下一步时显示状态感知菜单
- 高风险、不可逆和用户取舍使用 `AskUserQuestion`

菜单展示“继续当前任务、修复问题、了解项目、修改功能、文档维护、测试发布、恢复会话”等用户目标。内部 `dev-*` 名称由路由注册表维护，不作为员工记忆要求。

Hook 只提供状态发现信号。`aib:go` 或目标 Skill 负责实际交互和路由，避免 Hook 直接启动完整流程或静默修改文件。


## 二、10 个主链 Skills 和 3 个跨生命周期专项入口

10 个 Skills 构成项目和 Feature 的主研发链：

| Skill | 职责 |
|---|---|
| `dev-discover` | 摄入模糊想法、会议纪要、调研资料、既有原型和既有项目 |
| `dev-prototype` | 生成或接入高保真原型，维护视觉和交互基线 |
| `dev-blueprint` | 生成产品简报、PRD、功能地图和总体架构 |
| `dev-mvp` | 从原型和文档完成后端选型、基础框架和首条真实联调 |
| `dev-refine` | 深化 Feature 的业务行为、状态、权限和异常 |
| `dev-spec` | 生成唯一权威 Feature Spec 和验收标准 |
| `dev-tasks` | 生成唯一权威轻量 Task DAG |
| `dev-build` | 根据任务风险选择直接开发、轻计划、严格计划、并行或 SDD |
| `dev-verify` | 执行测试、构建、浏览器 QA、视觉检查和证据归档 |
| `dev-ship` | 完成交付、发布、Smoke Test 和文档同步 |

`dev-debug`、`dev-doc` 和 `dev-review` 是跨生命周期的专项入口，不计入 10 个主链 Skills。`dev-debug` 处理已确认的缺陷、回归、CI 或构建失败、浏览器验收失败、线上异常和性能问题。`dev-doc` 处理项目上下文、文档维护和文档发布。`dev-review` 处理仓库级 Review 和 Review Record。

`aib:go` 只负责轻量路由，`/aib:doctor` 负责插件诊断和维护。三者都不属于 10 个主链 Skills。

## 三、Bug 专项路径

`dev-debug` 不拥有正式 Issue 状态，也不创建第二套缺陷管理系统。Plane / Agent-OS 负责 Bug 的正式状态、责任人、优先级和交付关系。AIB 负责诊断执行、checkpoint 和证据。

`dev-debug` 的最小输入包括 `bugRef`、用户症状、版本和环境、影响范围，以及已有日志、截图、失败命令、请求样例或浏览器证据。

它按风险选择三种模式：

- 快速模式，适合编译错误、明确断言失败和简单回归
- 标准模式，适合常规功能 Bug
- 严格模式，适合间歇性问题、线上故障、安全问题、数据问题和性能回归

标准诊断阶段包括：

1. 建立能够针对真实症状变红的反馈回路
2. 复现并最小化问题，说明每个保留条件的作用
3. 形成 3–5 个可证伪假设
4. 使用带标签的单变量探针和必要日志进行验证
5. 在正确的公共边界编写回归测试并实施最小修复
6. 重新运行原始场景，清理临时调试代码并归档证据

无法稳定复现时，记录观测窗口、环境矩阵和复现率，不把未证实的假设写成根因。线上故障可以先做最小缓解，再继续根因调查。简单 Bug 可以跳过部分阶段，但必须记录跳过理由。

Bug Record 至少包含：

`bugRef`、`category`、`severity`、`symptom`、`environment`、`reproductionEvidence`、`minimalRepro`、`hypotheses`、`probes`、`rootCause`、`fixCommit`、`regressionEvidence`、`remainingRisk`。

## 四、项目上下文和文档技能

`dev-doc` 统一提供三个模式：

- `context`：识别 greenfield、brownfield 或 hybrid，建立项目理解包
- `maintain`：维护 README、CHANGELOG、ADR、API、部署和运维文档
- `publish`：执行文档一致性检查、版本记录和发布前整理

`dev-doc context` 先判断两个维度：

- `implementationState`：greenfield、brownfield
- `knowledgeState`：known、partial、unknown

祖传项目通常属于 brownfield + unknown，需要先形成项目理解包。绿地项目只建立最小项目档案和已经确认的约束，不反向编造未决定的架构。

项目理解包至少包括：

- source commit 和项目画像
- 语言、框架、构建、测试和部署矩阵
- 模块边界、调用关系、数据流和集成边界
- 领域术语和项目 Glossary
- 已知问题、风险、文档覆盖情况和未决事项
- Codebase Memory 查询引用
- Graphify 图谱引用和最后验证时间

Codebase Memory 负责高频代码结构查询。大型、复杂或需要全图与可视化的棕地项目，才由 `dev-doc context` 通过 Doctor 按需调用 Graphify。Graphify 生成的图谱和报告作为可追溯分析产物，不成为第二套默认代码记忆，也不注册 AIB 核心 Hook。

文档影响不要求每次代码修改都改文档。只有用户可见行为、API、部署、运行方式、安全、关键架构或公共使用方式发生变化时，才创建对应文档任务。

每个 Feature 和 Task 保存 `docsImpact`，至少包括 `none`、`readme`、`changelog`、`adr`、`api`、`ops` 和 `security`，并记录理由、更新路径和验证结果。`dev-build` 识别影响，`dev-verify` 检查文档与代码、配置和测试一致，`dev-ship` 完成发布前同步。

README 负责公共使用、安装和 API 说明。CHANGELOG 负责用户可见行为、修复、破坏性变化和版本记录。ADR 与架构文档负责决策和边界。内部重构没有文档影响时，记录 `docsImpact: none`。


## 五、MVP 基座

`dev-mvp` 是项目级能力，位于 Blueprint 和 Feature Delivery 之间。

它读取：

- 已确认的原型版本
- 产品简报、PRD、会议纪要和功能清单
- 功能地图和业务流程
- 既有项目代码和技术栈
- 用户、权限、租户和数据约束
- 部署环境和非功能需求

它应完成：

- MVP 范围提取
- 后端架构方案选择
- 模块和领域边界
- 数据模型和迁移
- API 或类型化接口契约
- 认证、租户和权限扩展点
- 配置和环境变量模板
- 基础后端框架
- 种子数据
- 健康检查
- 第一条页面 → API → 业务逻辑 → 数据存储的真实闭环

MVP 基座默认优先沿用既有项目结构或采用模块化单体。服务拆分由明确的业务、性能、隔离和部署约束驱动。

## 六、原型契约

确认后的原型版本是表现和交互契约，至少关联：

- 原型版本
- 页面清单
- 视觉 Token
- 响应式状态
- 交互事件
- 页面状态
- 截图或可重现运行地址
- 用户批准记录
- 变更记录

原型在探索阶段可以反复修改。形成基线后，任何影响视觉或交互的修改都必须更新版本和变更记录。

业务规则、权限、异常、接口和系统非功能需求由 Feature Spec 和架构契约补足。

## 七、Feature Spec 和 Tasks

每个 Feature 只维护一份权威 Feature Spec 和一份权威 Tasks 清单。

Feature Spec 负责用户行为、业务规则、状态变化、权限、异常、API 和数据边界、验收标准。

Tasks 负责可独立交付的结果、任务依赖、风险、验收引用、执行模式和当前执行状态。

Implementation Plan、SDD 和 OpenSpec 变更只在复杂度、风险、多人协作或工具要求明确时使用。它们不能创建第二份 Feature Spec 或第二份 Tasks 权威。

## 八、Build、Verify、Review 和 Ship

交付链固定为：

~~~text
dev-build → dev-verify → dev-review → dev-ship
~~~

- dev-build 负责实现、格式化、类型检查、测试、构建和局部自检，不默认执行完整仓库级 Code Review。
- dev-verify 负责客观测试、浏览器、联调、CI 和验收证据，不重复完整仓库级 Review。
- dev-review 固定 base、head 或 commit，编排 OCR、人工或宿主 Review Provider，并输出 Review Record 与证据。OCR 由 Doctor 按需安装，优先 delegation mode。
- Review Record 至少包含 reviewId、范围、base/head/commit、Provider、ruleset 版本、文件覆盖、findings、严重度和分类、证据、处置、后续修复 commit、复审关系、耗时和成本。
- Review 结果为 PASS、WAIVED、FAIL、BLOCKED 或 NOT_RUN。交付只能消费 PASS 或带原因、审批人、时间和范围的显式 WAIVED。
- 首次 Review 使用 initial 关系。修复后使用 incremental 关系，引用前次 Review Record、baseReviewId 和 changedSince，只复审新增差异。
- 低风险任务可跳过 Review，标准任务执行一次，高风险、安全、跨模块和并行任务可增加局部 Review。Provider 不自动编辑代码，明确修复回到 dev-build。

验证证据的状态仍单独使用 PASS、FAIL、SKIPPED、NOT_RUN 和 BLOCKED，不把 Review 的 WAIVED 混入测试或 CI 证据。

## 九、通用产物技能

以下能力独立于 `dev-*`：

| Skill | 用途 |
|---|---|
| `artifact-draw` | 图片和创意素材 |
| `artifact-ppt` | PPTX、HTML Deck、PDF 和既有 PPTX 改造 |
| `artifact-diag` | 架构图、流程图、时序图、状态机和 ER 图 |

`dev-prototype`、`dev-blueprint`、`dev-mvp` 和 `dev-verify` 可以按需调用它们。

## 十、上游能力吸收和来源追溯

每个 AIB 原生 Skill 在实现前必须读取所认可上游的实际 Skill 文件、脚本、配置、文档和版本记录。不能只接收一句目标描述，再由实现代理自行编造流程。

每个 Skill 必须保存来源清单，至少记录上游仓库、具体路径、版本或 commit、许可证、读取日期、提取能力、AIB 适配方式、明确退役内容和未采用原因。

| AIB 能力 | 必须重点读取的参考来源 |
|---|---|
| `dev-discover`、`dev-blueprint` | BMAD 产品发现、调研、PRD、架构和 UX 能力，`mattpocock/skills` 的 `research`、`domain-modeling` |
| `dev-prototype` | 现有 `prototype`、TAS/UUPM 原型设计能力和可复现原型方法 |
| `dev-mvp` | BMAD 技术研究和架构能力、既有项目结构、后端框架和真实联调要求 |
| `dev-refine`、`dev-spec` | BMAD 需求启发与规格能力、Superpowers brainstorming、`grill-with-docs`、`domain-modeling` |
| `dev-tasks`、`dev-build` | OpenSpec 边界表达、Superpowers plans/TDD/并行代理、`to-tickets`、`implement-spec` |
| `dev-debug` | Superpowers systematic-debugging、`mattpocock/skills` 的 `diagnosing-bugs` 和 `tdd`、gstack QA 证据能力 |
| `dev-verify`、`dev-ship` | gstack QA/review/ship、`code-review`、`pr`、`retro` 和现有 Playwright 验收能力 |
| `dev-review` | gstack review、Superpowers review、mattpocock code-review，以及 OCR、人工和宿主 Review Provider |
| `dev-doc` | BMAD `bmad-project-context`、brownfield 文档能力、README/CHANGELOG/ADR 维护规则和 Graphify 项目图谱能力 |
| `artifact-*` | 当前 `draw`、`aib-ppt`、`aib-diagram-design` 以及实际使用的绘图、PPT 和图表工具链 |

实现说明必须区分：

- `absorbed`，直接吸收的上游方法、检查点、启发式、边界和工具用法
- `adapted`，为 AIB 原生路由、Hook、状态、宿主和用户工作方式而调整的部分
- `retired`，与 AIB 目标冲突、重复、依赖过重或不再需要的部分

上游同步器只更新来源和差异资料，不自动覆盖 AIB 原生 Skill。上游版本变化时，维护任务必须重新读取变更内容，更新来源清单和能力对照表，再决定是否调整 AIB Skill。

### Skill 创作执行协议

每个原生 Skill 的实现由独立子代理完成。主代理不把多个上游 Skill 的全文、旧实现和全部研发上下文打包给同一个实现代理。

主代理先为单个 Skill 准备 Source Pack，内容包括目标职责、输入输出契约、上游仓库和具体路径、固定版本或 commit、AIB 约束、需要保留的能力、预期文件和验收命令。

创作子代理必须自行读取 Source Pack 指定的上游文件，完成能力提取表，再编写目标 Skill。交付物包括：

- Skill 实现
- `absorbed`、`adapted`、`retired` 能力对照
- 上游来源和许可证记录
- 与目标契约的差异说明
- 格式、路由、引用和行为验证结果

多个 Skill 可以并行创作，但共享契约、路由注册表、Hook 注册和全局索引由整合阶段统一修改。创作子代理不拥有正式任务状态，不递归派遣其他子代理，也不修改用户级规则或第三方组件配置。

主代理在来源完整、能力对照完整、契约通过和验证证据齐全后，才把 Skill 合并到原生研发体系。高风险或跨宿主 Skill 由独立审查子代理复核。
## 十一、外部工具和上下文边界

- CNB 是代码仓库和构建平台
- Octop Memory 是长期跨项目记忆服务
- Playwright 是浏览器运行时
- Codebase Memory 是默认代码结构查询 Provider
- Graphify 由 `dev-doc context` 按需调用，用于复杂棕地项目的图谱和可视化
- OCR 由 `dev-review` 按需编排，Doctor 按需安装，优先 delegation mode，人工和宿主 Review 作为回退
- Context Mode 是常驻的首选上下文 MCP Provider，由插件 manifest 注册活动运行包，不进入 AIB 六个核心 Hook。Doctor 负责诊断、升级、修复和恢复，不增加 Docker 依赖
- RTK 是 Shell 输出压缩的可选替代，不与其他输出重写器自动叠加
- Caveman 是可选的 Provider 层替代，不进入默认插件
- image-mcp 是 `artifact-draw` 的常驻图像 MCP Provider，由插件 manifest 注册，Doctor 负责 endpoint、凭证、升级和修复
- TokenEconomizer 只作为仓库事实、工具提案、失败循环和成本账本的参考机制，不作为 AIB 核心 Hook
- TAS、UUPM、Jeecg、Lark、Graphify 和禅道组件由 `/aib:doctor` 按需安装
- BMAD、Superpowers、OpenSpec、gstack 不再作为默认流程入口

同一会话或同一工具输出链最多启用一个主上下文压缩 Provider。Context Mode 是默认常驻 Provider，RTK 和 Caveman 作为互斥替代项由 Doctor 管理。image-mcp 属于 artifact-draw 图像 Provider，不参与上下文输出互斥组。Provider 的原始输出、恢复句柄和 Hook 归属必须可追溯。

## 十二、状态与接力

AIB 只保存：

- 当前 Feature、Bug、项目上下文和契约版本
- 当前执行模式
- 已完成 Task 或 Bug Record 引用
- Git commit
- 测试和浏览器证据
- 已知阻塞
- 下一步恢复提示

Plane / Agent-OS 管正式任务和 Bug 状态，Octop Memory 管长期经验。AIB 不创建能够覆盖正式任务状态的第二套任务系统。

### 长任务接力、会话耗尽恢复和自动发现

`/aib:handoff` 是唯一用户交接入口和统一内部管理器，不拆分成多个交接 Skill。它支持默认模式和 `--recover` 模式。

- 默认模式生成当前会话的交接草稿
- `--recover` 模式从候选旧会话日志、AIB checkpoint 和 Git 状态恢复交接

Hook 只负责发现，不负责写入或直接读取完整会话：

- `PreCompact` 发现未完成任务即将进入上下文压缩时，注入交接建议
- `SessionStart` 发现未完成 checkpoint 或候选旧会话时，注入恢复建议
- Hook 不调用 `AskUserQuestion`，不启动模型摘要，不修改交接文件

Skill 或 `aib:go` 收到建议后，通过 `AskUserQuestion` 询问用户是否生成交接、识别旧会话、只查看摘要或忽略本次建议。用户选择后才执行写入或旧会话解析。

交接文档记录项目、worktree、分支、commit、Feature / Bug / Task 引用、当前阶段、已完成结果、未完成项、修改文件、测试和浏览器证据、未决事项、风险和精确下一步。已有 Feature Spec、Bug Record、Task、原型和 evidence 只记录路径和版本，不复制全文。

如果旧会话已经把上下文打满，恢复流程会读取宿主 JSONL 或等价日志，生成带会话来源、时间范围以及 `confirmed`、`inferred`、`unknown` 标记的恢复交接，再继续进入 `dev-build`、`dev-debug` 或 `dev-verify`。

恢复模式不能把整段会话历史重新注入上下文，也不能只依据推断自动执行不可逆操作。没有足够证据时，应停在恢复报告并要求用户指定会话或下一步。

AIB checkpoint 保存机器可恢复状态，交接文档提供接手者可读叙事，Plane / Agent-OS 保存正式任务状态，Octop Memory 保存长期经验。这些记录各自承担不同职责，不创建第二套任务系统。

旧版 `/aib:handoff` 曾生成 `.superpowers/handoff/` 文档；当前新交接位于 `.aib-runtime/handoff/`，checkpoint 由执行流程维护。ADR-0009 统一 worktree 根解析，并提供保留来源的旧状态/交接复制迁移。`happy-control` 的 resume 是宿主会话 fork，不替代任务交接。


## 十三、实施状态

本文件确定新工作流目标。原生流程已经合并 main，旧 Skills、旧 workflow、旧路由和旧状态文件已从 main 删除，完整快照保存在归档分支，不属于当前入口。

实现顺序如下：

1. 联合冻结 Skill 注册、契约、Bug Record、Project Context Pack、docsImpact、Evidence 和上游来源清单
2. 建立 AIB 底座、Doctor、统一 Hook 和可选 Provider 管理
3. 建立 10 个主链 `dev-*`、`dev-debug`、`dev-doc`、`dev-review` 和 3 个 `artifact-*` 入口
4. 将已认可上游的能力按来源清单提取并融合到原生 Skills
5. 清理旧 workflow、旧路由、旧 Flow Guard 前置和旧同步入口
6. 退出 99 个外部流程、设计、领域和协同技能的默认分发
7. 保留 CNB、Octop Memory、Playwright 和 Codebase Memory
8. 完成 Claude Code、Codex、Cursor 的安装、升级、恢复和真实交付验收

本文不要求额外的 A/B 统计实验，也不要求长期并行维护新旧两套研发流程。

### 2026-11-21 实施记录

发现、原型、蓝图、MVP、Refine、Spec、Tasks、Build、Verify、Review、Ship、Debug、Doc 以及 3 个 artifact 原生入口已合并 main。每个入口均有独立来源记录，保留 `absorbed`、`adapted`、`retired` 对照和验证结果。Feature、Bug、MVP、文档和上游能力边界按本 ADR 保持，Plane / Agent-OS 仍是正式任务权威。真实宿主安装、升级、会话恢复和发布验收尚未运行。


### 常驻 Provider 修正（2026-11-21）

Context Mode 和 image-mcp 的常驻定义与 ADR-0005 一致，均指默认 MCP 注册和宿主发现，不增加 AIB 六事件 Hook。Context Mode 活动包保留上游许可证和来源记录，内部维护 hooks/scripts 仍由 Provider 自有运行时使用。


### 2026-11-22 全量复核

| 领域 | 当前已实现 | 仍需完成 |
|---|---|---|
| 原生入口与工作流 | 10 个主链和 Debug/Doc/Review 3 个专项均有活动 Skill、路由、契约与来源记录；Build → Verify → Review → Ship 已接入 | 静态路由和 Skill 文件检查不证明真实任务质量，仍需代表性 Feature、Bug、MVP、文档与发布链验收 |
| 交互与头脑风暴 | `dev-discover` 的 brainstorm 模式已恢复 `AskUserQuestion`、推荐项、Other 和按问题启用的视觉伴侣，路由及本地脚本有测试 | Claude Code、Codex、Cursor 真实弹窗、浏览器打开、事件回收和原型交棒均未验收 |
| Review 与交付依据 | Review Record schema/CLI 校验、初次与增量复审、PASS/显式 WAIVED、历史 finding 与完整 range 检查均有行为测试；ADR-0009 明确正式结论和增量链需持久保存 | OCR/人工/宿主 Provider 的真实项目 Review 与发布消费仍需实际验收 |
| 项目理解与文档 | dev-doc 的 context/maintain/publish 和 docsImpact 边界已写入活动 Skill 与契约 | Graphify 等可选 Provider 的 Doctor 生命周期尚缺实现，不能把名单登记当作可用；复杂棕地项目理解和图谱接入未验收 |
| 状态与恢复 | 当前 worktree `.aib-runtime`、机械 checkpoint/Git 交接、停止快照、旧资料引用、宿主日志候选筛选/流式解析、来源时间范围和 `confirmed/inferred/unknown` 分层已实现；handoff 会原子写回 checkpoint 下一步指针，正式状态仍由 Plane / Agent-OS 拥有 | 本轮 CI、真实 Claude Code/Codex/Cursor 日志格式、宿主选择交互和跨平台恢复验收仍待完成 |

第十二节的恢复目标已在代码层实现，当前 `/aib:handoff --recover` 能生成候选、选择、解析和带证据分层的恢复报告，但不能据此宣布真实宿主日志恢复验收完成。上游来源记录和隔离 fixture 证明代码边界，不能替代关键交互、异常分支和完整交付行为的宿主验收。

具体代码与测试见 `plugins/lingmiao-ai-bridge/{skills,config,schemas,scripts}` 及 `tests/aib-core/{core,review-record,installed-package,project-storage,runtime-hygiene}.test.mjs`。统一版本、合并与 CI 证据见[实施状态](../implementation-status.md)；Provider 实现缺口见 [ADR-0005](0005-skill-and-hook-simplification.md#2026-11-22-全量复核)。

## 2026-11-22 dev-* 上游运行能力专项复核

本轮保持本 ADR 已批准的权威和存储边界，补齐可执行能力而不恢复旧流程入口。13 个 dev-* 逐项对照 173 份固定上游实现，形成 106 行能力矩阵；`adopted` 对应历史 `absorbed`，新增 `replaced / not-applicable / missing` 明确区分替代、不适用与实现缺口。来源、处置、代码与测试证据见[专项审计](../reviews/dev-upstream-capability-audit-2026-11-22.md)。

研究证据与视觉恢复、Feature/Blueprint/Task/Bug/Evidence/Review/Delivery 机器契约已补齐关键阻断与正负测试；研究数据位于当前 worktree 的 `.aib-runtime/discovery/`，视觉过程仍在 `.aib-runtime/brainstorm/`，正式合同与交付依据留在既有项目路径。只读 frontier 和校验器不接管正式任务状态。

核心/来源/安装包/路由与本地行为测试分别记录；来源 registry 的结构 PASS 不证明执行，所有真实三宿主验收维持 `NOT_RUN`。6 条 P2 能力缺口仍是缺实现，不归并为验收待办。当前不能宣称完整无人值守闭环或全部上游行为已等价吸收；精确验证结果见[实施状态](../implementation-status.md)及专项审计。


## Implementation update — 2026-11-25

The prototype-driven boundary is extended with a machine-checkable
`ui-fidelity/v1` contract. An approved prototype version now binds:

- explicit target profiles for `pc`, `mobile-web`,
  `wechat-mini-program`, and `dingtalk-mini-program);
- `PAGE/STATE/EVENT` to frontend implementation references;
- deterministic fixtures, content profiles, replay flows, viewport evidence and
  visual comparison records;
- a global overlay inventory for modal, dialog, drawer, popover, toast, confirm,
  alert, and global-error behavior;
- a forbidden browser-native `alert/confirm/prompt` policy.

Web and mini-program clients keep the same semantic page/state/event contract
while using platform adapters for navigation, safe areas, storage, focus,
sharing, upload and overlay rendering. A Web Playwright result does not prove
WeChat or DingTalk host behavior. The marketplace validator and replay-plan
adapter therefore report `hostVerification: NOT_RUN` until the target project
runs the relevant browser, mini-program build/runtime and human approval gates.


## 2026-11-25 Blueprint set contract implementation

The next implementation pass formalizes `blueprint-set/v1`. The four Markdown documents remain the product and architecture authority; a small manifest records their identity, source revision, prototype handoff, all PC/mobile Web/WeChat/DingTalk target profiles and Overlay IDs, and the safe next route. The read-only set gate now protects declaration ownership, single-occurrence references, journey coverage, feature status/acceptance wording and stable IDs across an update baseline. This does not turn mechanical checks into semantic product approval or host acceptance.

## 2026-11-25 需求澄清与 Feature Spec 专项增强（用户已批准）

本轮保持 ADR-0005/0006/0011 的原生流程、原型驱动、Agent 主导及唯一权威。Feature Map 是全局规划与单 Feature 研发的桥梁；Refine、Spec、Tasks 针对同一个稳定 Feature，不按页面、按钮或 API 机械切分。Refine 负责业务决策，Spec 负责整合为可实施、可验收的唯一契约。简单明确的功能可连续完成两者并整体确认，不重复访谈或重复审批；复杂功能按风险先确认业务边界，再确认规格。不得越过必要批准进入 Tasks。

- Discover/Refine/Spec 共用 [需求澄清协议](../../plugins/lingmiao-ai-bridge/protocols/requirement-clarification.md)：事实先查，已确认决定按引用继承，依赖优先的单问题交互，开放问题不预设选项，有真实取舍时使用宿主原生或已核实等价 AskUserQuestion，2–4 选项、推荐理由及 Other，按需复用已有 Visual Companion。协议只是 Agent 指令，不增加引擎、Skill、Hook、状态账本或服务。
- Refine 自动组合 quick/socratic/scenario/adversarial/research，重点业务流程、状态、权限、数据、并发、异常、跨系统和恢复；保留现有风险驱动独立审查与 boundary-set 门禁。Spec 自动选择 synthesis/clarification/reconciliation，消除契约歧义而非重新发现需求；实质业务冲突回 Refine，交互回 Prototype，全局决策回 Blueprint/Doc。
- 同一未决问题沿用来源身份、记录依据/授权/依赖/影响/阻塞；由原权威文档记录决定，其他产物引用；复用 handoff 和当前 Feature 目录。已批准事项仅在新证据或用户修正后重开；未批准、暂缓、拒绝不得变成 ready。只读 validate 不改正式文件。
- Spec 完整消费适用的 Discovery、Prototype/UI Fidelity、Blueprint manifest、MVP、Refine 及 Docs Impact。主动双向检查所有 load-bearing 来源，显式定义数据/API 边界及有依据的非功能目标，继承四终端范围、PAGE/STATE/EVENT/OVERLAY 与原型批准版本；不重复设计 UI 或架构，不编造阈值，不把 Web 验收冒充小程序验收。
- 保留 dev-spec/v1 前置字段及 dev-refine/v1 兼容，在同一 Markdown 中附加轻量关联元数据（仅 ID、引用、来源摘要哈希和退役记录，不重复正文）。原有 ID 原样继承，新 ID 不复用，退役条目退出活动数组但保留历史。对新增/更新规格执行增强机械校验；旧规范仍可读取，缺失增强信息不能宣称增强 PASS。以 Git/内容哈希识别版本变化并沿 AC→Tasks→Evidence→Review 分析受影响范围，不修改正式任务状态或历史证据。
- 复用现有只读验证器与下游任务/交付门禁；分开报告结构、显式关联、语义评审、批准和真实宿主结果。Agent 判断语义和风险，不建设万能自然语言解析器。真实 Claude Code/Codex/Cursor 交互、恢复与完整研发链须单列验收；静态/fixture 不能替代。

实施记录：以 main `29203cda8bf2da685abd96bfbcb6d7b9cf8c97bc` 为候选分支基线。本节是已批准的目标与边界；实际代码、CI、未完成项以候选 PR 和实施状态为准，宿主验收 NOT_RUN。


## 2026-11-25 dev-tasks 专项优化（用户已批准）

沿用本 ADR、ADR-0005/0009/0011 及需求澄清与 Feature Spec 专项增强，不改变既有权威。用户确认三项取舍：规划详细程度自适应；审批按风险及已有授权自适应；并行安全采用 Agent 分析 + 轻量确定性校验。Tasks 是实施规划契约，不是执行或调度系统。

- D1：完整消费已批准的 Feature Spec 及 AIB_FEATURE_LINKS、来源版本、需求到 AC 的关联、四终端适用范围、原型/Overlay、架构、数据/API/非功能与 Docs Impact；双向检查任务依据及 AC×终端验收覆盖，不重写需求，不机械按终端拆分。
- D2：按复杂度轻量/标准/深度规划，保持一个可独立验收的 Task 为 DAG 节点，Step/Action 留给 Build。吸收 Superpowers 文件职责/接口/计划自审、Matt Pocock 垂直切片/真实依赖/粒度讨论、BMAD Code Map/风险适配/已批准意图保护、OpenSpec 前置条件与规划/实施分离。必要 prefactor、expand–migrate–contract 保留，不固化完整实现代码或固定 token 门槛。
- D3：区分依赖就绪与安全并行候选。Agent 调查真实代码、接口生产/消费、读写/禁止修改范围及共享资源；机械检查显式冲突，未知范围不自动并行。执行前复核 Git/工作区/环境，协调者统一集成与写 DAG；worktree 不等于外部资源隔离。依赖最长链与阻塞分析可计算，不伪称工期关键路径。
- D4：保留 Tasks native/parallel/delegated/human-gated 与 Build direct/light-plan/strict-plan/parallel/SDD 两层语义；风险独立于委派策略。高风险需明确安全理由、验证与 review；必要人工批准绑定任务、范围、当前规格与候选版本，不能以 mode 改写绕过。无授权不得实施。
- D5：create/update/validate（validate 只读）；直接规划、协作规划、冲突/增量调和。复用 requirement-clarification.md 的证据优先、决策前沿、AskUserQuestion/等价能力、Other、按需 Visual Companion、来源限定问题与恢复。只澄清实施组织，真实业务/交互/架构冲突交原权威。简单且已有实施授权不重复审批；复杂、重大取舍及必要授权须确认。
- D6：稳定 taskRef 与 tasksRef；更新比较前后批准 Spec、来源关系及任务图，沿 AC/接口/依赖识别直接与间接影响，保留无关成果，退役/拆并记录继承关系且 ID 永不复用。历史 PASS 不能靠重绑摘要继承，必须复核当前证据；已取消任务退出活动 DAG，不借 SKIPPED 绕过交付。
- D7：保留 dev-tasks/v1 和旧版读取，在同一 tasks.md 中最小扩展结构化规划元数据；新增/升级增强 DAG 不静默降级。复用现有只读 validator/Feature/Evidence/Delivery 校验，核查显式 AC×profile、路径/接口/资源、稳定 ID、版本、门禁和证据引用、frontmatter 一致性；Agent 判断语义、风险及实际执行安全，不建设万能解析器或调度引擎。
- D8：复用 checkpoint、handoff、Git、evidence。绑定项目/仓库、Feature/Task ID、Spec/DAG 版本及 Git 基线；恢复时对照当前契约、工作区、已提交/未集成成果、正式任务及证据后重算前沿；不以旧 checkpoint 自动完成或重复派发。
- D9：DAG 规划权威与 Plane 正式任务状态分离；Agent-OS 协调分发、节点选择、并发、重试与监督，Harness 执行，CloudCLI 提供工作台。仅约定最小可跨设备交接引用，不实现远程调度、分布式锁、抢占、节点管理或 Plane 通用写适配。未配置 tracker 的项目允许本地闭环，集成 NOT_RUN，不冒充同步。
- D10：遵守 Feature 纵向归档、既有合法路径优先，每 Feature 一份 feature-spec.md、一份 tasks.md；正式契约与可跨机器证据按 ADR-0011 持久化，本机运行材料留 .aib-runtime；无新增 Skill、Hook、服务、数据库、状态系统、第三方运行依赖或重复制品。

实施边界：以本补充决策为目标，复用现有技能、schema、validator、证据及交接机制。静态/行为测试、CI、真实宿主、真实 Plane/Agent-OS 联调分别报告。批准设计不等于已实施或真实宿主 PASS。


### 用户确认补充：简明 Plan 正文与依赖图

计划充分表达决策，不提前重复编写实现。tasks.md 的每个 Task 用稳定 ID、实施目标、明确实施要点、适用约束、验证与交接说明组成简洁 Markdown brief，Code Map、接口签名和数据形状按必要性补充。默认不写伪代码；只有无法用规则、状态表、接口契约清楚表达的关键算法或协议才允许最小示意，完整实现和测试代码由 Build 编写。存在任务依赖时，在同一 tasks.md 近首部呈现由 canonical JSON dependsOn 派生的 Mermaid DAG；箭头由前置指向后续任务，孤立节点也纳入完整视图。用既有只读校验器的轻量 --diagram 输出辅助生成和更新；不另建图文件、图形服务或第二任务权威，不用连线暗示尚未核实的并行安全。无依赖可省略图。已有合法路径及 legacy v1 继续兼容。


补充实施收口：复用已有 scope 字段保存简明但具有约束力的实施要点，Markdown 正文作可读说明，notes 或纯展示正文不得独自承载会改变执行结果的决定；scope/接口/验收等变更按现有任务摘要与证据机制失效，不引入第二份 Plan。现有 --diagram 增加只读展示一致性诊断，受管理 Mermaid 块不一致时报告 MISSING/STALE、由 Agent 在规划更新时再生成；不以图形展示诊断替代执行门禁，不新增 schema 字段或绘图运行时。


## 2026-11-25 dev-build implementation contract supplement

本补充建立在 ADR-0005、ADR-0006、ADR-0009、ADR-0011 及 PR #60 Task planning 契约之上，用户已批准后实施。它不改变 Feature Spec、Task DAG、Plane/Agent-OS、Verify、Review、Ship 的既有权威。

1. Build 只消费 canonical Feature Spec、Task DAG、scope、简明实施要点、AC/profile、接口、资源和 verification，不重复规划，不预写完整伪代码，不创建第二份计划或任务账本。
2. Implementation Packet 是由 Agent 即时派生的非权威执行输入；它可以进入 checkpoint、worker report 或 review package，但不新增 schema、服务、调度器或独立状态系统。
3. Direct/Light/Strict 中当前 Agent 兼任 coordinator；Parallel/SDD 只有一个 coordinator。worker 只修改 owned paths 和报告，不能修改 Feature、DAG、共享 checkpoint 或共享资源。
4. Risk 由边界、失败代价、可逆性、不确定性和依赖决定；时间和 token 只作模式 tie-breaker，不作为固定门槛。Parallel/SDD 是执行覆盖层，不能降低风险门槛。
5. 没有真实 worktree/branch 或外部资源隔离时，Parallel 自动退回串行。validator 只产生候选，Agent 负责语义冲突复核。
6. TDD 必须在预先约定的公共 seam 上，以独立期望值验证一个垂直切片，避免内部 mock、实现细节断言和 tautology；配置、生成物和 prototype 例外必须预先声明替代检查。
7. Worker evidence 只证明 worker commit；coordinator 整合后必须针对当前 integration candidate SHA 重新采集证据，之后才能更新 canonical Task 节点或交给 Verify/Delivery。
8. Spec、祖先 Task Plan、权限、架构、AC、prototype 或 Task 依赖变化时，停止当前工作，保留无关成果，并返回对应上游 Skill；实现障碍进入 Debug，环境缺失保持 BLOCKED/NOT_RUN。
9. 每个 SDD Task 要有 fresh implementer、独立 reviewer、可追溯 review package、bounded fix loop 和 verdict；最终仓库级 Review 仍由 dev-review 负责。
10. Build handoff 必须包含 baseline、Spec/DAG digest、base/head、role、packet、review、conflict scan、current evidence 和跨设备可访问的 artifact pointer。旧 checkpoint 不能自动完成或重新派发任务。
11. Build 负责实现和局部检查；Verify 负责真实平台、浏览器、视觉、联调和最终证据；Review 负责仓库级 Review；Ship 负责交付和发布；Agent-OS 未来负责分发、并发、重试与监督。本补充不新增任何运行时依赖。

本补充的静态契约和回归测试可以证明机器边界，但真实 Claude Code、Codex、Cursor、worker isolation、跨设备恢复和 Plane/Agent-OS 联调仍须单列验收。


## 2026-11-26 dev-verify adaptive evidence supplement

This supplement applies the existing ADR-0005, ADR-0006, ADR-0009 and ADR-0011
boundaries to the merged main candidate df614b7d32fe4442b2e0f3f85b4e03c688551fa1.
It does not change authority: each Feature still has one approved Spec and one
Task DAG, evidence remains an observation index, Plane owns formal state, and
Review/Ship retain their existing gates.

1. Verify derives a temporary acceptance/profile/surface matrix from canonical
   Feature, Bug, MVP, Task and UI contracts. The matrix records omitted surfaces
   and reasons but is not a second schema or plan.
2. Verify freezes base, candidate, contract digests, changed-since scope,
   profile, target, environment, fixture and command-policy/worktree binding.
   Drift invalidates affected evidence; a resumed Agent reuses PASS only when
   the tuple is identical.
3. Profiles are adaptive: diff-aware selects the changed boundary; quick,
   targeted, full and regression determine depth. Quick cannot omit required
   acceptance, security, or platform boundaries, and regression needs the same
   surface baseline or remains BLOCKED.
4. CI observation is a bounded Agent protocol. It re-reads head/base and policy,
   checks the complete candidate inventory, preserves PENDING/FAIL/NO_CHECKS/ERROR,
   and may require two identical successful observations. No watcher, scheduler,
   telemetry collector, or status ledger is introduced.
5. Browser and host setup starts after the report and matrix exist. Retries keep
   the original attempt, repaired result, adjacent happy path, and fresh
   artifacts; missing access is BLOCKED or NOT_RUN.
6. Implementation defects return to dev-build, unknown failures to dev-debug,
   contract or architecture changes to the owning Spec/Task stage, docsImpact
   changes to dev-doc, and an unchanged complete candidate to dev-review.
7. Verify does not mutate formal Task, Bug, Spec, review, or release state. The
   same candidate and evidence index cross the handoff boundary.

Matt Pocock, BMAD and OpenSpec implementation guidance remains owned by Build and
Spec. This supplement consumes their approved outputs and does not import their
runtime or create a second execution engine. Static tests verify the route and
workflow contracts; real browser, host, CI, cross-device, and Agent-OS acceptance
remain NOT_RUN.

## 2026-11-26 dev-review adaptive contract (approved)

1. Review 消费 PR #62 Verify 的完整 candidate/base/merge-base、规范/DAG、
   profile、矩阵、基线和 evidence，固定不可变 Tuple；不重新规划或执行
   全量 QA。新 delivery 使用增强 envelope/Review；历史记录仍可读取。
2. 保留原增量链、Finding 身份与解决证据；完整交付 base 不随修复改变。
   规则/合同/风险/基线范围变化需要重新审查并核实历史 Finding。
3. Agent 按风险选择 lightweight/targeted/strict/adversarial 和专项
   Reviewer；独立上下文与不同模型区别记录，核查完整文件/轴覆盖、
   门禁弱化、claim 裁定，修复返回 Build → Verify → Review。
4. OCR delegation 保留，新增可选 Native Review，宿主与 CNB 可组合，
   但只有 AIB 主 Agent 生成权威 Review Record；远程执行结果不可直接
   变更 Feature、Task、Bug、Ship 状态。
5. 统一私有 CNB Review Runner Pipeline 仅提供远程执行、制品和恢复引用；
   使用可信 runner revision、固定 Git SHA、最小权限、受控模型出口、
   有限预算和重试。CNB/Provider 完成不等于 Review PASS。
   复用现有存储/handoff，遵守 ADR-0009、0011，不新增状态系统。
