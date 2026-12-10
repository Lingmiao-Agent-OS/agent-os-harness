# 0011：正式研发文档治理、Feature 纵向归档与历史文档迁移

| 属性 | 内容 |
|---|---|
| 决策日期 | 2026-11-25 |
| 状态 | 第一阶段 PR #44 已合并；后续收敛方案已批准，轻量校验与变更收据已提交候选分支，验收按实施证据记录 |
| 决策依据 | 用户批准将正式研发文档按功能集中组织，并由 Doctor 发现旧框架文档、引导智能迁移 |
| 关联 | [ADR-0005](0005-skill-and-hook-simplification.md)、[ADR-0006](0006-aib-native-prototype-driven-workflow.md)、[ADR-0009](0009-runtime-storage-and-git-hygiene.md) |
| 当前事实基线 | 第一阶段合并 `eec74c583edab6c9db5c33dc90176501ea81f558`；收敛实施基于 main `f1d2e234f6e0dfb27736677679bd2ed24ae8db3e` |

## 背景与问题

ADR-0009 已统一当前 worktree 的本机过程数据及 Git 忽略规则，但正式研发文档仍按研发阶段分散在 `docs/discovery/`、`docs/refinements/`、`docs/features/`、`docs/tasks/`、`docs/acceptance/`、`docs/reviews/`、`docs/delivery/` 等默认目录中。一个 Feature 的生命周期资料不易集中查阅与恢复。

旧版 Superpowers 的 `docs/superpowers/specs/`、`docs/superpowers/plans/` 及其他版本实际采用的 specs/plans 路径、BMAD 和 OpenSpec 的历史产物可能仍存在于业务仓库。退役框架的运行入口不应恢复，但它们产生的有效项目知识不能随之被忽略或丢弃。

本决策补齐正式文档治理，不替代 ADR-0009 的本机数据边界，也不改变 ADR-0006 的原型、Feature Spec、Task DAG 和正式任务状态权威。

## 决策一：按业务对象组织正式成果

没有已批准项目文档约定时，采用以下默认结构；目录与文件按实际需要创建，不初始化空目录或强制每项产物都存在。

```text
docs/
  product/                          # 全局发现、产品简报、PRD、功能地图
  architecture/                     # 全局架构、MVP 基线
  decisions/                        # ADR
  prototypes/                       # 全局原型基线与视觉契约
  features/<feature-slug>/
    README.md                       # 轻量功能索引与来源引用
    discovery.md                    # 发现结论、设计与未决问题；必要时独立来源文件
    feature-boundary.md
    feature-spec.md
    tasks.md
    docs-impact.md
    acceptance/<run-id>/
      verification-report.md
      evidence.json
    reviews/<run-id>/
      review-report.md
      review.json
    delivery.md                     # 单次交付；多次交付按独立稳定 ID 保存
    delivery/<delivery-id>.md       # 多次交付时使用，不重复维护同一交付
  bugs/<bug-slug>/                   # 独立缺陷记录、诊断与关联证据
  api/
  operations/
```

- Feature 级发现、细化、规格、任务、验收、Review、交付在一个 Feature 目录内，通过稳定 featureRef 和源提交关联；slug 变更不得重建 ID。
- 原型源码采用项目可运行的原型路径；全局原型留在 prototypes 或既有设计目录，功能专属原型可就近保存或引用，避免复制全局契约。原型仍是表现与交互契约。
- 全局调研、产品蓝图、架构、MVP、跨 Feature 验收/Review/交付、独立 Bug 等按实际业务范围放在独立持久位置，通过索引和引用关联多个 Feature；不为满足目录形式复制文档。项目上下文、术语表、README、CHANGELOG、API 和运维文档保持既有权威位置。
- 每个 Feature 只维护一份权威 Feature Spec、一份权威 Task DAG；索引不是第二份规格或状态账本。每个交付 ID 只对应一份 canonical 记录，复审链保留历史。
- 已有明确、有效的项目文档约定优先。未经项目维护者批准，不重排已有权威文档；选择旧规范时各 Skill 必须沿同一约定读写，不生成第二套默认路径。新的默认规范不等于对所有历史项目强制迁移。
- 正式验收/Review 的精简报告、结构化记录及必要证据须可跨机器访问，允许持久 CI/PR artifact 或项目附件存储；原始日志、截图、trace、Provider 输出、研究草稿和会话数据仍按 ADR-0009 留在 `.aib-runtime/`。Plane / Agent-OS 持有正式任务状态，Octop Memory 保存经验，不替代 Git 中的正式契约。

