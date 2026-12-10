# dev-discover 来源记录

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
- **Restored upstream capability:** Deep Recon 的 Draft、Process、Run、Codebase modes are represented by the AIB research and ingestion modes, with refresh/deepen continuation recorded in the run directory.
- **记录对象**：`dev-discover`
- **来源读取日期**：2026-11-21 UTC
- **目标契约**：ADR-0006 与 `protocols/decision-tree.md`，均固定到 `ripotala2024/lingmiao-marketplace` commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`
- **适配说明**：下表记录实际读取的文件和版本。实现只提取方法、边界和验证习惯，不复制上游运行时、路由或第二套任务状态。
## 目标仓库和协议

| 来源 | 精确路径 | 固定版本 | 许可证 | 读取日期 | 提取能力和用途 |
| --- | --- | --- | --- | --- | --- |
| Agent-OS ADR-0006 | `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | `b0e6418f24eff06ae2789cf60d119c67cff48edb`，文件 blob `10f90ff88cdf99cae777e3718319cdf60acb4c61` | 根目录 `LICENSE` 在该 ref 返回 404，未推断许可证 | 2026-11-21 | 冻结 `dev-discover → dev-prototype → dev-blueprint → dev-mvp` 主线，定义 dev-discover 的输入为模糊想法、会议纪要、调研资料、既有原型和既有项目，输出为结构化产品输入、调研结论和未决问题。要求每个原生 Skill 读取实际上游、保存来源清单，并区分 absorbed、adapted、retired。 |
| Agent-OS 决策树 | `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` | `b0e6418f24eff06ae2789cf60d119c67cff48edb`，文件 blob `4b6daad0291cbb03bf03174c547285bec76b98a9` | 根目录 `LICENSE` 在该 ref 返回 404，未推断许可证 | 2026-11-21 | 定义当前入口和产物边界，要求自然语言低置信度只问一个关键问题，要求来源、原型、契约和证据可追溯，明确旧 11 Phase 与旧接力链不是当前权威。 |

## BMAD-METHOD

- **仓库**：`https://github.com/bmad-code-org/BMAD-METHOD`
- **固定 commit**：`e435a22574fe55722841086e5566420178b98df3`
- **commit 日期**：2026-11-12T04:41:46-07:00
- **许可证**：MIT，`LICENSE`（同一 commit，blob `557212d307dbed13aa72e8f158c9e4a626a3243a`）
- **读取日期**：2026-11-21 UTC

| 精确路径 | 提取能力 | 适配或不采用 |
| --- | --- | --- |
| `docs/plan/explore-and-validate-an-idea.md` | 按“生成选项、压测想法、先研究、直接形成 Brief”区分产品发现入口。Forge Idea 以澄清、测试或改进为目标，并以 hardened、killed、clearer 收束。 | 适配为统一 `dev-discover` 入口和 `next` 建议。各下游入口的文档不在本技能生成。 |
| `docs/plan/research-a-decision.md` | 研究应服务于明确决策，区分 Draft、Process、Run、Codebase，要求来源、发布日期、访问日期、时效和未覆盖内容。代码研究绑定一个 commit，事实和建议分开。 | 适配为 Evidence、`sourceCommit`、来源时效和开放问题。不采用 BMad 运行模式或其 `_bmad` 脚本。 |
| `docs/plan/define-requirements-and-a-specification.md` | Brief、PRFAQ、PRD 和 ticket Requirements 的职责边界。PRD 表达 what/why，架构与实现另行处理。 | 适配为明确发现记录不是 PRD。PRD 写作留给 `dev-blueprint`。 |
| `docs/plan/choose-a-planning-path.md` | 从意图是否已定义选择最小路径，强调不同工具是独立能力，产物应压缩后交给下游。 | 适配为在 `Handoff` 中输出 `dev-prototype`、`dev-blueprint`、`dev-doc` 或 `dev-refine` 建议。 |
| `skills/core-tools/bmad-forge-idea/SKILL.md` | 在写文档前确认主题、目标、新旧项目，逐个问题压测假设，既有项目文件是事实来源，允许放弃想法。 | 吸收问题拆解、术语澄清、事实优先和保留 kill/clearer 结果。移除 persona 轮换、HTML 报告和 BMad memlog。 |
| `skills/core-tools/bmad-deep-recon/SKILL.md` | 研究防火墙、第一方证据、每条 claim 有来源、保存中间文件、按研究类型组织问题、代码库研究绑定 commit。 | 吸收来源、日期、访问日期、证据覆盖和缺口规则。改为 AIB 的发现记录和未决问题文件。 |
| `skills/core-tools/bmad-ingest/SKILL.md` | 原始材料保持不变。会议、线程和长文档的每个条目定位到时间戳、章节、消息、说话人或页码。对提案、修正和不清内容分别处理，并由第二遍复核。 | 吸收原文保留、逐项引用、修正追踪和不清事项。改为 `sourceRefs`，不依赖模板库或 BMad 输出目录。 |
| `skills/core-tools/bmad-brainstorming/SKILL.md` | 区分 Facilitator、Creative Partner、Ideate for me，强调先发散后收敛和持久化会话记忆。 | 只吸收发散与收敛分离的思想。角色、技术目录、交互 HTML 和 memlog 不属于 dev-discover 契约。 |
| `skills/method/bmad-agent-pm/SKILL.md` | PRD/规划文档负责产品 what/why，代码实现由后续 Build 处理，现有票据 Requirements 是实施契约。 | 仅用于边界校验。PM persona、模板解析和 ticket tree 不纳入本技能。 |
| `skills/method/bmad-agent-analyst/SKILL.md` | Analyst 负责 brainstorm、市场/领域/竞争研究和 Brief/PRFAQ/BRD，研究和文档分工清晰。 | 用于区分 discovery 与 blueprint。Mary persona 和 engine handoff 不纳入本技能。 |
| `LICENSE` | MIT 许可及版权声明。 | 许可范围仅用于本来源记录和方法改编，未复制大段文本。 |

