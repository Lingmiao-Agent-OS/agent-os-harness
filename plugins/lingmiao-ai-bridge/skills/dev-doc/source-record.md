# dev-doc 来源记录

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
- **记录对象**：`dev-doc`
- **来源读取日期**：2026-11-21 UTC
- **目标契约**：`ripotala2024/lingmiao-marketplace` 的 ADR-0005、ADR-0006 与 `plugins/lingmiao-ai-bridge/protocols/decision-tree.md`
- **实现边界**：本 Skill 只提供项目上下文、文档维护和发布前文档检查。它不创建第二套 Feature、Bug、Task 状态，不注册 Hook，也不把 Graphify 或上游工作流作为默认运行时。
## AIB 目标来源

| 来源 | 精确路径 | 固定版本 | 许可证 | 读取日期 | 提取能力 |
| --- | --- | --- | --- | --- | --- |
| Agent-OS ADR-0005 | `docs/decisions/0005-skill-and-hook-simplification.md` | `b0e6418f24eff06ae2789cf60d119c67cff48edb`，文件 blob `80e521e4f93ad2a50c29f42331151ec77d333e85` | 仓库许可证未由目标树暴露，未推断 | 2026-11-21 | 固定 `dev-doc` 为跨生命周期专项入口，定义文档边界、Graphify 按需管理、Hook 不自动改文档、上游流程技能退出默认运行态。 |
| Agent-OS ADR-0006 | `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | `b0e6418f24eff06ae2789cf60d119c67cff48edb`，文件 blob `10f90ff88cdf99cae777e3718319cdf60acb4c61` | 仓库许可证未由目标树暴露，未推断 | 2026-11-21 | 定义 `context`、`maintain`、`publish` 三种职责边界，`project-context`、Glossary、docsImpact、证据和项目上下文输出要求。 |
| AIB 当前研发协议 | `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` | `b0e6418f24eff06ae2789cf60d119c67cff48edb`，文件 blob `4b6daad0291cbb03bf03174c547285bec76b98a9` | 仓库许可证未由目标树暴露，未推断 | 2026-11-21 | 规定祖传项目先走 `dev-doc context`，Codebase Memory 为日常代码查询，复杂棕地才由 Doctor 按需调用 Graphify，文档影响由 build/verify/ship 传递。 |

## BMAD-METHOD

- **仓库**：`https://github.com/bmad-code-org/BMAD-METHOD`
- **固定 commit**：`e435a22574fe55722841086e5566420178b98df3`
- **许可证**：MIT，`LICENSE`，同一 commit 的 blob `557212d307dbed13aa72e8f158c9e4a626a3243a`
- **读取日期**：2026-11-21 UTC

| 精确路径 | 提取能力 | AIB 适配 |
| --- | --- | --- |
| `skills/method/bmad-project-context/SKILL.md` | setup、adopt、refresh、record、audit 意图检测，写入前评估，规则 ledger，读取项目入口和文档，以用户批准后才写入 | 吸收为 `context` 的范围识别、事实盘点、差异预览和显式确认。项目上下文产出改为 AIB `project-context.md`，不写 BMAD marker，不依赖 `_bmad` 配置。 |
| `skills/method/bmad-project-context/references/template.md` | Orientation、Policy、Where things are、Running and verifying、非默认约定、Known pitfalls 的最小上下文结构 | 吸收最小化上下文和结构化章节。适配为 AIB 的入口与边界、运行验证矩阵、术语和风险章节。 |
| `skills/method/bmad-project-context/references/best-practices.md` | 只记录昂贵的重复发现、组织政策、跨组件规则、非默认约定和有证据陷阱，排除目录树、普通技术栈和可直接读取的事实 | 吸收“可推导事实不复制”和证据门槛，作为 `context` 的常驻内容过滤器。 |
| `docs/existing-codebases/set-and-maintain-project-context.md` | 既有项目先读已有规则和代码，文件内容保留，修改前展示差异，refresh/audit 控制大小，验证构建和 CI 的真实命令 | 吸收 brownfield 上下文建立、保持既有内容和维护周期。适配为不静默修改用户文件，不替代 Doctor 的用户级 P0 迁移。 |
| `docs/existing-codebases/theory-of-project-context.md` | 源码优先，意图、理由和拒绝项不能从代码推导，索引必须可触发，常驻文档控制大小 | 吸收 `observed/reported/inferred/unknown` 分类和指向性引用。 |
| `docs/existing-codebases/start-in-an-existing-codebase.md` | 祖传代码的代码优先原则，按变更大小选择最小准备，旧 `bmad-document-project` 已弃用 | 吸收祖传项目先走 `context` 的路由判断。旧工作流不作为 AIB 入口。 |
| `README.md` | 文档入口、安装/使用说明、稳定与预览版本表达、公共用户起点 | 吸收 README 的公共使用边界和版本说明检查，不复制 BMAD 安装流程。 |
| `CHANGELOG.md` | Unreleased、Breaking、Features、版本迁移和用户可见变化的记录习惯 | 吸收发布前 CHANGELOG 检查、破坏性变化与迁移步骤要求。 |
| `docs/plan/research-a-decision.md` | 研究服务于决策，来源、发布日期、访问日期、代码 commit、证据和未覆盖范围必须可追溯 | 吸收 `sourceRefs`、source commit 和研究缺口记录。 |