## 决策二：Doctor 自动发现、智能引导，dev-doc 承担迁移

新增正式文档治理诊断，作为 `/aib:doctor` 默认诊断的一部分。对正式文档默认只读：自动发现旧框架目录、非标准组织、同功能分散产物、重复权威、失效引用及无法确定归属的文档，尊重项目约定。扫描仅限当前明确项目/worktree 的相关文档和引用，不跟随越界链接，不把用户自定义 docs 或所有历史材料一律判断为异常。

确定性扫描、路径/引用检查、文件清单与执行复检由 Doctor 提供；需要理解语义的分类、归属、合并与转换由宿主 Agent 驱动 `dev-doc` 完成，复用 `dev-discover`、`dev-spec`、`dev-tasks` 等原生能力及其现有校验器。不得恢复第三方框架作为运行依赖，也不增加默认 Hook。

发现需要整理时，以宿主支持的结构化交互给出选择：

1. 智能分析并迁移（推荐）：包含语义分类、计划预览、整体确认、执行和复检。
2. 仅生成迁移方案。
3. 仅整理当前仍有效的文档。
4. 保留现状，暂不处理。

Doctor 自动发现并引导，不要求用户逐文件确认；但执行前必须展示具体的整体迁移计划并取得确认。没有交互能力、没有批准或计划已过期时保持只读/明确阻塞，不能默认执行。非交互模式可明确请求 dry-run 或使用已确认且仍有效的计划。暂不处理不影响正常研发，也不把旧目录本身作为强制门禁。

ADR-0009 的 Doctor 默认自动维护本机数据 Git 忽略规则继续生效，`--read-only` 仍严格只读。正式文档诊断不扩大这一自动写权限，不能将 docs、specs 或 plans 整体加入忽略规则。

## 决策三：旧文档按语义迁移，不机械改名

| 来源 | 处理原则 |
|---|---|
| Superpowers specs（包括 docs/superpowers/specs） | 先判断是脑暴设计、全局设计、功能边界还是满足 AIB 契约的 Feature Spec；保留设计来源，只有证据充分才转换为 canonical Feature Spec |
| Superpowers plans（包括 docs/superpowers/plans） | 区分仍有效的任务规划、已完成历史和设计方案；有效计划经 dev-tasks 语义转换和 DAG 验证，历史不必重建任务 |
| 其他 docs/specs、docs/plans 等 | 识别实际项目约定和内容，不仅凭目录名判断来源或批量重命名 |
| BMAD PRD、Architecture、Epic、Story | 按全局产品/架构、Feature 边界与规格、任务或历史来源分类；不直接将 Epic/Story 数量等同于 Feature/Task 数量 |
| OpenSpec Specs / Changes | 识别有效行为规格和历史 Change；当前有效契约可经验证纳入 AIB，已完成历史 Change 保持可追溯，不再维护第二套规格权威 |
| ADR、Bug、验收、Review 等旧记录 | 归入对应业务对象或全局持久位置，保留原有证据身份与历史链 |

只从有证据的内容转换。旧 checkbox、文件名、旧框架完成标记不能证明当前实现、验收或正式任务状态。若原文不足，保存原始设计/计划、明确未知与待决事项，不能伪造需求、验收项、Task DAG、Review PASS 或交付记录。已被替代的文档标注 superseded、来源与替代路径；有价值的历史可归档到项目约定的持久位置，不擅自删除、隐藏或将全部原文复制一遍。

