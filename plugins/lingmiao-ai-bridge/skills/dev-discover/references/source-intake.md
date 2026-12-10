# source intake

**Load trigger:** Read before ingesting meeting notes, research, a codebase or mixed inputs, or constructing source records.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### 来源记录格式

每个来源条目至少保存：

- `id`、原始路径或 URL、来源类型和来源名称
- 文件的 commit、内容 SHA、报告版本或页面读取日期
- 会议纪要的会议日期、说话人和时间戳，若原始材料提供
- 研究资料的发布者、发布日期、访问日期和原始链接
- 既有项目的仓库、`sourceCommit`、读取命令和文件路径
- 允许的许可证信息。缺少许可证时写 `license: not found`，不猜测授权

原始材料保持不变。新取得的原始材料保存在本机研究运行目录的 `sources/`，并在来源记录中保留原始 URL 和保存日期；已有项目正式来源文件保持原位。不能用对话记忆替代原始材料。进入团队交接时，正式结论保存必要的脱敏来源摘要和稳定版本链接，不能仅引用另一台电脑无法读取的 `.aib-runtime` 文件。

---

### 2. 按材料类型摄入

**模糊想法**

- 识别核心问题、目标用户、期望结果、边界和关键假设
- 用具体场景压测模糊词，例如区分 `user`、`buyer`、`payer` 和 `operator`
- 把候选方向和验证问题分开，不能把一个候选方案写成决定

**会议纪要或逐字稿**

- 保留原始材料和相对路径
- 把决策、承诺、条件、负责人和日期绑定到说话人、段落或时间戳
- 记录被撤回或修正的内容及最终状态
- 把未听清、说话人不明和互相矛盾的地方列入 `open-questions.md` 或来源不确定项
- 提案、意愿或“可以做”不能升级为已决定事项

**研究资料**

- 先判断研究服务的决策和研究类型，例如 market、domain、technical、competitive、user-voice 或 academic-lit，并选择 `draft`、`process`、`run`、`codebase`、`refresh` 或 `deepen` 模式
- 优先使用拥有事实的第一方来源、官方文档、标准、源代码或论文。运行研究时先写 `plan.md`，再按来源批次写入 `sources/` 和 `digests/`
- 每个结论写发布者、发布日期、访问日期和具体位置。数字、时间和比较必须有来源，并在 `claims.jsonl` 中绑定 `sourceRefs`
- 研究不足、证据过期、来源冲突和未覆盖范围要作为发现记录。不能用训练数据补齐缺口
- 把资料中的事实、报告作者主张、研究者推断和本技能的判断分开。对每个 claim 记录 `observed`、`reported`、`inferred` 或 `unknown`
- `process` 模式保留原始报告并做二次复核；`run` 模式保留每个来源的读取结果和失败原因；`codebase` 模式必须绑定 source commit

**既有项目**

- 记录仓库和 `sourceCommit`，先读 README、构建和测试入口、目录边界、配置与已有 Glossary 或 ADR
- 用代码、配置、测试和 Git 历史交叉检查用户说法，列出实际观察与未找到的内容
- 填充 `implementationState` 为 `greenfield`、`brownfield` 或 `hybrid`
- 填充 `knowledgeState` 为 `known`、`partial` 或 `unknown`
- 祖传项目若处于 `brownfield + unknown`，在 `next` 中优先建议 `dev-doc` 的 `context` 模式。不要在发现阶段臆造架构、迁移计划或代码修改
- 代码库研究只回答有边界的事实问题。超出范围的问题进入 `open-questions.md`

**混合材料**

先分别建立来源和事实，再合并主题。不同来源的冲突必须并列呈现并建立问题，不能通过措辞抹平冲突。