## mattpocock/skills

- **仓库**：`https://github.com/mattpocock/skills`
- **固定 commit**：`abeeaf95660ba9e8b7c753eb38f441ca707a8823`
- **commit 日期**：2026-11-19T13:34:58Z
- **许可证**：MIT，`LICENSE`（同一 commit，blob `f1dd2c09108dde1a5f56097cee8461b3ea834499`）
- **读取日期**：2026-11-21 UTC

| 精确路径 | 提取能力 | 适配或不采用 |
| --- | --- | --- |
| `skills/engineering/research/SKILL.md` | 在独立上下文中用高信任第一方来源研究问题，追溯每条 claim，并把结果写成带引用的 Markdown 文件。 | 吸收第一方来源和逐条证据。后台代理是宿主选择，不作为硬依赖。 |
| `skills/engineering/domain-modeling/SKILL.md` | 主动挑战术语、用具体场景压测关系、和代码交叉检查、术语解决时立即更新 Glossary，只在难以逆转、出乎意料且存在取舍时提出 ADR。 | 吸收术语挑战、场景压测、代码核对和 ADR 触发条件。正式 Glossary/ADR 写入权交给 `dev-doc` 或架构入口。 |
| `skills/engineering/domain-modeling/GLOSSARY-FORMAT.md` | 领域词汇要短、明确、带 `_Avoid_` 别名，避免实现细节，仅收录该项目特有概念。 | 用于发现记录中的候选词和冲突标记，不直接写 Glossary。 |
| `skills/engineering/domain-modeling/ADR-FORMAT.md` | ADR 只在三个条件同时满足时创建，并记录决定和理由，必要时写被拒选项与后果。 | 作为开放问题是否需要架构决策的判断参考，不在发现阶段创建 ADR。 |
| `LICENSE` | MIT 许可及版权声明。 | 许可范围仅用于本来源记录和方法改编，未复制大段文本。 |

## 能力对照

### absorbed

| 来源能力 | dev-discover 落点 |
| --- | --- |
| Forge Idea 的逐问题澄清和反向压力测试 | `Goal and Problem`、`Candidate Directions`、`open-questions.md` |
| Ingest 的原始材料保留和位置引用 | `sources/`、`sourceRefs`、Evidence 的路径/章节/时间戳 |
| Deep Recon 的研究决策、来源时效和代码 commit | Evidence 元数据、`sourceCommit`、研究缺口 |
| Planning path 的最小下一步 | `Handoff.next` 和触发问题引用 |
| Matt research 的第一方来源和单文件可读结论 | Evidence 表和带来源的发现记录 |
| Domain modeling 的术语挑战、场景压测和代码交叉核对 | `Actors and Context`、`Current State`、open questions |

