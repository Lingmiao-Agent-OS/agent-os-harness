# 项目过程文件与 Git 边界

本协议落实 ADR-0009，适用于 AIB 原生 Skill、Hook、Doctor、handoff 和视觉伴侣。路径中的 `<project>` 是当前项目或 Git worktree 根，不能使用插件安装目录代替。

## 1. 统一项目根

- 显式 `AIB_PROJECT_ROOT` 优先，用于宿主指定项目或 monorepo 子项目。
- 未显式指定时，从事件 `cwd`、唯一工作区或命令启动目录定位当前 Git worktree 根；非 Git 项目才回退该目录。
- linked worktree 使用自己的目录，不回写主 worktree 的运行状态。多根工作区没有明确上下文时报告歧义，不猜项目。
- 通过 `scripts/lib/project-storage.mjs` 的 `resolveProjectRoot` 和 `runtimePath` 解析路径。不得各自拼接基于子目录的 `.aib-runtime`，不得新建 `.aib` 或 `.superpowers` 作为 AIB 输出根。
- 事件中的工具相对文件名仍以事件原始工作目录解释，不能因存储根上移而改变编辑目标。

## 2. 项目本机数据

以下文件均不提交 Git。目录只在需要时创建；不要求每个项目预建所有文件。

| 相对于项目根的路径 | 用途 | 写入者 |
|---|---|---|
| `.aib-runtime/checkpoint.json` | 机器可读的当前执行检查点 | `dev-build` 等执行流程 |
| `.aib-runtime/project-context.json` | 项目上下文引用与本机索引 | 需要恢复上下文的执行流程 |
| `.aib-runtime/state/CURRENT_STATE.md` | 可选的人类可读会话摘要、旧摘要导入 | 明确执行的会话整理或 Doctor 迁移；Hook 不生成或覆盖 |
| `.aib-runtime/stop-snapshots/` | 按会话隔离的停止快照 | Stop Hook |
| `.aib-runtime/precompact/` | 压缩前机械快照 | PreCompact Hook |
| `.aib-runtime/session-end/` | 会话结束记录 | SessionEnd Hook |
| `.aib-runtime/host-update.json` | Claude 宿主更新结果与重载前阻断标记；不提交 Git | SessionStart；仅 Claude 消费，加载目标版本或更高版本后清除 |
| `.aib-runtime/handoff/` | 会话交接报告和新索引 | `/aib:handoff` |
| `.aib-runtime/handoff/legacy/` | 只读导入的旧交接材料 | Doctor 显式迁移 |
| `.aib-runtime/brainstorm/<session>/` | 临时页面、交互事件、服务 PID/端口/token | visual companion |
| `.aib-runtime/discovery/<slug>/<run>/` | 固定研究计划、不可覆写来源/摘要、claim/验证事件与可重建状态投影 | `skills/dev-discover/scripts/discovery-run.mjs`；仅研究证据，不拥有任务状态 |
| `.aib-runtime/blueprint/<run>/` | 蓝图编制过程记忆、校验事件和临时决策草稿 | `dev-blueprint` |
| `.aib-runtime/evidence/<run>/` | 测试、浏览器、调试原始输出 | `dev-verify`、`dev-debug` |
| `.aib-runtime/reviews/<run>/` | 审阅运行记录、Provider 原始输出 | `dev-review` |
| `.aib-runtime/browser.json`、`router.log` | 组件操作结果、路由日志 | 对应操作入口 |
| `.lingmiao/` | App 本机配置、附件和日志 | 灵妙 App；Harness 仅负责诊断其 Git 忽略状态 |

ADR-0016：`.aib-runtime/project-context.json` 为 dev-doc/v2 可重建来源索引，绑定当前 worktree、HEAD、实际来源 SHA-256、scope inventory 和相关未提交文件指纹；正式 `project-context.md` 仍保留项目既有路径。索引不保存源码/正文，不作为正式任务状态。Graphify 本机 code-only 产物位于 `.aib-runtime/graphify/<run>/`，不提交 Git，不默认运行。候选冻结后的 `docAudit` 由已有 delivery record/持久 PR 或 CI 证据承载，不回写自身候选。

`checkpoint.json` 与可选 `CURRENT_STATE.md` 都不是第二套正式任务账本。不要为了路径统一强制维护两份内容相同的状态。Plane / Agent-OS 继续拥有正式 Feature、Bug 和 Task 状态。

研究恢复以当前 worktree 绑定的追加事件日志为依据。`resume` 校验来源哈希并重建派生的 `status.json` / `claims.jsonl`；`check` 只检查已存证据。`refresh` / `deepen` 延续同一研究来源链，不能覆写旧来源、把项目背景当外部事实，或重建第二套正式任务账本。视觉伴侣的选择事件按 screen 内容哈希追加保留，页面切换不得删除既有选择。

