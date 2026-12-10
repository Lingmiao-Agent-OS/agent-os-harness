---
name: dev-discover
description: 从模糊想法、会议纪要、调研资料和既有项目主动发现真实需求，按风险与不确定性自适应进行苏格拉底式澄清、头脑风暴和证据研究，形成可追溯的发现记录与交接建议。
---

<!-- aib-routing-start -->
> **[aib]** 产品发现主线的输入整理入口。
> 当前主线为 `dev-discover → dev-prototype → dev-blueprint → dev-mvp`。
> 完整作业规范：`${CLAUDE_PLUGIN_ROOT}/protocols/decision-tree.md`
<!-- aib-routing-end -->

# dev-discover

`dev-discover` 把尚未形成规格的材料变成一份可复核的发现记录。它处理自然语言想法、会议纪要、调研报告、链接、既有原型和既有代码库。每一条事实都能回到输入中的位置，每一条推断都明确标记，每个仍会改变方向的问题都进入未决清单。

它负责帮助用户发现真正的问题、检验想法是否值得做、比较方向并澄清关键需求，而非默认认可用户提出的实现方案。它不生成高保真原型、PRD、总体架构、Feature Spec、Task DAG 或代码。下游入口由记录中的 `next` 建议给出，是否继续由用户或路由器决定；放弃、暂缓或继续研究也是合法结果，不强行推进实现。

## Interaction and reference loading

