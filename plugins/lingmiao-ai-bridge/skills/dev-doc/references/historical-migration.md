# historical migration

**Load trigger:** Read before Doctor migration plan, approval, execution, progress observation or rollback.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

## 5. `migrate` 模式：ADR-0011 历史文档治理

这是 Agent 驱动的迁移流程，不是独立的自动批量重命名程序。

### 分析与 dry-run（无写入）

1. 通过 Doctor `--check-docs --json` 取得当前项目根、revision、snapshot、文件哈希和候选。读取用户明确约定、现有文档、实际 featureRef、Git 历史以及代码/配置中的引用。扫描为有限范围，遇到 BLOCKED、未知或不完整范围先报告、缩小安全范围或停止；不能把路径推断当语义事实。优先保留既有项目正式规范。
2. 按语义划分全局产品/架构/原型、功能级发现/设计、边界、唯一 Feature Spec、唯一 Task DAG、历史来源、缺陷、验收/复审/交付等。Superpowers specs 可能是脑暴设计，plans 可能已完成或已失效；BMAD Epic/Story、OpenSpec Changes 不机械映射。目录名和 checkbox 不能证明当前实现或正式任务状态。缺证据时保留原件、标记待决，禁止补造契约。
3. 对没有既有文档约定且明确选择 ADR-0011 目标布局的项目，Feature 资料归入 `docs/features/<feature-slug>/`（discovery.md、feature-boundary.md、feature-spec.md、tasks.md、docs-impact.md、acceptance/、reviews/、delivery.md 或多次交付子目录）。全局产品、架构、ADR、原型、独立 Bug 和跨 Feature 证据单独保存。现有合法 Feature Spec/Task DAG 引用始终优先。遵循 runtime-storage.md 的正式文档路径优先规则；现有项目仍须按实际约定和引用判断，不宣称已迁移。
4. 在对话中给出 dry-run 清单：当前项目/worktree、HEAD、扫描 snapshot、源路径及 SHA-256、语义归属、目标、操作、稳定 ID、受影响引用、未解决冲突、工作区状态、预期改动、回退措施。先搜索 Markdown 之外的代码、配置、机器契约、CI/PR 和索引引用；未知外部引用报告，不尝试万能解析器。对已确定的每份迁移和引用文件准备准确的预期字节（可在内存/临时非项目位置计算，不改正式文件）；生成 Doctor 严格 JSON plan（schemaVersion=1、projectRoot、revision、changes: path/before/after；前后为 SHA-256 或 null）。纯移动拆为源删除及目标新增，所有引用改动均列入。调用 Doctor --doc-plan --json 从 stdin 读入计划，展示校验结果及 approvalToken。仅方案时不写项目文件，不获取迁移确认。
 
### 整体确认与执行

5. 取得针对预检通过的**具体计划**的一次整体批准。通过 Doctor --doc-plan --confirm --approval=<原 token> --json 重读同一 JSON，只有返回 PASS 且存在批准收据才执行。计划绑定项目/worktree、HEAD/分支、源/目标哈希及 Git index/相关工作区，任何过期批准或相关冲突均重新计划与确认，禁止偷偷生成新 token 继续。非 Git、无可靠回退基线、未知预期字节或未通过检查的项目只做建议或要求先解决问题。该命令不搬文件，只保存本机收据；不得把收据当成用户授权签名。
6. Agent 使用 Git 原生操作执行已批准范围。纯移动优先 git mv（遵循项目暂存约定），逐项检查；无语义改变时保持原字节。语义转换交由 dev-spec / dev-tasks 生成或校验契约，历史来源可保留并标记 superseded；只在有证据时转换，不从旧计划导入完成状态。执行中如发现实际生成内容与预期字节不同，停止并重新预览确认；不为了使哈希匹配而丢弃用户修改。不自动提交、推送、删除历史或修改无关文件。
7. 修复确认范围内的相对链接、文档索引、机器引用和必要的代码/配置引用；保存审查/验收证据身份、候选 SHA 和复审链。无法安全更新的外部引用标记未处理。调用 Doctor --doc-progress=<token> 观察实际变更；按批次或失败后使用 --confirm 保存本机观察收据（不是执行命令）。pending、applied、unexpected 反映实际字节与 index；部分进度 NOT_RUN，冲突 BLOCKED，未列入的改动不在机械校验范围内。需要正式契约验证时调用现有 validate-feature、validate-task-dag、validate-evidence、validate-review、validate-delivery 脚本，依据实际参数和源文件，不自行猜测 PASS。
8. 重新运行 Doctor --doc-progress=<token> --confirm --json 及 --check-docs，检查实际 Git diff（包括 staged、unstaged 和新文件）、原文完整性、稳定 ID、唯一权威、链接与引用、原生校验器结果。列出已完成、未完成、冲突、实际状态与回退范围；保存必要迁移报告与 .aib-runtime 收据（不复制凭据）。回退仍由 Agent 和 Git 原生工具按确认后的精确文件清单执行，先复检实际内容与 index；后续用户修改、HEAD/工作树变化或 unexpected 必须停止并分析，不使用全局 reset/clean，不自动回滚。恢复后再次观察，禁止将 pending 当作已经验证的回滚成功。重复运行只处理尚未处理的项，保留其他工作。

### 验收边界

Doctor 提供确定性只读候选扫描、计划校验和本机进度观察；不是文档事务执行器、并发锁、权限沙箱或引用语义解析器。迁移和回退由宿主 Agent 与 Git 完成。字节级 PASS 不代表全项目引用、语义或交付验收 PASS；真实三宿主执行另列 NOT_RUN/BLOCKED。