## Graphify-Labs/graphify

- **仓库**：`https://github.com/Graphify-Labs/graphify`
- **固定 commit**：`b582ad401aaef4378935ec6620e3b165ae8e03c1`
- **许可证（2026-11-22 纠正）**：该固定 commit 的 `pyproject.toml` 声明 `Apache-2.0`；`LICENSE` blob `d645695673349e3947e8e5ae42332d0ac3164cd7`，`NOTICE` blob `791bf88bb1e50572902dbbe9228153ea29846adf` 说明早期 MIT 贡献保留于 `LICENSE-MIT`（blob `b1d9746fb5c6c39fd502e2ebe432a12ad9a097f3`）。此前 MIT/404 记录与该 pin 的实际文件不符，已纠正。
- **读取日期**：2026-11-21 UTC
- **包版本（2026-11-22 纠正）**：`graphifyy` `0.9.114`，来自同一 commit 的 `pyproject.toml`（blob `10ff00b2628ebbc5063c6bad8acc028b144726b4`）。此前 `0.1.14` 不符合该固定来源。

| 精确路径 | 提取能力 | AIB 适配 |
| --- | --- | --- |
| `README.md` | 将代码、文档、论文和图片生成持久图谱、HTML、JSON、wiki 和 `GRAPH_REPORT.md`，边标记 `EXTRACTED`、`INFERRED`、`AMBIGUOUS`，支持增量更新、查询和 MCP | 只吸收复杂棕地项目的按需图谱、可追溯报告、增量更新和边的证据等级。Graphify 由 Doctor 管理，不进入默认插件和核心 Hook。 |
| `graphify/skill.md` | detect、结构化 AST、语义提取、图谱持久化、查询、报告、缓存和大规模输入阈值 | 适配为 `context` 的可选分析步骤。先记录项目和 commit，再记录输出路径和验证时间，不把 Graphify 的交互命令作为 AIB 路由。 |
| `graphify/__main__.py` | `install`、`claude_install`、`vscode_install`、`claude_uninstall`，会写宿主规则和项目文件 | 仅记录 Doctor 的组件归属、安装、卸载和规则写入风险。AIB 不让 Graphify 自行写用户规则、不注册 AIB 核心 Hook，也不把安装脚本当作默认依赖。 |
| `graphify/cache.py` | 以文件 SHA-256 做逐文件语义缓存，区分缓存命中和未缓存文件 | 吸收可重复分析和缓存来源记录，要求保存版本、source commit、生成时间、缓存范围和最后验证时间。 |
| `pyproject.toml` | Python 版本、包版本、Apache-2.0 声明、可选 MCP/PDF/watch/Neo4j 依赖 | 适配为 Doctor 的可选组件元数据来源，不把额外依赖纳入 AIB 默认底座。 |

## Matt Pocock skills

- **仓库**：`https://github.com/mattpocock/skills`
- **固定 commit**：`abeeaf95660ba9e8b7c753eb38f441ca707a8823`
- **许可证**：MIT，`LICENSE`，blob `f1dd2c09108dde1a5f56097cee8461b3ea834499`
- **读取日期**：2026-11-21 UTC

| 精确路径 | 提取能力 | AIB 适配 |
| --- | --- | --- |
| `skills/engineering/domain-modeling/SKILL.md` | 质疑过载术语，用场景压测关系，和代码交叉验证，在难以逆转且有取舍时建议 ADR | 吸收术语核对、Glossary 维护和 ADR 触发条件。正式写入仍由 `dev-doc maintain` 在用户范围内执行。 |
| `skills/engineering/domain-modeling/GLOSSARY-FORMAT.md` | 规范名称、`_Avoid_` 别名、领域定义和跨上下文映射 | 吸收项目特有术语和 Avoid 别名格式，不强制项目采用固定文件名。 |
| `skills/engineering/domain-modeling/ADR-FORMAT.md` | ADR 的上下文、决定、后果、被拒选项和稳定编号 | 吸收 ADR 最小结构和决定理由检查。现有仓库的 ADR 模板与编号规则优先。 |
| `LICENSE` | MIT 许可证和版权声明 | 只用于来源记录和方法改编，未复制全文。 |