宿主会话日志通常位于宿主自己的用户级目录，不属于项目 Git 树。恢复只读扫描显式的 `AIB_SESSION_LOG_PATH(S)`、`AIB_SESSION_LOG_DIR(S)`，以及当前宿主或明确 `--host` 选择的默认日志目录。ADR-0021：只接受宿主记录的项目/worktree 和 session 元数据作为确认依据，目录名推断仅作候选线索，`--list` 不写文件。原始日志不复制、不改写，按有界字节分块解析，记录 `bytesRead`、`linesRead`、`malformedLines`、截断和完整来源摘要；异常/超限/未确认不能产生恢复 PASS。报告与最近 20 条索引沿用 `.aib-runtime/handoff/`，写锁和摘要校验保护重复恢复与并发编辑。已有 checkpoint 不覆盖；仅为空或初始化壳写入 `resume=review-required` 的作用域指针，绑定 project/worktree/HEAD/branch。日志事实和索引仅作接续线索，owning Skill 必须复检正式任务与证据；恢复 BLOCKED 不等于任务失败。

`.lingmiao` 保留 App 的目录协议，不挪进 `.aib-runtime`；两者统一遵守本机数据不入 Git 的规则。本协议不修改 App 的写入实现。

## 3. 正式成果

是否由 AI 生成，不决定是否进入版本管理。需要团队协作、追溯、交付的内容保存在项目既有文档目录。ADR-0011 采用 Feature 纵向归档默认规范。

先查调用方给出的已存在权威引用、项目明确约定、已存在的 Feature Spec/Task DAG 与稳定 featureRef。已有合法文档原位更新；不得因为新默认路径另建一份契约。只有已识别同一 Feature、没有既有约定和权威路径时，才使用 `docs/features/<feature-slug>/`。slug 根据已确认功能身份稳定选择，不从模糊主题、日期或同名目录猜身份。全局、跨 Feature、独立 Bug 等使用独立目录并通过引用关联。当前 Skill 依据此协议选择路径，未执行历史迁移不会改变已有项目约定。Doctor 的候选清单不替代语义判断。

没有既有约定时使用下列默认路径。

| 内容 | 默认位置 | Git 策略 |
|---|---|---|
| Feature Spec | `docs/features/<slug>/feature-spec.md` | 提交 |
| Feature 发现、细化及文档影响 | `docs/features/<slug>/discovery.md`（必要时附 `open-questions.md`、`brainstorm-design.md`）、`feature-boundary.md`、`docs-impact.md` | 提交 |
| Tasks DAG | `docs/features/<slug>/tasks.md` | 提交 |
| Bug Record 和诊断结论 | `docs/bugs/<slug>/bug-record.md`、`diagnosis-evidence.md` | 提交 |
| 全局发现、产品蓝图、架构、ADR、原型基线 | `docs/product/<slug>/`、`docs/architecture/`、`docs/decisions/`、`docs/prototypes/` 和原型源码 | 提交 |
| 正式验收报告和精简证据索引 | 单 Feature：`docs/features/<slug>/acceptance/<run>/`；全局/跨 Feature/独立 Bug：项目约定或 `docs/acceptance/<run>/`，或持久 CI/PR 证据位置 | 提交精简记录，或记录可访问的持久链接 |
| 用于交付的 Review Record 与复审链 | 单 Feature：`docs/features/<slug>/reviews/<run>/`；其他范围：项目约定或 `docs/reviews/<run>/`，或持久 CI/PR 证据位置 | 保存 `review.json`、报告及验证所需历史链 |
| 交付记录 | 单 Feature：`docs/features/<slug>/delivery.md` 或按稳定 delivery ID 的 `delivery/<id>.md`；独立 Bug/跨 Feature：`docs/delivery/<slug>.md` 或既有约定 | 提交 |
| 项目规则、构建配置、共享忽略策略 | `CLAUDE.md` / `AGENTS.md`、流水线配置、`.gitignore` | 按项目约定提交 |

调试的截图、trace、profile 和 stdout 默认写 `.aib-runtime/evidence/debug-<run>/`，不再默认写 `docs/bugs/<slug>/evidence/`。Bug Record 保留复现步骤、结果、源提交和必要证据索引。

本机 evidence/review 可供当前会话使用。进入团队交接或交付时，保存脱敏的精简报告、结构化证据/Review Record 及必要附件到持久位置；更新其中的相对路径和引用。不能把另一个机器无法访问的 `.aib-runtime` 路径当成已交付证据。大型原始附件使用 CI artifact 或项目约定的附件存储，明确保留期；不要求每次临时检查都新增 Git 文档。