### adapted

| 上游内容 | AIB 调整 |
| --- | --- |
| 多个 BMAD 技能各自拥有不同运行模式 | 一个 `dev-discover` 按输入类型分支，所有分支使用同一来源和输出契约 |
| BMad 模板、memlog、配置和 persona | `discovery-record.md`、`open-questions.md` 和 AIB 路由，避免额外运行时依赖 |
| 代码库研究 | 固定 `sourceCommit`，记录实现状态和知识状态，棕地未知项目建议 `dev-doc context` |
| Glossary 与 ADR 的即时维护 | 发现只记录候选术语、冲突和触发条件，正式文件由文档或架构入口维护 |
| 研究稿和会议纪要 | 统一 `observed`、`reported`、`inferred`、`unknown` 分类并逐项回链 |

### retired

| 内容 | 原因 |
| --- | --- |
| 旧 11 Phase、旧 BMAD → OpenSpec → Superpowers → gstack 接力链 | ADR-0006 和当前 decision tree 已将其列为遗留，不得作为新路由 |
| BMAD persona/party、HTML keepsake、brainstorm 技术选择页 | 不属于发现记录契约，也会增加不可审计的交互状态 |
| BMad `_bmad` 脚本、memlog 和自定义模板解析 | 不复制 BMad runtime，改用 `.aib-runtime/discovery/<slug>/<run-id>/` 的 AIB 运行目录，保留原始来源和可恢复状态 |
| Matt research 的后台代理硬依赖 | 后台代理是可选能力，AIB 使用 plan、source snapshots、digests、claims ledger 和正式发现记录实现同等证据边界 |
| Domain modeling 直接修改 Glossary 或创建 ADR | 发现阶段没有项目文档和架构决策写权，避免越过用户批准 |
| 在 dev-discover 内写 PRD、原型、架构、Spec、Tasks 或代码 | 与 decision-tree 的入口职责冲突，会产生多份权威产物 |

## 目标契约校验

- ADR-0006 输入和输出已映射到 `SKILL.md` 的契约章节。
- decision tree 的入口、主线、状态归属、来源可追溯和旧路由边界已映射到 routing header、契约、工作流程和边界章节。
- 所有来源路径、固定 commit、许可证状态和读取日期均已记录。
- 实际读取的来源文件均为仓库中的完整文件，不以目标描述替代上游内容。
- 本记录未修改共享注册表、路由或其他文件。

## 2026-11-22 research capability restoration
- Deep Recon 的 Draft、Process、Run、Codebase 模式已吸收到 AIB 的研究运行目录、证据防火墙和可恢复状态协议。

- `dev-discover` now exposes explicit `draft`, `process`, `run`, `codebase`, `refresh`, and `deepen` modes.
- Deep Recon's evidence firewall is represented by immutable source snapshots, per-source digests, a claims ledger with stable `sourceRefs`, and a resumable `status.json`.
- Run data is stored under `.aib-runtime/discovery/<slug>/<run-id>/` and is never a second Feature, Bug, or Task authority.
- Missing research tools or incomplete evidence produce `BLOCKED`, `NOT_RUN`, or `FAILED`; they cannot be represented as a successful discovery.
- Raw research and long reports are written before extraction. Formal artifacts reference retained run data and contain the approved conclusion only. The historical `docs/discovery/<slug>/` default is superseded by ADR-0011; see the active SKILL.md and runtime-storage.md for canonical paths.

## 2026-11-25 自适应发现与苏格拉底式交互增强

本轮重新读取既有固定版本来源（不升级、不重新引入上游依赖）：Superpowers brainstorming、BMAD Forge Idea / Brainstorming、Matt Pocock domain-modeling。来源 ID、固定 commit 与 blob 保持原记录。