## 能力处置

### absorbed

- BMAD 项目上下文的 setup/adopt/refresh/audit 思路、最小常驻规则、用户确认、brownfield 代码优先和按实际命令验证。
- BMAD 文档分类、README/CHANGELOG/ADR/API/运维的不同职责，以及研究来源和代码 commit 的追溯。
- Graphify 的复杂棕地按需图谱、持久报告、增量缓存和 `EXTRACTED` / `INFERRED` / `AMBIGUOUS` 证据标记。
- Matt 的领域术语压测、Glossary 的规范词与 `_Avoid_` 别名、ADR 的决定和后果记录。
- AIB 的 context、maintain、publish 模式、docsImpact 枚举、PASS/FAIL/SKIPPED/NOT_RUN/BLOCKED 证据状态和不创建第二套任务状态。

### adapted

- BMAD 的 `AGENTS.md` 小型托管块改为 AIB `project-context.md` 和项目既有 Glossary/规则文件，用户级 P0 的迁移仍由 `/aib:doctor` 负责。
- BMAD 的交互菜单和 `_bmad` 脚本改为 `aib:go` / `dev-doc` 的自然语言模式选择，不把上游技能名称暴露为当前路由。
- Graphify 的 `/graphify` 命令、宿主安装和自动 Hook 改为 Doctor 管理的可选 Provider。`dev-doc context` 只按复杂度和全图需求调用，并保存可复核的输出引用。
- 上游持续变化的目录结构、普通命令和运行时细节不复制到常驻项目上下文，避免形成过期的第二份事实。

### retired

- BMAD 旧 11 Phase、persona/party mode、`_bmad` 配置、memlog、HTML keepsake 和独立 `bmad-document-project` 不再作为 AIB 默认流程。
- BMAD 自动提交、独立 ticket tree、BMad 工作流命名和其第二套状态。
- Graphify 默认安装、自动写 CLAUDE.md、项目 Hook、watch 常驻进程、默认 MCP 和 Neo4j 依赖。
- Matt 技能的强制后台代理、固定 issue tracker 和直接修改 Glossary/ADR 的交互假设。
- 复制源码目录、技术栈清单、快速变化事实和未经证实的“已知陷阱”。

## 验证结果

- **PASS**：读取并核对 AIB ADR-0005、ADR-0006、decision-tree.md，确认三种模式、文档边界、Graphify 按需和任务状态归属与 Skill 一致。
- **PASS**：读取 BMAD `bmad-project-context`、上下文模板、最佳实践、既有代码库文档、README、CHANGELOG 和研究规则，确认来源路径和固定 commit。
- **PASS**：读取 Graphify README、skill、CLI、cache 和 `pyproject.toml`，确认 Graphify 的持久图谱、证据标签、缓存、安装和可选依赖边界。
- **PASS**：读取 Matt domain-modeling、Glossary、ADR 格式和 MIT LICENSE，确认术语与 ADR 处置规则。
- **PASS**：`SKILL.md` 包含合法 frontmatter、三种模式、输入输出契约、边界、确认边界和验证清单。
- **PASS**：source record 包含每个来源的仓库、精确路径、固定版本、许可证、读取日期、absorbed/adapted/retired 对照和验证结果。
- **PASS**：未修改共享 registry、路由、Hook、Doctor、用户级规则或第三方组件配置。
- **NOT_RUN**：当前隔离 staging 未连接真实宿主，未执行插件安装、Graphify 运行或发布 Smoke Test。真实项目执行时由对应产物写入状态。

## 2026-11-22 implementation audit

Audit baseline: AIB main `2afa5f9e6297dbbc09801ffec79922bd731889ee`. The following files were fetched at their fixed commits and their Git blob hashes were recomputed locally; source verification does not count as live host validation.

