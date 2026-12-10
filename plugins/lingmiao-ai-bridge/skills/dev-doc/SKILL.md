---
name: dev-doc
description: 识别和维护项目上下文，按需更新 Glossary、README、CHANGELOG、ADR、API 与运维文档，并在发布前检查文档与代码的一致性；按 ADR-0011 诊断、分类和迁移历史研发文档。
metadata:
  contract: dev-doc/v2
  modes: context, maintain, publish, migrate
  outputs: project-context-pack, docs-impact, doc-change, doc-release-report, context-pack, doc-audit, document-migration-plan
  statusAuthority: Plane/Agent-OS
---

<!-- aib-routing-start -->
> **[aib]** 跨生命周期的项目理解、文档维护和文档发布入口。
> 四种模式为 `context`、`maintain`、`publish`、`migrate`。
> 完整作业规范：`${CLAUDE_PLUGIN_ROOT}/protocols/decision-tree.md`
<!-- aib-routing-end -->

# dev-doc

`dev-doc` 处理项目上下文、文档维护和文档发布。它既服务于新项目，也服务于需要接手的祖传项目。它以代码、配置、测试、Git 历史和已有文档为事实来源，保留事实、报告、推断和未知的区别。

它不生成 Feature Spec、Task DAG、代码实现或第二套任务状态。正式任务和 Bug 状态仍由 Plane / Agent-OS 管理。Feature 与 Task 的 `docsImpact` 由下游流程决定，`dev-doc` 根据引用和变更范围维护文档。

历史迁移由 migrate 模式协调；Feature Spec 和 Task DAG 的语义转换必须交由对应原生技能验证，不另建权威。

## Interaction and reference loading