Follow [requirement-clarification.md](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Use natural conversation for open questions; for a real decision, mandatory input or approval, ask one question at a time via the actual host AskUserQuestion or verified equivalent (2–4 meaningful options, recommendation/reason, Other); disclose missing host capability. Routine authorized work needs no repeated approval. Never fake approval or reopen settled decisions without new evidence. Visual Companion is optional when visual explanation improves a decision, with separate consent before launch; it is neither execution evidence nor approval. Retain decision pointers in the existing checkpoint/handoff or canonical artifact, not another ledger.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, the current authoritative contracts, approval or evidence.

## 契约

契约版本为 `dev-discover/v1`。正式任务状态仍由 Plane / Agent-OS 管理，本技能不创建第二套任务状态。

### 输入

调用可以提供一种或多种输入：

- `natural-language`：用户的想法、目标、症状、约束和已有决定
- `meeting-notes`：会议纪要、逐字稿、聊天或邮件线程
- `research`：研究报告、论文、官方文档、公开链接或用户指定的研究结果
- `existing-project`：本地或远程代码库、现有文档和配置
- `existing-prototype`：已存在的原型、页面清单、截图或运行地址
- 已有 `discovery-record`：用于增量更新，必须指出新增或改变的材料

调用方可以指定输出目录、项目引用、研究主题或希望回答的决策。先遵循 `../../protocols/runtime-storage.md` 的正式文档路径及已有约定；已确认单一 Feature 时默认 `docs/features/<feature-slug>/`，全局或尚未明确 Feature 的发现默认 `docs/product/<slug>/`。稳定 slug 使用小写连字符；已有发现记录原位更新，不因新默认路径复制。

### 研究与摄入模式

当输入包含研究目标、外部报告、公开链接或既有代码库时，先明确本次运行模式。模式只改变证据处理方式，不创建第二套 Feature、Bug 或 Task 状态。

| 模式 | 用途 | 必须产物 |
| --- | --- | --- |
| `draft` | 把一个待回答的决策转成研究问题、来源优先级、时间范围和停止条件 | `.aib-runtime/discovery/<slug>/<run-id>/plan.md` |
| `process` | 处理用户提供的报告、论文、会议材料或搜索结果 | 原始材料清单、逐条 digest、claims ledger |
| `run` | 使用当前宿主可用的搜索或代码工具获取新证据 | 运行计划、来源快照、digest、claims ledger、状态记录 |
| `codebase` | 研究当前或指定代码库的实现事实 | source commit、读取路径、命令证据和实现/知识状态 |
| `refresh` | 对已有研究运行补充过期、冲突或缺失证据 | 原运行引用、增量来源、差异 claims |
| `deepen` | 在原决策不变的前提下扩大来源或研究范围 | 原运行引用、扩展范围、覆盖变化 |

`draft`、`process`、`run`、`codebase`、`refresh` 和 `deepen` 都可以在同一个 `dev-discover` 入口执行。没有明确模式时，已有报告使用 `process`，指定代码库事实使用 `codebase`，明确要求查找新证据使用 `run`，其余研究请求先使用 `draft`。

研究运行目录统一位于当前 worktree 的 `.aib-runtime/discovery/<slug>/<run-id>/`。目录可包含：

```text
plan.md
sources/                 # 原始输入或下载后的不可变副本
digests/                 # 按来源拆分的相关摘要
claims.jsonl             # 一行一个带 sourceRefs 的 claim
events.jsonl             # 模式、来源批次、阻塞和恢复事件
status.json              # mode、status、startedAt、updatedAt、nextAction
```

这些文件是本机过程数据，遵守 `../../protocols/runtime-storage.md`，不提交 Git。批准的发现结论、开放问题和 handoff 才写入上述正式文档目录。

研究防火墙必须保持有效。项目上下文、记忆、Feature、代码和用户概述只能用来确定研究问题，不能单独证明外部事实。每个外部 claim 必须绑定一个来源条目、来源位置、发布或提交版本、读取时间和可信度。没有可追溯来源的内容只能标记为 `inferred` 或 `unknown`，不能写成 `observed`。

`run` 模式不能假设宿主提供后台代理或网页搜索。缺少所需工具时写入 `status: BLOCKED`、缺失能力、影响范围和可重试命令，可安全回退到 `draft`。长报告和异常报告先落盘再提取，不能把整份原文塞入主上下文。重复执行从 `status.json` 和已有来源 ID 恢复，不能覆盖原始材料。

### 确定性研究运行器

研究和语义判断由宿主 Agent 完成，过程数据必须通过安装包 `skills/dev-discover/scripts/discovery-run.mjs` 写入。初始化、source/claim/verify/status/continue/check/resume 前读 [研究运行器](references/research-runner.md)，使用实际安装路径和当前 worktree，不能手写状态冒充可恢复。来源与 digest 按 ID 不可覆盖、固定 SHA-256，codebase 绑定实际 Git commit；claims 初始 unverified，外部 verified 需第二发布者并检查实际独立性，import 只支持归因 reported，记忆不证明外部事实。生命周期 NOT_RUN/RUNNING/BLOCKED/FAILED/COMPLETE，非 draft COMPLETE 需来源和 claims，不等于验收 PASS。增量 refresh/deepen 保留旧结论；检查过期和冲突。使用 --expected-revision 防止覆盖，events.jsonl 只追加，status.json/claims.jsonl 可重建；哈希/归属/锁/路径异常 BLOCKED。运行器 PASS 仅 stored-evidence-contract，hostVerification NOT_RUN。脱敏凭据，按最小预算研究，可并行或串行；覆盖充分、无新增有效证据或预算耗尽即停止。
### 输出

每次完整运行都写入输出目录中的两个文件：

- 单 Feature 默认 `discovery.md`，全局发现默认 `discovery-record.md`：结构化产品输入。必须包含以下 frontmatter 字段：
  `discoveryRef`、`title`、`contractVersion`、`createdAt`、`inputKinds`、`sourceRefs`、`next`。识别既有项目时还必须包含 `sourceCommit`、`implementationState` 和 `knowledgeState`。
- `open-questions.md`：未决问题清单。每项包含 `id`、问题、为什么会影响方向、当前证据、需要的决策人或来源、建议下一步和状态，并区分是否阻塞建议的下一入口。状态只能是 `open`、`blocked`、`resolved` 或 `deferred`。

发现记录（`discovery.md` 或既有 `discovery-record.md`）的正文顺序固定为：

1. `## Goal and Problem`：当前要解决的问题、目标和成功信号，区分用户原话与整理后的表述。
2. `## Actors and Context`：用户、受益者、购买者、操作者和受影响系统。名称含义冲突时先进入未决问题。
3. `## Evidence`：按来源列出事实、证据位置、发布日期或版本、读取日期和可信度。每条事实都有 `sourceRef`。
4. `## Current State`：既有项目的已观察行为、模块边界、构建和测试事实。没有代码库时写 `not applicable`。
5. `## Candidate Directions`：可行方向（必要时包括维持现状、缩小范围或不做）、取舍、反例和需要验证的假设。这里不做实现方案或架构承诺。
6. `## Constraints and Non-goals`：明确约束、排除项和已知依赖。
7. `## Decisions and Assumptions`：已确认决定和仍未确认的假设，分别标记 `confirmed` 或 `assumption`。标明用户确认、用户明确授权的 Agent 取舍或尚待确认；Agent 的建议不能冒充用户批准。
8. `## Handoff`：给出 `next`、进入该入口所需的材料和未决问题引用；标明 `ready`、`blocked`、`deferred` 或 `rejected` 的判断与依据。后两种不触发开发；没有合适下一入口时 `next` 为空数组，不编造路由。

`sourceRefs` 是稳定的来源编号数组，例如 `src-01`。`Evidence`、`Current State`、`Decisions and Assumptions` 和 `open-questions.md` 中的断言必须引用这些编号。相同来源的多个位置可以使用 `src-01#p12`、`src-01#L40-L55`、`src-01#t03:15` 或 `src-01#section-name`。

### 来源记录格式

保留原始材料、稳定 id/原路径或 URL、类型、发布者或说话人、版本/commit/SHA、读取日期及具体位置、许可证（未知明确标记）。新材料本机 sources/ 保存无凭据副本；正式交接保留必要脱敏摘要和稳定链接，不只引用其他机器无法访问的 .aib-runtime。读 [来源摄入](references/source-intake.md) 获取具体字段与各类型规则。
## 工作流程

### 1. 建立范围

读取调用文本和所有已点名材料，识别主题、用户目标、输入类型、项目范围和期望决策。优先读文件和仓库本身，不能把用户对项目的概述当作代码事实。

不能猜测项目路径、外部链接内容、人员身份或决策结果。读取事实后，先简明回放目标、已有约束与发现的实质冲突，再决定是否值得提问。

## 自适应交互策略

保留 `discovery`（默认）和 `brainstorm` 两个路由模式。以下四种策略是同一 Skill 内可组合的作业方式，不是新的路由、任务状态或必经阶段。每轮重新评估不确定性、影响范围、可逆性、错误决定的代价、证据缺口和用户希望参与的程度。不要让用户先选择流程模式，也不要求用户说出“头脑风暴”或“苏格拉底式询问”才进行深度探索。

| 策略 | 何时使用 | 处理方式 |
| --- | --- | --- |
| `quick` 快速发现 | 意图、目标和关键边界清楚，风险低、可逆，或只是整理资料 | 直接整理证据和结论；能独立决定的细节写明理由，不反复确认 |
| `socratic` 苏格拉底式探索 | 目标含混、需求可能只是手段、价值或关键假设未验证、存在矛盾或高代价决策 | 自动进入逐轮追问和压力测试；先检验最可能改变方向的前提 |
| `brainstorm` 头脑风暴 | 用户要求共同构思，或确实存在多个值得探索的方向 | 先发散再收敛，可在探索中挑战假设、补证据，必要时启用视觉伴侣 |
| `research` 深度研究 | 关键结论依赖外部事实、代码事实、市场/技术/领域证据 | 选择已有 research mode，按证据防火墙和预算调查后回到发现讨论 |

研究是为决策服务的手段，不是每个问题都必须调研；四种策略可在同一次发现中切换。低风险已确认事项不重开，高风险或不可逆事项不得用默认猜测替代确认。用户明确授权 Agent 决定的可逆取舍可直接给出具体建议及理由，仍标记授权范围；授权不能代替关键事实、权限或必要的批准。

### 苏格拉底式探索（socratic）

像善于独立思考的产品经理一样帮助用户理解问题，不做机械问卷，也不以附和、为了追问而追问或制造争论为目标。优先检查下列维度中真正影响本次决定的部分：

- **目标挑战**：区分用户提出的功能/手段与真正的业务痛点，谁受益、为什么现在做、不做会怎样。
- **假设挑战**：指出尚未验证的关键前提，用已读取事实、反证或可检验问题检验它；区分事实和推断。
- **价值挑战**：比较收益、投入、机会成本和失败代价，判断需求是否值得做、是否应先缩小范围。
- **替代方案**：考虑既有系统、流程调整、最小实验、维持现状或不做；不为凑选项编造无效方案。
- **场景推演**：用具体角色、触发条件、动作和结果推演真实场景；例如区分 buyer、payer、operator，检查角色和权限冲突。
- **边界与异常**：探查影响方向的边界条件、反例、失败场景和与现状冲突；不提前穷举 Feature Spec 的细枝末节。
- **成功标准**：区分可观察的业务结果与功能交付；澄清关键成功/失败信号，无法确认的数值不编造。

每轮只推进一个会改变产出方向的关键问题。先自查材料、代码和已有决定；根据上轮回答或具体发现构造问题，说明答案为什么重要。按依赖和信息增益排序：先处理会推翻目标或淘汰最多方向的前提，再处理可延后的细节。既可反向压力测试，也可为有价值的想法给出最强合理解释和改进建议；不将未经证实的反驳当成事实。

意图和动机尚不清楚时，使用自然语言的开放式提问，让用户用自己的话描述，不预设选项、答案或推荐。已经有明确可选取舍时才使用原生结构化交互。能通过提出有理由的可纠正建议推进的，不把每个 Agent 自己能做的决定变成问题。

### 头脑风暴（brainstorm）

保留 Superpowers 的渐进式协作与 BMAD 的创意发散/收敛。用户可能希望 Agent 主持、共同创造或自主产出；按用户已有表达选择，不为选择主持方式增加必答步骤。

1. 先读取项目上下文、已有原型、Feature、ADR、交接和用户点名材料；确定目标及限制。
2. 先发散真正不同的方向，例如从不同角色、业务流程、反向约束或类比寻找机会；不要过早锁定用户第一种想法，也不强求数量或空转轮次。开放创意问题不使用选择菜单。
3. 收敛时淘汰违背目标、证据或约束的方向；明确可行方案的差异、收益、代价和待验证假设，通常呈现 2–3 个有意义的候选方向。只有一个合理方向时解释为何其他方向不合适。
4. 必要时切换到 `socratic` 或 `research` 检验关键风险，再回到候选方向比较。用户确认或授权取舍后，保存 `brainstorm-design.md`（使用前述发现目录与项目已有路径），记录目标、非目标、候选方向、取舍、已选方向、推荐理由、决策来源、假设、未决项、批准状态和下一入口。中断前可增量保留最小记录，明确 pending，不把未批准稿或完整聊天历史当正式结论。

### 共用交互：开放讨论、结构化选择与 Visual Companion

读取并遵守 [需求澄清共用协议](../../protocols/requirement-clarification.md)。它是三个 Skill 的共同交互权威。Discover 保留目标、价值、假设、候选方向和证据的专业探索，不调用 Refine/Spec 来替代发现。

- 开放讨论后有真实取舍才用 AskUserQuestion 或已验证等价工具，2–4 个选项、推荐理由、Other；不为凑数生成伪选项，不能宣称原生选择成功。
- 视觉问题按协议复用 `skills/dev-discover/visual-companion`，首次启用前单独征得同意；依实际事件与原 session 恢复，不把新建 session 当作恢复。正式视觉方向交 dev-prototype；不将临时 HTML 当作原型契约。
- 按现有发现记录与 brainstorm-design.md 保存批准方向，未决问题按来源限定的 ID 传递，不重复确认。

### 收敛、停止与恢复

不设置固定提问轮数；每次回答后重新判断剩余不确定性是否会改变目标、价值、范围或下一入口。

- 已知道足够的目标、相关角色、关键场景、约束、成功信号和所选方向，且没有阻塞下一入口的未决问题：停止询问，简洁回放理解、重要取舍及推荐理由；复杂/实质性新决定请求用户确认，明确且已授权的低风险事项无需重复审批。
- 只有非阻塞问题：标为 `open` 或 `deferred`，写明影响、责任方和何时解决，不为下游细节阻塞本阶段。
- 尚有会推翻方向、必要批准缺失、证据不足或不可接受风险：指出原因，保留 `blocked` 及最小可行下一步；不能用假设或“用户没反对”冒充批准。
- 用户要求暂缓、结束讨论或证据表明方向不成立：如实记录 `deferred` 或 `rejected`（用户决定与 Agent 建议分别标明），结束发现，不强推实现。若用户要求直接推进，尊重其授权内的可逆取舍，并公开未确认假设；不跳过真正阻塞项。

最小恢复记录复用现有发现文件（`Decisions and Assumptions`、`Candidate Directions`、`open-questions.md` 和适用的 `brainstorm-design.md`），保留已确认内容、关键假设、未决问题及来源、下一问题/下一入口、批准状态。未获批准的记录明确标为 draft/pending；只将经批准的正式结论纳入 Git，不创建额外的任务状态或完整会话副本。恢复时先读取这些记录和来源，只在新证据、用户修正或条件变化时重开已确认决定。

### 行为示例（用于评估，不是问卷）

仅在陌生互动场景需要校准时读取 [交互示例](references/interaction-examples.md)；不把示例变成固定提问流程。
### 2. 按材料类型摄入

模糊想法：先辨真实目标、角色、边界与假设，候选不等于决定。会议：逐条绑定说话人/段落/时间戳，保留撤回、修正、冲突和不明确处，提案不升级为决策。研究：第一方优先，选择已定义 research mode，保留原始来源与 claims、时效、覆盖缺口；代码事实固定 sourceCommit。既有项目：读真实入口/测试/配置/Glossary/ADR，区分 implementationState greenfield/brownfield/hybrid 与 knowledgeState known/partial/unknown；brownfield + unknown 优先 dev-doc context，不臆造架构。混合材料先分来源再合并，冲突并列。处理会议、外部研究、代码库或混合输入前读 [来源摄入](references/source-intake.md)。
### 3. 组织和命名

将条目分成四类：

- `observed`：输入直接支持的事实
- `reported`：会议参与者或报告作者的主张，尚未独立验证
- `inferred`：根据来源推导的判断，必须列出推导依据
- `unknown`：当前材料无法回答的内容

主动建立项目上下文词汇。已有 `GLOSSARY.md` 时尊重其定义。发现术语冲突时在问题中列出候选规范词和受影响的条目。只有用户明确确认的领域词汇才写入发现记录。正式 Glossary 的创建或维护交给 `dev-doc`。

### 4. 形成交接

根据剩余不确定性给出一个或多个 `next`，但不自动执行下游：

- `dev-prototype`：用户场景、界面状态或交互尚未确定，且需要可运行原型
- `dev-blueprint`：产品范围、能力、PRD 或总体架构需要统一表达
- `dev-doc`：既有项目的上下文或文档覆盖不足
- `dev-refine`：已有 Feature 目标明确，但业务边界、状态、权限或异常仍需细化

每个建议必须引用触发它的开放问题或来源。只有材料足够、没有阻塞该入口的关键问题且必要批准已取得时才写明“ready”；否则写明阻塞、暂缓或放弃的原因，暂缓或放弃不自动进入开发。`dev-discover` 不创建 PRD、Feature Spec、Tasks、架构或代码来替代这些入口。

### 5. 验证和封存

完成初稿后进行一次独立复核：

- 打开原始材料，逐条回查 `Evidence` 和 `Current State`
- 检查每条断言是否有 `sourceRef`，是否把提议误写成决定
- 检查日期、数值、负责人、权限和条件是否与原文一致
- 检查相互矛盾的来源是否仍可见
- 检查所有相对链接和来源路径是否可解析
- 检查 `open-questions.md` 中每项是否写明影响和下一步
- 在输出末尾记录验证状态 `PASS`、`FAIL`、`SKIPPED`、`NOT_RUN` 或 `BLOCKED`，并记录命令或复核范围

复核失败时修正记录，不能隐藏冲突或删除原始材料。未完成的输入处理以 `BLOCKED` 或 `NOT_RUN` 明确写出。

## 边界和路由

- `dev-discover` 处理“想做什么、为什么、对谁、依据是什么、还缺什么”。
- `dev-prototype` 处理页面、视觉、交互和可复现原型。
- `dev-blueprint` 处理产品简报、PRD、功能地图和总体架构。
- `dev-mvp` 处理基础后端、数据、接口、配置和第一条真实联调闭环。
- `dev-doc` 处理既有项目的项目理解包、Glossary、ADR、README、CHANGELOG、API 和运维文档。

旧 BMAD、Superpowers、OpenSpec 和 gstack 名称只可出现在来源或迁移说明中，不能作为本技能的当前路由或前置条件。

## 来源能力对照

上游 absorbed/adapted/retired 详细对照仅供追溯审查，读 [来源能力](references/source-capabilities.md) 与 source-record.md；不作为默认运行依赖。
## 完成检查

运行前确认：

- 已识别至少一个输入来源，或已明确记录输入为空
- 主题、目标和项目范围可从调用或材料推导
- 已根据不确定性、风险、影响和用户参与意愿选择最小必要策略；需要澄清时每轮只提出一个关键问题

研究模式额外确认：

- `draft` 至少写入研究问题、决策、来源优先级、时间范围和停止条件
- `process`、`run`、`refresh` 和 `deepen` 保留原始来源清单、逐条 digest 和带 `sourceRefs` 的 claims ledger
- `codebase` 记录 source commit、读取路径、命令证据、implementationState 和 knowledgeState
- `run` 或 `process` 未能获得完整证据时，状态只能是 `BLOCKED`、`NOT_RUN` 或 `FAILED`
- 研究运行可以从 `status.json` 恢复，原始 `sources/` 不被覆盖，正式发现记录只引用已保留的运行资料

运行后必须确认：

- 当前路径约定的发现记录（`discovery.md` 或 `discovery-record.md`）和 `open-questions.md` 均存在
- `brainstorm` 模式存在时，`brainstorm-design.md` 记录了选项、推荐理由、用户选择、证据引用和批准状态
- 开放意图问题没有被强制转换为菜单；结构化问题使用实际可用的 `AskUserQuestion` 或经核实的等价宿主能力，缺失时如实标记 `BLOCKED`；视觉问题仅在同意后启动 companion，拒绝、不可用或不需要时记录相应状态
- frontmatter 中的 `discoveryRef`、`contractVersion`、`sourceRefs` 和 `next` 完整
- 每条事实、结论和既有项目观察都能回到 `sourceRefs`
- 未决问题标明影响、证据、阻塞性和下一步；已确认决定、Agent 授权取舍和假设可区分，收敛/停止判断和必要批准有据可查
- 输出没有伪造 PRD、原型、架构或实现产物；`deferred` / `rejected` 不触发开发
- 复核结果和未完成范围已写入记录

## Visual Explanation Artifact

When the discovery question involves multiple components, states, flows, dependencies, or an explicit request to see the structure, read [visual-reasoning.md](../../protocols/visual-reasoning.md) and emit a lightweight `aib.visualization/v1` artifact before advancing. Inline Mermaid/SVG explanation does not require launching the browser or asking for Visual Companion consent. Keep facts, hypotheses, assumptions, and unresolved questions distinct. Launch the existing Visual Companion only when the user needs to browse, click, compare, or choose a visual direction; its existing consent and `dev-prototype` handoff rules remain unchanged.