| Repository | Commit | Implementation path | Verified blob |
| --- | --- | --- | --- |
| `mattpocock/skills` | `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `skills/engineering/domain-modeling/SKILL.md` | `a4438c6879c517d1a08e2b5fbca049b632688dfe` |
| `bmad-code-org/BMAD-METHOD` | `e435a22574fe55722841086e5566420178b98df3` | `skills/method/bmad-project-context/SKILL.md` | `7cd07dcfee63df61a157231a29fe7763023432d2` |
| `bmad-code-org/BMAD-METHOD` | `e435a22574fe55722841086e5566420178b98df3` | `skills/method/bmad-project-context/references/template.md` | `f83ed82bf732d7933506921dbd1dd977d8974404` |
| `bmad-code-org/BMAD-METHOD` | `e435a22574fe55722841086e5566420178b98df3` | `skills/method/bmad-project-context/references/best-practices.md` | `fa8745ea1dc06154ef82273c7f83961c633041b9` |
| `Graphify-Labs/graphify` | `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `graphify/skill.md` | `a06fddb7287b95e6f0eb673dfe347a7aecc3c2f4` |
| `Graphify-Labs/graphify` | `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `graphify/__main__.py` | `b3ccf30208524f51e78323f9c03e543781f7575e` |
| `Graphify-Labs/graphify` | `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `graphify/cache.py` | `6641d8a366f45f3a7fb7dcffcabc24b7b18a8882` |
| `Graphify-Labs/graphify` | `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `pyproject.toml` | `10ff00b2628ebbc5063c6bad8acc028b144726b4` |
| `Graphify-Labs/graphify` | `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `LICENSE` | `d645695673349e3947e8e5ae42332d0ac3164cd7` |
| `Graphify-Labs/graphify` | `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `LICENSE-MIT` | `b1d9746fb5c6c39fd502e2ebe432a12ad9a097f3` |
| `Graphify-Labs/graphify` | `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `NOTICE` | `791bf88bb1e50572902dbbe9228153ea29846adf` |

Corrected the fixed Graphify source metadata after retrieving pyproject.toml, LICENSE, LICENSE-MIT and NOTICE at the recorded commit. That source reports 0.9.114 and Apache-2.0; NOTICE retains historical MIT contributions. Graphify cache/CLI/skill implementations were inspected, including versioned cache and install delegation. Doctor Graphify lifecycle remains not_implemented: graph generation is missing as a native managed operation, while code/config/document context work remains available. A registered Provider is not a generated graph. The core context/maintain/publish behavior remains Agent workflow guidance with real host execution NOT_RUN.