Follow [requirement-clarification.md](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Use natural conversation for open questions; for a real decision, mandatory input or approval, ask one question at a time via the actual host AskUserQuestion or verified equivalent (2–4 meaningful options, recommendation/reason, Other); disclose missing host capability. Routine authorized work needs no repeated approval. Never fake approval or reopen settled decisions without new evidence. Visual Companion is optional when visual explanation improves a decision, with separate consent before launch; it is neither execution evidence nor approval. Retain decision pointers in the existing checkpoint/handoff or canonical artifact, not another ledger.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, the current authoritative contracts, approval or evidence.

## 契约

新调用使用 `dev-doc/v2` 的本机来源索引和候选审计；历史 `dev-doc/v1` 正式 Markdown 可读，原有正文与语义权威继续保留。调用方必须明确模式。未指定模式时，根据请求和项目状态选择一个模式并记录选择理由。

### 模式

| 模式 | 适用范围 | 主要产出 |
| --- | --- | --- |
| `context` | 需要理解新项目、棕地项目或混合项目，或项目上下文已明显过时 | `project-context.md`、可选 `GLOSSARY.md`、分析证据索引 |
| `maintain` | 用户可见行为、API、部署、运行方式、安全或关键架构发生变化 | README、CHANGELOG、ADR、API、运维文档中的最小变更，及文档影响记录 |
| `publish` | 发布前检查文档、版本和引用一致性 | `doc-release-report.md` / docAudit，只读报告；必要修改返回 maintain |
| `migrate` | Doctor 发现旧框架文档、分散的 Feature 产物或用户明确要求整理 | 只读迁移计划；整体确认后按范围迁移并复检、记录精确变更及回滚清单 |

`context` 判断两个维度：

- `implementationState`：`greenfield`、`brownfield` 或 `hybrid`
- `knowledgeState`：`known`、`partial` 或 `unknown`

祖传项目通常为 `brownfield + unknown`。不要把既有代码扫描结果写成未经确认的产品意图，也不要为了填满模板臆造架构。

### 输入

调用可以提供一种或多种输入：

- 项目路径、仓库 URL、source commit、分支或工作树
- 用户说明、会议纪要、Feature、Bug、Task、原型版本和批准记录
- 现有 README、CHANGELOG、ADR、API、运维手册、Glossary、CLAUDE.md 或 AGENTS.md
- 构建与测试配置、CI 配置、部署文件、环境变量模板和脚本
- Graphify 或 Codebase Memory 的查询结果及来源句柄
- 文档影响声明、版本号、发布目标和变更范围

没有给出项目路径时使用当前工作树。无法识别工作树、来源 commit 或文档目标时记录为 `unknown`，只在该缺口会改变写入范围时提出一个关键问题。

### 输出契约

context 的正式 project-context.md 保留 contextRef、contractVersion、createdAt、sourceCommit、implementationState、knowledgeState、sourceRefs、verificationStatus；正文覆盖范围/状态、入口/边界、运行/验证矩阵、术语、风险、记忆/图谱引用、开放问题/交接及验证。maintain 维护 docs-impact.md，保留 docsImpact 枚举 none/readme/changelog/adr/api/ops/security、理由、路径、关联 Feature/Bug/Task、source commit、验证与未完成项。publish 输出 doc-release-report.md / docAudit，覆盖目标/范围、各文档、链接、命令/版本、阻塞与实际验证状态。新调用遵守下方 ADR-0016 v2；历史 v1 可读，不另造权威。读 [文档格式](references/document-shapes.md) 查看字段/旧版示例。
## 工作流程

### 1. 建立范围和事实边界

先读取用户明确点名的文件、项目入口和现有文档，再读取构建、测试、CI、部署配置。用代码和配置核对用户对项目的描述。所有事实标记为：

- `observed`：本次读取直接看到
- `reported`：用户、会议或文档作者提出但尚未独立验证
- `inferred`：根据已列来源推导，必须说明依据
- `unknown`：当前材料无法回答

记录 `sourceRefs`。代码库研究固定到 `sourceCommit`。不使用对话记忆替代源文件，不把训练数据当作项目事实。

### 2. `context` 模式

1. 识别 greenfield、brownfield 或 hybrid，以及 known、partial 或 unknown。
2. 扫描 README、许可证、构建和测试入口、CI、部署文件、环境模板、模块边界、已有 Glossary、ADR 和规则文件。
3. 记录可以在代码中直接观察到的入口和边界，不复制目录树和能从配置直接读出的普通事实。
4. 对棕地项目，先保留当前行为和实际依赖，再列出意图缺口。既有项目上下文不能覆盖用户级 P0 或项目批准的决策。
   刷新既有上下文时，在本次 `docs-impact.md` 或已有差异记录中逐项说明保留、改写、迁移、自动化或删除及证据。不得因“近期没出错”或“仓库别处可找到”删除政策与已验证的陷阱；迁移必须给出目标及实际加载触发点，自动化替代必须已经有能阻止同类错误的检查。它只是此次文档差异说明，不维护另一套任务状态。
5. Codebase Memory 用于高频结构查询。只有项目规模、复杂度或需要全图可视化足以证明时，才通过 Doctor 按需调用 Graphify。
   Doctor 支持固定版本可用性检查和明确授权的 local code-only 分析；安装/升级与语义模型、聚类报告仍不由该适配器执行。不能因已登记或版本探测成功声称图谱已生成。失败写 `BLOCKED`，退回原生研究。
6. 把 Graphify 输出视为可追溯分析产物，记录图谱路径、报告路径、来源 commit、生成时间和最后验证时间。不要把 Graphify 变成第二套代码记忆，也不要注册 AIB 核心 Hook。
7. 生成最小、可恢复的 `project-context.md`。Glossary 只收录项目特有且已确认的术语。候选词、冲突词和未确认定义写入开放问题。
8. 给出下一入口建议，不自动启动 `dev-discover`、`dev-mvp` 或 Feature 主链。

项目上下文文件必须遵守最小化原则。只写无法从仓库廉价推导、会阻止重复错误、属于跨组件规则、组织政策、非默认约定、已证实陷阱、运行时限制、入口和指向性提示的内容。不要把目录树、技术栈清单、代码摘要、快速变化的事实或愿望写入常驻规则。

### 3. `maintain` 模式

1. 根据变更范围计算 `docsImpact`，不因代码修改本身自动改文档。
2. 读取现有 README、CHANGELOG、ADR、API 和运维文档，尊重项目既有命名和格式。
3. README 维护公共使用、安装、配置和 API 入门。CHANGELOG 记录用户可见行为、修复、破坏性变化和版本记录。ADR 记录不可逆或关键架构决策、理由、被拒选项和后果。API 文档维护真实接口、错误、认证、权限和版本。运维文档维护部署、迁移、健康检查、回滚和依赖。
4. 只写当前代码、配置和批准决策能支持的内容。实现状态、假设、风险和未决事项必须显式标记。
5. 每项更新回链 Feature / Bug / Task、源 commit、API 或配置路径和验证证据。文档影响记录不创建新的任务状态。
6. 用户级规则、AIB 路由、Hook、Feature Spec 和 Task DAG 的权威内容由各自入口维护。文档技能只维护引用和同步说明，不覆盖其权威源。
7. 完成文档链接、代码块、命令、版本、API schema 和示例的静态检查。需要真实服务、浏览器或部署环境时，状态写 `NOT_RUN` 或 `BLOCKED`。

### 4. `publish` 模式

1. 从当前 commit、版本、Feature / Bug / Task 引用和 docsImpact 清单建立发布范围。
2. 检查公共行为是否有 README 或 CHANGELOG 说明，架构变化是否有 ADR，接口变化是否有 API 文档，部署变化是否有运维说明，安全变化是否有安全文档或记录。
3. 检查文档中的路径、命令、版本、环境变量、链接、API 示例和 schema 是否仍存在。对跨仓库链接记录读取日期和验证状态。
4. 检查 CHANGELOG 的版本顺序、破坏性变化、迁移步骤和用户可见范围。检查 ADR 索引和引用是否可达。
5. 检查 README、配置、代码和测试是否相互矛盾。发现矛盾时保留现状，记录阻塞，不用猜测补齐。
6. 输出 `doc-release-report.md`，列出 PASS、FAIL、SKIPPED、NOT_RUN 和 BLOCKED。发布不因文档缺口自动修改代码，不执行未确认的发布或外部发送。

## 5. `migrate` 模式：ADR-0011 历史文档治理

执行前读 [历史迁移](references/historical-migration.md)。Agent/Git 执行，Doctor 只扫描、校验计划、观察字节与 index。先 Doctor --check-docs --json；按实际语义、引用、稳定 ID 归类，现有合法 Feature Spec/DAG 与项目约定优先。Superpowers/BMAD/OpenSpec 路径或旧 checkbox 不证明实现/正式状态。缺证据保留原件。dry-run 不写项目：明确项目/worktree、HEAD、snapshot、源目标哈希、操作、引用（含代码/配置/外部）、冲突、工作区与回退；Doctor --doc-plan --json 验证精确变更 plan 和 approvalToken。

具体计划一次整体批准，Doctor --doc-plan --confirm --approval=<原 token> --json 必须 PASS 且有收据；过期、相关 dirty/index/HEAD 漂移、未知字节、非 Git 或无可靠回退基线停止重计划，不偷偷换 token。收据不等于用户授权。按批准清单 Git 原生迁移，语义转换交 dev-spec/dev-tasks，不导入旧完成状态。实际字节不符立即停止。Doctor --doc-progress=<token> 及 --confirm 仅观察进度；pending NOT_RUN、unexpected/冲突 BLOCKED。复检 --check-docs、Git staged/unstaged/new、原文、ID、唯一权威、链接及原生契约；保留完整证据与复审链。回退先复核并按确认的精确文件清单操作，不全局 reset/clean、自动提交/推送、覆盖用户修改或删除历史。字节 PASS 不代表语义/全引用/实际宿主验收。
## 文档与项目上下文的边界

- `dev-discover` 负责想做什么、为什么、对谁、证据和开放问题。
- `dev-prototype` 负责页面、视觉、交互和可复现原型。
- `dev-blueprint` 负责产品简报、PRD、功能地图和总体架构。
- `dev-mvp` 负责后端基础、数据、接口、配置和第一条真实闭环。
- `dev-refine` 和 `dev-spec` 负责 Feature 业务边界与唯一权威 Feature Spec。
- `dev-tasks` 负责唯一权威轻量 Task DAG。
- `dev-build` 负责代码、测试和 commit。
- `dev-verify` 负责测试、浏览器、联调和证据。
- `dev-ship` 负责发布、Smoke Test 和交付记录。
- `dev-debug` 负责 Bug Record 和根因诊断。
- `dev-doc` 负责项目上下文、Glossary、README、CHANGELOG、ADR、API 和运维文档。

`dev-doc` 不创建 Feature、Bug 或 Task 状态，也不把 Graphify、文档报告或上下文包伪装成正式任务记录。旧 BMAD、Superpowers、OpenSpec、gstack 名称只能出现在来源或迁移记录中，不能成为当前路由或前置条件。

## ADR-0016 自适应运行契约（优先于较早的 v1 输出示例）

### Context：按需建立与增量刷新

setup/adopt/refresh/record/audit 不新增路由。先 P0/正式权威与实际 worktree；简单任务按需读取，不全仓扫描。复用 .aib-runtime/project-context.json 只存指纹/scope；validate-project-context.mjs inspect --scope <module> 获取 missing/current/partial_stale/stale/unknown 和 selectedRefs/refreshScopes；旧 v1、非 Git、失败、重写不假称 current。snapshot --file <request.json> 绑定正式 contextPath、核心政策/ADR、模块 watchScopes、实际 inventory/dirty 指纹；完整读验后 Agent 原子更新已忽略的 runtime，保留其他会话。L0 1000–2000 token 软预算不截断规则，L1 当前 Feature/Bug/模块，L2 按需 Provider，L3 复杂棕地。staged/unstaged/new/rename/delete/branch/worktree 重查，Provider 过时回源。

Graphify：先 Doctor --component=graphify --check --json，确需复杂分析且明确授权才 --component=graphify --analyze --confirm --json；干净 Git、忽略 runtime、固定 local code-only/no-cluster，记录实际 graphPath/graphDigest/sourceCommit。语义图谱、成本、外传单独授权；不自动安装/watch/Hook。读 [上下文刷新](references/context-refresh.md) 后执行 snapshot 或 Graphify。
### Maintain：风险自适应影响明细与漂移

读 [候选文档审计](references/candidate-doc-audit.md) 后处理 v2 impact/audit。真实 Git commit/range/staged/unstaged/nonignored new paths 优先；Codebase Memory 仅补充。quick/standard/deep；六类 readme/changelog/adr/api/ops/security 各列 required/none/deferred、理由、owner、路径、证据、状态，保留旧 docsImpact 主类。none 也复核。生成内容只改权威源；原型/Spec/ADR 与代码冲突先报告，关键变更交 owner，不以实现覆盖批准契约。Ship 拥有版本/标签/远程动作。Verify/Review 用候选绑定 PASS evidenceId、docCoverage.categories 与 docCoverage.paths，不把主观判断当执行。

### Publish：候选绑定只读审计

冻结前编辑；冻结后只读，必要修改返回 maintain，重新冻结 Verify/Review，不套旧 PASS。validate-doc-impact.mjs inventory / digest 从候选真实 Git bytes 和 merge-base range 取全路径（rename 两端）、SHA-256；docAudit 内嵌现有 canonical delivery record，绑定 candidateId/baseSha/candidateSha/diffDigest/inventoryDigest、context/depth/paths/reviewed digests/impacts/findings。required 需 PASS、真实审阅及同候选证据；none SKIPPED；仅低风险债务 deferred/SKIPPED 有 owner/后续证据。运行 validate-doc-impact.mjs check --file <delivery.json>，Ship 再 validate-delivery；新 v2 PASS 必须有审计，历史 v1 可读。持久化收据不改变候选 SHA，未查/缺证据/关键漂移 BLOCKED。无 Git/PR/版本/部署写入；Graphify/Octop 可选失效不阻断普通研发。
### 经验与恢复

- 复用 ADR-0015 的 Octop 显式保存入口 `providers/octop-memory/save.mjs --cwd <project>`；筛选已验证、可复用、脱敏经验，项目优先，记录摘要指纹和可观察回执，不上传完整文档/源码/日志；不在未确认结果时盲重试，不把记忆作为发布门禁。
- Handoff 仅恢复当前 worktree 的 contextRef、docs-impact/docAudit 和阶段指针；先复检来源，再恢复未完成步骤。正式任务仍由 Plane / Agent-OS 管理。

## 写入和确认边界

- `context` 可以读取项目并准备草案。写入 `project-context.md`、Glossary 或项目文档前，显示作用域和差异，按宿主交互要求取得用户确认。
- `maintain` 只写请求范围内且有来源支持的文件。外部发布、版本标签、部署和不可逆迁移需要显式确认。
- `publish` 默认只读，发现问题后生成报告。它不静默改 README、CHANGELOG、ADR、API 或运维文件。
- 不修改用户级 P0 托管区块，不写默认 AIB Hook，不删除第三方规则或 Hook。规则迁移和组件安装由 `/aib:doctor` 负责。
- 不把完整会话、图谱或上游文档全文复制到项目上下文。只保存引用、摘要和可复核的事实。

## 验证清单

### `context`

- `project-context.md` 的 frontmatter 字段齐全且枚举合法。
- `sourceCommit`、项目路径和读取时间存在，无法取得时明确写 `NO_VCS` 或 `unknown`。
- 入口、边界、矩阵、术语、风险和未知项均有 `sourceRefs`。
- Graphify 只有在 Doctor 明确启用且复杂棕地理由成立时出现，且记录输出路径、版本和验证时间。
- 常驻上下文没有复制可直接从代码或配置获得的目录树、普通技术栈或快速变化内容。

### `maintain`

- 文档变更与 docsImpact、Feature / Bug / Task 引用一致。
- README、CHANGELOG、ADR、API 和运维变更有来源、路径和验证证据。
- 链接、命令、代码块和示例通过静态检查，无法执行的检查明确标记。
- 未创建第二份 Feature Spec、Task DAG 或任务状态。

### `migrate`

- 计划包含源哈希、目标、引用、稳定 ID、冲突与回滚；确认前不写，确认后再次核对。
- 旧内容、用户变更和唯一权威保留；不存在未批准的覆盖、删除或提交。
- 实际迁移、复检和回滚能力按证据分开报告。

### `publish`

- `doc-release-report.md` 覆盖所有受影响文档类别和发布阻塞。
- 文档与代码、配置、测试和版本信息一致。
- 每项证据使用 `PASS`、`FAIL`、`SKIPPED`、`NOT_RUN` 或 `BLOCKED`。
- 没有把文档报告当作发布成功证明，真实部署或 Smoke Test 未执行时明确记录。

## 验证状态

Skill 实现本身的来源、格式和边界验证记录在同目录 `source-record.md`。执行模式和实际项目验证结果由每次调用写入对应产物，不由此文件预先声称完成。