## 决策四：可审查、可恢复的迁移闭环

1. 确认项目根、worktree、Git revision、现有规范、文件归属和工作区变更；扫描文档内容、frontmatter、链接、配置及代码中的真实引用，识别稳定 ID、源版本与当前权威。
2. 生成 dry-run 迁移计划：源路径/哈希、分类与证据、目标路径、move/convert/link/archive/keep/manual 操作、冲突、受影响引用、需用户决定的问题、预计改动和回滚方式。临时清单及执行日志放 `.aib-runtime/` 的受管子目录；不创建第二套正式状态。
3. 用户整体确认后，校验计划仍匹配当前 revision、源文件与目标状态，禁止越界、符号链接逃逸、静默覆盖和破坏用户未提交修改。仅迁移已确认范围；不相关的工作区变更保留，涉及冲突的项阻断并报告。
4. 对纯移动优先使用 Git 可追踪的移动方式（例如 git mv；遵守项目暂存策略）；转换时保留原始语义、稳定 ID、来源及历史链，必要时保留原件为历史来源。修复内部相对链接、索引、文档和机器契约引用；不可修改外部引用的情况明确记录，必要时保留兼容指针。不得自动提交、推送或合并用户项目。
5. Doctor 复检文件完整性、链接、重复权威、契约格式、Feature/Task/验收关联、Review 历史链和工作区变更，调用现有只读校验器。提供实际变更摘要、未处理项、失败项、回滚清单；保留独立可验证的迁移报告。重复运行不产生无意义改动，不将历史证据重新标为当前验收通过。
6. 回滚基于本次精确文件变更和迁移清单，保留用户后来修改；有冲突时报告，不执行全局 reset/clean，不覆盖未提交内容。非 Git 项目也须保留原始内容及可恢复清单，不自动初始化 Git。

## 2026-11-25 补充决策：Doctor 轻量保障，不另建迁移引擎

用户确认将剩余能力收敛为 Doctor 增强，沿用 Agent 驱动、Git 原生操作与已有 dev-doc / dev-spec / dev-tasks 等能力，不新增 Skill、Hook、服务、依赖或正式状态账本。以下澄清优先于本 ADR 早期对事务/回滚/引用解析的宽泛表述。

- **实现轻量确定性校验**：Agent 语义分析、查找引用并准备实际预期字节。Doctor 通过 --doc-plan 严格 JSON 预检（项目根、Git HEAD、每个相对文件路径及前后 SHA-256，null 表示不存在）；整体批准后重新检查同一计划和原 token。绑定实际工作树、Git dir、分支、HEAD、相关文件/index 状态。拒绝覆盖、路径逃逸、符号链接、重复/重叠路径、忽略目标、相关脏文件、未知字段及过期计划。非 Git/无提交基线仅提供人工建议，不自动初始化 Git。
- **不开发事务执行器**：Doctor 的确认动作仅保存本机绑定收据；不移动、编辑或删除正式文件，不修改 Git index。Agent 使用现有工具和 Git 执行批准范围，按批次通过 --doc-progress 获取或记录实际前后哈希、index 与 pending/applied/unexpected 状态。失败停止分析，未完成不标 PASS。
- **不开发自动强制回滚**：使用批准收据、实际观察和 Git 基线给 Agent 提供精确回退范围；实际恢复前复检并确认，后续用户修改或冲突必须停止，不进行全局 reset/clean。不宣称跨文件原子性或崩溃自动恢复。
- **不开发万能引用解析器**：现有 Markdown 检查保留；任意文本、代码、配置及外部引用由 Agent 结合搜索、语义判断、实际 diff 和现有契约校验器处理，不能静默丢失引用或伪造完整覆盖。
- --doc-plan 预检与默认 --doc-progress 严格只读；确认只写 `.aib-runtime/document-migrations/` 的本机收据（实际 Git 忽略必须生效），不改正式文档。原 token 不是授权签名或锁，用户整体确认由 Doctor / dev-doc 交互保证。收据不含文件正文，不是任务状态；不引入新的全项目门禁。无法可靠确定预期字节时先整理方案，不执行不完整的变更计划。
- 校验 PASS 仅代表列出的文件/index 条件和哈希匹配，不证明完整迁移、语义正确或引用全部修复。真实 Feature 交付、历史迁移、用户拒绝/取消及三宿主交互和复检仍需验收；不将机器观察当作端到端证据。