### 正式文档诊断与迁移

默认 Doctor 诊断附带 `storage.documents`，`--check-docs --json` 可独立只读扫描候选。文件哈希和 snapshot 用于 Agent 分析与确认后复核，不是事务提交凭证。Doctor 的 --doc-plan（stdin 严格 JSON）预检、原 token 整体确认和 --doc-progress 复检只校验路径、工作树/HEAD/分支、前后 SHA-256、相关 Git 状态；确认仅记录 `.aib-runtime/document-migrations/<token>.json` 与独立 progress 收据，不提交 Git。需要实际忽略生效；预览及默认复检不写入。旧目录及可能分散/重复的文档、简单 Markdown 断链均为建议；扫描范围、限制、问题和未执行语义分类必须展示。只有用户确认具体迁移计划后，dev-doc 才通过宿主文件/Git 工具及现有校验器执行。不得凭路径自动移动、删除或忽略正式文档。独立事务迁移引擎、自动强制回滚、万能引用解析器明确不建设。语义、引用分析、执行和按清单回退由 Agent + Git 完成；机器复检为批准路径的观察，不是锁或全项目语义证明，真实宿主迁移验收另列。

## 4. Doctor 自动 Git 忽略

`/aib:doctor` 的默认 `--diagnose` 自动发现并维护 Git 根 `.gitignore` 中的 AIB 托管区。这个低影响修复不再逐次询问用户；报告列出实际修改。`--read-only` 保持完全只读，组件 `--check` 也不触发自动修复。

至少保护 `.aib-runtime/` 和 `.lingmiao/`，并保护项目本地 Octop 凭据/状态路径。显式子项目使用相对 Git 根的锚定模式；linked worktree 维护该 worktree 的文件。旧纯运行子目录按实际发现定向处理，不能新增整个 `.superpowers/`、任意 `CURRENT_STATE.md` 或 `docs/**` 的忽略规则。

Doctor 保留非托管规则、注释和换行风格，检查 Git 实际忽略结果；歧义标记、符号链接、冲突否定规则、并发修改和写入错误必须报告。非 Git 项目不初始化仓库。现有用户规则若过宽，也不由 Doctor 静默删除。

`.gitignore` 本身应提交。已经被 Git 跟踪的本机文件不会因忽略规则自动退出索引：Doctor 列出 `trackedPaths` 和取消跟踪建议，不自动执行 `git rm --cached`、`git add` 或提交。仓库维护者可在一次明确的清理中取消跟踪，保留本机文件。

## 5. 旧状态迁移

Doctor 诊断旧文件并展示迁移计划。`--migrate-runtime --confirm` 执行复制；不带确认仅展示计划，`--read-only` 不执行。

| 来源 | 新位置或处置 |
|---|---|
| `.superpowers/state/CURRENT_STATE.md` | 复制到 `.aib-runtime/state/CURRENT_STATE.md` |
| `.superpowers/handoff/` | 复制到 `.aib-runtime/handoff/legacy/`；旧索引不替换新 `handoff/index.json` |
| `.superpowers/state/KNOWN_FAILURES.md` | 保留原件，提示整理成项目长期知识文档或按既有记忆流程沉淀 |
| `.superpowers/state/LEARNING_BACKLOG.md` | 保留原件，提示人工判定长期知识与待办归属 |
| 项目根或任意自定义目录的 `CURRENT_STATE.md` | 尊重项目约定，不自动移动或忽略 |

迁移保留源文件，内容相同则幂等，目标不同则报告冲突且不覆盖；拒绝符号链接和越界路径。只处理当前明确项目根中的来源。历史 `.superpowers` 曾在多个 worktree 之间共享主 worktree 状态，因此不能静默跨 worktree 复制，更不能把旧摘要转换成新 worktree 的权威 checkpoint。

## 6. 用户级 Provider 数据

不把跨项目缓存复制进每个项目。继续使用既有 Provider/宿主目录和显式环境变量：

- AIB 规则记录、备份和 OCR 安装：`<hostRoot>/aib/`，或 `AIB_DATA_DIR`。
- Octop 队列、游标：`$XDG_STATE_HOME/octop-memory` 或 `~/.local/state/octop-memory`。
- Context Mode：其平台状态目录（Linux/macOS 默认 `~/.local/state/aib/context-mode`，或 `XDG_STATE_HOME`；Windows 使用 LocalAppData）。
- Codebase Memory：`~/.cache/codebase-memory-mcp`。
- Playwright 浏览器：其平台缓存或 `PLAYWRIGHT_BROWSERS_PATH`。

这些目录不属于项目 Git 树。若显式将 Provider 数据放进项目，应另行使用精确忽略规则；Doctor 不猜测或覆盖任意用户自定义数据目录。