- Superpowers brainstorming 已明确区分动机未明时的开放问题、真实取舍的结构化比较、已知低风险任务的直接处理，并要求问题基于上轮回答或查证发现。AIB 补回这些能力：按复杂度自动选择探索深度，逐轮信息增益排序；有真实选项才使用宿主原生选择器，不因缺失选择器而禁止开放式澄清。
- Forge Idea 的反向压力测试、澄清/增强/放弃方向与领域建模的术语冲突和具体反例，落实为目标、假设、价值、替代方案、场景、边界、成功标准七个按需维度。允许暂缓/拒绝，避免把每次讨论推进开发；没有必要批准或阻塞项仍存在时不得 ready。
- BMAD Brainstorming 的主持/协作/自主创意、发散再收敛按用户表达自适应，不移植 persona、技术选择页、100 个创意硬指标或 memlog。
- Visual Companion 沿用现有运行程序和事件/恢复契约，改为跨策略、按需、先征得同意的交互能力；正式原型仍由 dev-prototype 负责。已授权取舍、用户确认和 Agent 建议区分记录；恢复复用已有发现/设计文档与运行目录。
- `quick/socratic/brainstorm/research` 是同一技能内部的策略，不是新的入口或任务状态；原 discovery/brainstorm modes、六种研究模式和 ADR-0011 的正式文档路径保持不变。
- 新增静态跨文件契约测试及 Skill 内正反场景。真实模型问答质量、宿主原生选择器/浏览器体验、CloudCLI 远程端口代理仍需端到端验收，保持 NOT_RUN；不能把静态检查或既有 HTTP/WebSocket fixture 当作实机 PASS。

## 2026-11-22 executable capability audit