## 实施范围与顺序

1. 统一正式文档路径解析/归属规则及兼容发现协议，区分新项目默认、已有项目约定、旧路径和跨 Feature 成果。同步 runtime-storage.md 的正式成果部分、decision-tree、路由契约及受影响的 13 个 dev-* Skill、模板、示例、校验器与测试；只在需要的 Skill 改写输出路径，不引入重复权威。保留已有合法路径引用的读取兼容。
2. Doctor 增加默认扫描、只读报告、迁移选项与确认入口，保持既有 Git hygiene、组件维护和宿主边界；明确只读、非交互、失败、重试和幂等语义。
3. dev-doc 保留历史文档分析与迁移模式；Doctor 增强轻量计划校验与变更收据，Agent + Git 执行、修复引用及按清单回退，复用原生 Feature/Task/Evidence/Review/Delivery 契约验证。
4. 使用新项目与真实脱敏旧项目 fixture 验证完整闭环，再在目标宿主验证实际交互和迁移；更新实施状态和相关文档。默认路径的实现按候选分支和验证证据区分；未升级的宿主继续使用其当前已安装版本，旧项目的合法路径继续受支持。

## 验收要求

- 新项目完成需求到交付的 Feature 主链时，正式产物按同一 Feature 聚合，无阶段式重复权威；全局/跨 Feature、独立 Bug 与既有自定义规范均有正向用例。
- 旧 Superpowers specs/plans、BMAD、OpenSpec、混合新旧路径、同名冲突、已完成与未知状态的样例按语义正确分类；无可靠证据时不编造契约。旧记录、原始内容、稳定 ID 和 Git 历史可追溯。
- Doctor 默认扫描不改正式文档；--read-only 不写入任何文件；拒绝/取消、无交互、计划变更、重复运行、越界/符号链接、脏工作区及中途失败均有测试。ADR-0009 的默认自动忽略维护不回归。
- 迁移前后检查有效相对引用、索引和机器契约，Review 复审链、持久证据及真实任务权威不受影响；旧绝对引用/外部链接无法自动修复的项如实报告。
- 测试含子目录启动、显式项目根、linked worktree、非 Git 项目和代表性平台；现有 13 个 dev-* 的路径读取、写入及原生交付验证回归通过。Claude Code / Codex / Cursor 的真实 Agent 诊断、确认、执行、复检单列验收，不以静态检查或模拟器替代。
- 回滚保留迁移前资料及迁移后用户修改；清单匹配、目标冲突和引用修复失败时均能安全停止、恢复或继续。

## 实施状态与回退

2026-11-25 PR #44 第一阶段已合并 main（`eec74c583edab6c9db5c33dc90176501ea81f558`），对应 [CI 45440698745](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/45440698745) 的 Node 20/22 核心、Context Mode Node 22/24 四项成功。已具备只读文档扫描、Agent 迁移流程、Feature 默认路径协议。真实宿主迁移未验收。

本轮按照补充决策实现 --doc-plan / --doc-progress、计划绑定及本机观察收据，更新 Doctor 命令、dev-doc 迁移规则、运行协议与 Git fixture。候选分支的 CI 证据以 PR 实际状态为准。独立事务引擎、自动强制回滚和万能引用解析器从待办移除（决策不建设，不是已实现）；实际 Agent 迁移、按清单回退和代表性 Feature 交付链仍需实机验证，语义验收 NOT_RUN。未在用户业务项目执行迁移。

迁移功能可停用并继续使用既有项目规范；已完成的迁移按本次清单及 Git 变更恢复，不回滚其他项目工作，不恢复退役框架的运行入口。