**Host boundary:** Claude Code, Codex and Cursor live workflow execution is `NOT_RUN`; deterministic Node contract tests do not prove host invocation, tracker writes, subagent isolation, visual/browser interaction, or production delivery.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["context-maintain-publish","preservation-and-context-budget","domain-terms-and-adrs","optional-graphify-lifecycle","graphify-provenance","graphify-default-hooks-and-extra-services","doc-context-incremental","doc-candidate-audit"] -->
<!-- aib-source-ids: ["src-16a69181ba497566","src-c48387de3426a9eb","src-fa5d2f7ad2976f74","src-30d9947228d6ca16","src-6b29c576834b6d5f","src-fe822f8cb2179f2d","src-c90bedff17d21938","src-436c4dbbe2539e8e","src-679c3fea825d757a","src-6baed3556a01c42d","src-f937252bee5b1af1","src-dev-doc-gstack-audit","src-dev-doc-gstack-release","src-dev-doc-cmm-impact","src-dev-doc-cmm-incremental"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `context-maintain-publish` | adapted | agent-workflow | NOT_RUN |
| `preservation-and-context-budget` | adapted | agent-workflow | NOT_RUN |
| `domain-terms-and-adrs` | adapted | agent-workflow | NOT_RUN |
| `optional-graphify-lifecycle` | missing | provider-boundary | NOT_RUN |
| `graphify-provenance` | adapted | provider-boundary | NOT_RUN |
| `graphify-default-hooks-and-extra-services` | retired | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-project-context/SKILL.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-project-context/SKILL.md) @ `e435a22574fe55722841086e5566420178b98df3` | `7cd07dcfee63df61a157231a29fe7763023432d2` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-project-context/references/template.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-project-context/references/template.md) @ `e435a22574fe55722841086e5566420178b98df3` | `f83ed82bf732d7933506921dbd1dd977d8974404` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-project-context/references/best-practices.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-project-context/references/best-practices.md) @ `e435a22574fe55722841086e5566420178b98df3` | `fa8745ea1dc06154ef82273c7f83961c633041b9` |
| [mattpocock/skills / skills/engineering/domain-modeling/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/domain-modeling/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `a4438c6879c517d1a08e2b5fbca049b632688dfe` |
| [Graphify-Labs/graphify / graphify/skill.md](https://github.com/Graphify-Labs/graphify/blob/b582ad401aaef4378935ec6620e3b165ae8e03c1/graphify/skill.md) @ `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `a06fddb7287b95e6f0eb673dfe347a7aecc3c2f4` |
| [Graphify-Labs/graphify / graphify/__main__.py](https://github.com/Graphify-Labs/graphify/blob/b582ad401aaef4378935ec6620e3b165ae8e03c1/graphify/__main__.py) @ `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `b3ccf30208524f51e78323f9c03e543781f7575e` |
| [Graphify-Labs/graphify / graphify/cache.py](https://github.com/Graphify-Labs/graphify/blob/b582ad401aaef4378935ec6620e3b165ae8e03c1/graphify/cache.py) @ `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `6641d8a366f45f3a7fb7dcffcabc24b7b18a8882` |
| [Graphify-Labs/graphify / pyproject.toml](https://github.com/Graphify-Labs/graphify/blob/b582ad401aaef4378935ec6620e3b165ae8e03c1/pyproject.toml) @ `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `10ff00b2628ebbc5063c6bad8acc028b144726b4` |
| [Graphify-Labs/graphify / LICENSE](https://github.com/Graphify-Labs/graphify/blob/b582ad401aaef4378935ec6620e3b165ae8e03c1/LICENSE) @ `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `d645695673349e3947e8e5ae42332d0ac3164cd7` |
| [Graphify-Labs/graphify / LICENSE-MIT](https://github.com/Graphify-Labs/graphify/blob/b582ad401aaef4378935ec6620e3b165ae8e03c1/LICENSE-MIT) @ `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `b1d9746fb5c6c39fd502e2ebe432a12ad9a097f3` |
| [Graphify-Labs/graphify / NOTICE](https://github.com/Graphify-Labs/graphify/blob/b582ad401aaef4378935ec6620e3b165ae8e03c1/NOTICE) @ `b582ad401aaef4378935ec6620e3b165ae8e03c1` | `791bf88bb1e50572902dbbe9228153ea29846adf` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->

## 2026-11-25 ADR-0011 正式研发文档治理

新增 `migrate` 模式为本项目自主决策（非上游吸收）。Doctor 只读清单和候选识别的实现位于 `scripts/lib/formal-documents.mjs`，fixture 为 `tests/aib-core/formal-documents.test.mjs`；语义归属、确认、写入、引用修复和回退为 Agent 工作流，真实宿主执行仍为 NOT_RUN。既有来源及能力 ID 不变。

## ADR-0016 专项来源复核（2026-11-26 UTC）

AIB candidate baseline `526f9cd4420baf26c6e05d95ca10c37274fc0bf2`；保留既有全局历史审计锚点。

- garrytan/gstack @ `be64b102975afe46f35dd27d3fe7c6908d7c9d5e`: [document-release/sections/audit-scope.md](https://github.com/garrytan/gstack/blob/be64b102975afe46f35dd27d3fe7c6908d7c9d5e/document-release/sections/audit-scope.md), GitHub 返回 blob `18da0168c1a1c847f9549fbc4d56ed520d39d050`。
- garrytan/gstack @ `be64b102975afe46f35dd27d3fe7c6908d7c9d5e`: [document-release/sections/release-body.md](https://github.com/garrytan/gstack/blob/be64b102975afe46f35dd27d3fe7c6908d7c9d5e/document-release/sections/release-body.md), GitHub 返回 blob `e44717527e5ca5b25257a591c77ad4035572ac83`。
- DeusData/codebase-memory-mcp @ `f0c9be19c5d74b84f418d807bfdce7b5d6a261ff`: [src/mcp/mcp.c](https://github.com/DeusData/codebase-memory-mcp/blob/f0c9be19c5d74b84f418d807bfdce7b5d6a261ff/src/mcp/mcp.c), GitHub 返回 blob `d3aa3bf3d77548a05f865e1f609a137d4d918501`。
- DeusData/codebase-memory-mcp @ `f0c9be19c5d74b84f418d807bfdce7b5d6a261ff`: [src/pipeline/pipeline_incremental.c](https://github.com/DeusData/codebase-memory-mcp/blob/f0c9be19c5d74b84f418d807bfdce7b5d6a261ff/src/pipeline/pipeline_incremental.c), GitHub 返回 blob `34668bf05e23fe8dedafdf0871fa0e8c647ab803`。

读取上游实际文件：gstack 的 ship-owned read-only/edit 分界、diff 与覆盖分析、CHANGELOG 保护；Codebase Memory v0.8.1 增量索引及 detect_changes 的实际 Git 命令（未完整覆盖 staged/new，AIB Git inventory 为权威）。复核既有 BMAD 上下文与 Graphify pin（0.9.114）。借鉴方法，未复制上游代码；历史来源记录中的 Graphify not_implemented 是当时状态，本候选增加本地 code-only 探测与分析，不声称完整生命周期或语义图谱。真实宿主、Provider、Token 实验 NOT_RUN。