- `skills/dev-discover/scripts/discovery-run.mjs` now implements the native research evidence store: immutable source/digest snapshots, pinned Git-byte verification, classified claims, verification events, freshness checks, hash-chained append-only history, interrupted projection recovery, refresh/deepen continuation, and project/worktree isolation. It replaces the earlier protocol-only claim of a resumable run. Its PASS is `stored-evidence-contract`; it does not establish the truth of a claim, publisher independence, or successful host research.
- The Superpowers visual source is pinned to `obra/superpowers@22f0b463e7a5e579904dd6211a520321035526f7`, including the actual `skills/brainstorming/scripts/server.cjs`, `start-server.sh`, and visual guide. Native events now preserve history, bind choices to screen name/SHA-256, support both public choice APIs, and resume only the same project's safe session. A startup lock prevents concurrent resume from corrupting PID/instance ownership.
- Positive and negative behavior evidence lives in `tests/aib-core/discovery-run.test.mjs` and `discovery-visual-events.test.mjs`. Browser rendering, native structured question UI, remote proxy access, and real Claude Code/Codex/Cursor acceptance remain `NOT_RUN`.
- Specialized Deep Recon research packs, source-selection scoring, full layered red-team presets, and automated citation-anchor audits remain `missing` (P2). The common evidence boundary is implemented; complete parity with `recon_kit.py` is not claimed. Upstream persona/configuration/task engines remain intentionally retired under the approved ADRs.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["context-and-idea-pressure","ingestion-and-evidence-firewall","research-modes","durable-research-run","verification-and-freshness","pinned-codebase-evidence","runtime-isolation-and-secret-handling","progressive-brainstorm-interaction","visual-events-and-resume","specialist-research-packs","retired-bmad-runtime-and-personas","domain-document-write-boundary"] -->
<!-- aib-source-ids: ["src-02b211c761c76275","src-30d9947228d6ca16","src-8c6d69fddc78d383","src-45adaa15920c773a","src-f7c62aa6c95fa4bd","src-7d3670be6cab514c","src-378ab8e5ddb23435","src-5d40c28fd34ddd69","src-9a06f6950566da1d","src-8d412d185a20fa31","src-1b70c4bd65459c65","src-1c9cbf176f01d049","src-d85eceee015a1d2e","src-c774a6eeed4df508","src-24ea10f975e16edc","src-57428e8f0af22785","src-48c636efc8af979d","src-37d7b733c1cafaef","src-10daadf1070cfbe4"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `context-and-idea-pressure` | adapted | agent-workflow | NOT_RUN |
| `ingestion-and-evidence-firewall` | adapted | runtime | NOT_RUN |
| `research-modes` | adapted | agent-workflow | NOT_RUN |
| `durable-research-run` | replaced | runtime | NOT_RUN |
| `verification-and-freshness` | adapted | runtime | NOT_RUN |
| `pinned-codebase-evidence` | adapted | runtime | NOT_RUN |
| `runtime-isolation-and-secret-handling` | adapted | runtime | NOT_RUN |
| `progressive-brainstorm-interaction` | adapted | agent-workflow | NOT_RUN |
| `visual-events-and-resume` | adapted | runtime | NOT_RUN |
| `specialist-research-packs` | missing | runtime | NOT_RUN |
| `retired-bmad-runtime-and-personas` | retired | agent-workflow | NOT_RUN |
| `domain-document-write-boundary` | replaced | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-forge-idea/SKILL.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-forge-idea/SKILL.md) @ `e435a22574fe55722841086e5566420178b98df3` | `92a0863363507d98b0615dbfbbcde6a1bc3c0738` |
| [mattpocock/skills / skills/engineering/domain-modeling/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/domain-modeling/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `a4438c6879c517d1a08e2b5fbca049b632688dfe` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-ingest/SKILL.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-ingest/SKILL.md) @ `e435a22574fe55722841086e5566420178b98df3` | `b7bd29f52006e4fc40ee9179de0213623a77ec7c` |
| [mattpocock/skills / skills/engineering/research/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/research/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `ffc9eb89849cc4cf74962ce93d786ffd17c6a5dc` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-deep-recon/references/process.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-deep-recon/references/process.md) @ `e435a22574fe55722841086e5566420178b98df3` | `b9dd0a1aff4b1800594e2e27c7582b193b901455` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-deep-recon/SKILL.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-deep-recon/SKILL.md) @ `e435a22574fe55722841086e5566420178b98df3` | `9a06426dfec0135ae52857888d761b436809f363` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-deep-recon/references/draft.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-deep-recon/references/draft.md) @ `e435a22574fe55722841086e5566420178b98df3` | `524be2dfe7888a12588405adc0c61e1f2e9495dc` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-deep-recon/references/run.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-deep-recon/references/run.md) @ `e435a22574fe55722841086e5566420178b98df3` | `9f69d58340f975f739ad632fdb7a9390e26904e5` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-deep-recon/references/lifecycle.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-deep-recon/references/lifecycle.md) @ `e435a22574fe55722841086e5566420178b98df3` | `2d6cdcb758b1737b175a4ae24bd29f6e1d017da1` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-deep-recon/scripts/recon_kit.py](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-deep-recon/scripts/recon_kit.py) @ `e435a22574fe55722841086e5566420178b98df3` | `f367e2e3f408f842401335817df38fb627368d44` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-deep-recon/references/verification.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-deep-recon/references/verification.md) @ `e435a22574fe55722841086e5566420178b98df3` | `080fd1b979e41f76a153979ca66d0874d85448db` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-deep-recon/references/codebase.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-deep-recon/references/codebase.md) @ `e435a22574fe55722841086e5566420178b98df3` | `63de363a4151d406bdc8954704fb5e9077166e5e` |
| [obra/superpowers / skills/brainstorming/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/brainstorming/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `9eb0edc7fedf26e1d3e2f3f223e5bcc5058aed6a` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-brainstorming/SKILL.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-brainstorming/SKILL.md) @ `e435a22574fe55722841086e5566420178b98df3` | `7a631c77e3988d94e42570a8eff3e31fba68fab5` |
| [obra/superpowers / skills/brainstorming/visual-companion.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/brainstorming/visual-companion.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `8dca065bd9adb9d4fa82a66acbb4176ea23259c6` |
| [obra/superpowers / skills/brainstorming/scripts/server.cjs](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/brainstorming/scripts/server.cjs) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `fdc796122583f5d6687d9582eb265c2fa0cb7781` |
| [obra/superpowers / skills/brainstorming/scripts/start-server.sh](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/brainstorming/scripts/start-server.sh) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `f6d538a47b14aed925a856e34411ba8258ec54c9` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-deep-recon/references/selection.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-deep-recon/references/selection.md) @ `e435a22574fe55722841086e5566420178b98df3` | `c7044ff42e9174cc70dcc185fd0a635b991f5f82` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-deep-recon/references/synthesis.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-deep-recon/references/synthesis.md) @ `e435a22574fe55722841086e5566420178b98df3` | `f838fbbeb9c3c19ee2ec65819b59b0c141a5b4ae` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->

## 2026-11-25 common clarification protocol

Existing adaptive discovery behavior and the visual companion runtime are retained. Shared native questions, 2–4 alternatives/Other, consent, recovery and authority are now defined in `../../protocols/requirement-clarification.md`; Discover retains its own goal/value exploration and evidence/firewall. New route fixture verifies protocol references and stage-specific strategies; real host interaction and cross-session acceptance remain NOT_RUN. No third-party runtime or new Skill is added.
