---
name: doctor
description: 诊断与修复运行环境、自动维护本机文件 Git 忽略、迁移旧状态、诊断正式研发文档并引导智能整理，以及管理升级和可选组件
category: Maintenance
tags: [doctor, repair, upgrade, providers]
---

调用 `/aib:doctor`。Doctor 是 AIB 的统一维护入口。默认诊断会自动维护项目的本机文件 Git 忽略规则，再向用户展示可执行的安装、修复、旧状态迁移和升级选项。自动忽略不需要用户重复确认；严格只读检查使用 `--diagnose --read-only`。

## 交互流程

1. 先读取用户传入的动作和选项。没有指定维护动作时，从宿主提供的插件根目录执行 `node "<plugin-root>/scripts/doctor.mjs" --diagnose --json`。用户指定 `--read-only` 时执行 `--diagnose --read-only --json`；指定组件检查、--check-docs 或迁移预览时直接使用对应参数。不能在这些只读请求之前先运行会自动写入忽略规则的默认诊断。
2. 读取诊断结果中的 `verificationStatus`、`checks`、`components`、`baseline`、`storage`（含 `storage.documents`）和宿主更新信息。先说明 `storage.gitignore.changed`、实际修改的 `.gitignore` 路径和规则；不要把已执行的自动维护误报为只读检查。
3. 将结果按用户可执行的动作归纳。每个动作必须包含当前状态、原因、目标版本或组件版本、执行范围、是否需要重启和失败后的恢复方式。
4. 只要存在可执行的安装、修复、旧状态迁移、正式文档整理或 Harness 更新，就立即调用 `AskUserQuestion`，不要只输出一段等待用户再次输入的文字。已经完成的忽略规则维护只报告结果。
5. 选项至少包含以下几类，按实际诊断结果裁剪：

   - 安装或修复全部已发现的必要组件
   - 只安装或修复指定组件
   - 升级 AIB Harness
   - 同时安装组件并升级 Harness
   - 复制旧版本的会话状态到统一目录
   - 整理旧版研发文档（单独确认迁移方案，不并入组件全部修复）
   - 查看详情
   - 暂时跳过

动作与诊断字段必须一一对应，不能只显示一个笼统的“组件未就绪”提示：

- components.context-mode.status 为 NOT_READY、MISSING_DEPENDENCY 或 BLOCKED 时，显示“修复 Context Mode”，执行 --component=context-mode --repair --confirm。
- components.browser.status 为 BLOCKED、NOT_READY 或缺少 packageInstall 时，显示“安装 Playwright 浏览器”，完整展示 installPlan.bootstrap（如 npm install -g @playwright/cli@latest）和 primary（如 playwright-cli install-browser chromium；Linux/容器追加 --with-deps）。
- components.cnb-cli.status 为 BLOCKED 或 NOT_READY 时，显示“安装或修复 CNB CLI”，使用诊断返回的 plan 或 fix。
- `components.claude-hud.status` 为 `SETUP_REQUIRED` 时，在 Claude Code 显示“启用/迁移内置 Claude HUD”。展示该组件的 `version`、`plan.scope`、`plan.diff`、`plan.preserve`、`plan.restart` 和 `plan.rollback`，单独确认后执行 `plan.command`。不要把此用户级 `statusLine` 写入并入“全部修复”的笼统批准。它随 AIB 分发和升级；不安装独立插件、不覆盖第三方 `statusLine`。如果 `reason` 为 `HUD_NODE_TOO_OLD`，用已安装的 Node.js 22.18+ 复查，不自动安装 Node。
- hostUpdate.status 为 AVAILABLE 时，显示“升级 AIB Harness”，使用 upgradeCommand，升级后重启宿主并重新诊断。
- 同时存在多个动作时，必须提供“全部修复”和逐项操作，不能只显示推荐项。

6. 用户确认后，先展示即将执行的命令、作用域和保留项，再调用对应的独立 Node CLI。组件写操作必须使用 `--confirm`。升级操作必须使用宿主的插件管理器，不覆盖当前正在运行的插件目录。
7. 用户选择“仅重置 AIB settings.json”时执行 `--reset-settings`；只处理可证明归 AIB 的 `enabledPlugins` 项和 AIB HUD `statusLine`，保留第三方字段、Hooks、凭证和权限。选择“仅重置 AIB Hooks”时执行 `--reset-hooks`；只移除命令路径可证明属于 AIB 的 dispatcher 注册，第三方或来源不明的 Hook 保持不动。两类操作都必须先展示 `scope`、脱敏 diff、保留项、私有备份和重启要求，再使用 `--confirm`。
8. 每个动作完成后重新运行诊断，把结果标记为 `PASS`、`FAIL`、`BLOCKED` 或 `NOT_RUN`。失败时保留原状态和明确的修复命令。
9. 如果用户选择跳过，记录本次会话中跳过的组件和原因，继续返回其余诊断结果。settings/hooks reset 产生的 `backupId` 只能通过对应的 `--restore-settings` 或 `--restore-hooks --backup-id=<id>` 恢复；文件在重置后发生并发编辑时，恢复必须阻断。

## 宿主 settings 与 Hooks 分层重置

Doctor 不删除整份宿主设置，也不覆盖整个 Hooks 配置。分层操作只在 Claude settings 结构已被安全识别、且 AIB 归属能够证明时执行；Codex 和 Cursor 的原生设置格式尚未完成统一生命周期验收，返回 `NOT_RUN`，不猜测写入路径。

- `--reset-settings` 只处理可识别的 AIB `enabledPlugins` 条目和 AIB HUD `statusLine`；第三方设置、Hooks、凭证、权限以及未知状态栏命令保持原样。
- `--reset-hooks` 只处理命令路径指向当前 AIB dispatcher 或明确 AIB/lingmiao-ai-bridge 目录的 Hook 注册；结构异常、来源不明或第三方 Hook 使操作保持 `BLOCKED` 或不被匹配。
- 两类写操作都先输出作用域、保留项和脱敏 diff，确认后才在私有 dataDir 写入 0600 备份，并用原文件哈希做并发保护和原子替换。
- 重置后重新读取并验证目标范围。恢复使用对应的 `--restore-settings` 或 `--restore-hooks`，要求当前文件仍匹配重置后的哈希；并发编辑、错误 backupId 或目标宿主不匹配时停止。
- 这些操作不修改插件自身 `hooks/hooks.json`，不删除第三方 Hook，也不把用户 settings 中的 AIB Hook 当作 AIB 默认注册继续保留。

## 过程文件与 Git 忽略

遵循 `protocols/runtime-storage.md`。项目本机过程文件统一保存在当前项目根的 `.aib-runtime/`；灵妙 App 的 `.lingmiao/` 保持由 App 管理，两者默认不提交 Git。正式 Spec、设计、验收结论、长期知识和项目自己维护的 `CURRENT_STATE.md` 继续按项目约定保存。

- 默认 `--diagnose` 自动补齐 `.aib-runtime/`、`.lingmiao/`、本地 Octop Memory 配置与状态的忽略规则。规则写入当前 Git 工作树根 `.gitignore` 的 `AIB MANAGED LOCAL STATE` 区块；已有有效的共享规则不重复添加，用户区内容和换行风格保持不变。
- 发现旧 `.aib/brainstorm/`、`.superpowers/handoff/`、`.superpowers/brainstorm/` 或精确的 `.superpowers/state/CURRENT_STATE.md` 时，仅定向保护这些本机文件。不要整体忽略 `.superpowers/`，也不要加入全局 `CURRENT_STATE.md` 模式。
- `storage.gitignore.negationConflicts` 表示项目已有明确的反忽略规则；展示具体规则并让用户决定如何处理，不能自动覆盖。符号链接、只读文件、并发锁、歧义 marker 或非 Git 项目的结果必须如实报告。
- `storage.gitignore.trackedPaths` 列出已经受 Git 跟踪的本机文件。`.gitignore` 不会取消已有跟踪；展示确切文件清单，在用户选择取消跟踪后才使用 `git rm --cached -- <确切路径>`，保留本机文件。Doctor 不改 Git index、不自动删除历史记录。
- `storage.legacy.candidates` 列出可迁移文件及冲突。选择迁移后执行 `node "<plugin-root>/scripts/doctor.mjs" --migrate-runtime --confirm --json`；没有 `--confirm` 时只返回计划。旧状态复制到 `.aib-runtime/state/CURRENT_STATE.md`，旧交接复制到 `.aib-runtime/handoff/legacy/`，旧 index 保留原格式，不能覆盖新版交接 index。源文件保留，目标相同内容跳过，目标不同内容停止并报告。
- `.superpowers/state/KNOWN_FAILURES.md`、`LEARNING_BACKLOG.md` 是长期知识候选，展示在 `storage.legacy.knowledge`，交由项目整理；不自动搬入运行目录或隐藏。主工作树共享的旧状态只提示其真实位置，不能复制成当前工作树的新权威。

无需增加常驻 Hook 来反复改 `.gitignore`。忽略规则自身可以提交 Git，让同一项目的其他成员获得相同保护。

## 正式研发文档治理（ADR-0011）

默认诊断读取 `storage.documents`；只检查文档时，直接执行：

```text
node "<plugin-root>/scripts/doctor.mjs" --check-docs --json
```

此入口不维护 Git 忽略、不安装组件、不写文档或运行文件。完整报告含当前项目根、HEAD（无法取得时为 null）、文档路径/哈希、snapshot、候选类型、可能分散或重复的契约、有限的 Markdown 相对链接诊断与扫描问题。PASS 只代表有限范围清单扫描完成，不证明语义正确。旧目录、候选和可能断链是建议，不是研发阻断门禁。扫描被限制、遇到不安全路径或不可读文件时如实显示 BLOCKED；不能当作已扫描全项目。

若 `storage.documents.needsReview` 为真，主动展示分类数量和具体例子；用 AskUserQuestion 给出以下可用选择，保留自由输入：

1. 智能分析并迁移（推荐；先生成并预览计划，再整体确认）
2. 仅生成迁移方案
3. 仅整理当前仍有效的文档（同样先预览确认）
4. 保留现状

只读或仅扫描请求不触发迁移交互；没有结构化交互能力时保留只读报告，不自动执行。用户选择第 1、2、3 项后交给 `dev-doc` 的 `migrate` 模式，携带扫描报告和用户范围。第 2 项绝不写项目文件。第 1/3 项第一次选择仅授权分析；必须展示具体源、目标、语义、引用、冲突、工作区及回退方案，再取得一次整体确认。不要用 `--confirm` 调用 --check-docs：它没有迁移执行能力。

### 迁移计划安全检查与本机收据（ADR-0011 收敛）

语义分析、引用搜索、实际移动/编辑及按需回退由 Agent + Git 完成。Doctor 不开发独立迁移引擎，不按目录名批量改名，也不提供自动强制回滚。仅通过轻量计划校验与变更收据补强关键边界。

```text
node "<plugin-root>/scripts/doctor.mjs" --doc-plan --json < plan.json
node "<plugin-root>/scripts/doctor.mjs" --doc-plan --confirm --approval=<token> --json < same-plan.json
node "<plugin-root>/scripts/doctor.mjs" --doc-progress=<token> --json
node "<plugin-root>/scripts/doctor.mjs" --doc-progress=<token> --confirm --json
```

- `--doc-plan` 从 stdin 接受严格 JSON：schemaVersion=1、projectRoot（诊断返回的绝对项目根）、revision（当前 Git HEAD）、changes（每项恰含 path、before、after；项目相对文件路径、原始字节 SHA-256 或 null 表示不存在）。移动是源删除与目标新建两项；引用编辑也必须列出且计算预期字节哈希。不得将待定内容写成已确认计划。计划仅包含路径、哈希，不携带文件正文或凭据。
- 预检只读；检查工作树与 HEAD、文件哈希、已跟踪且干净的源/引用文件、空的新目标、重复/重叠路径、符号链接、Git index 异常与相关未提交修改。存在 unrelated edits 不阻止计划；非 Git 或无 HEAD 项目只提供人工整理建议，不自动初始化或承诺可恢复执行。
- PASS 返回 `approvalToken`，只是候选绑定的 SHA-256，不是用户授权签名。向用户显示具体计划、语义、引用改动及回退方式，一次整体确认后使用**原计划与原 token**再次调用 --confirm。禁止拿新的 token 替代过期批准。若相关文件脏、目标冲突或计划变更，停止并重新预览确认。确认仅保存本机收据，不实际修改文档或 Git index。
- 收据位于当前 worktree 的 `.aib-runtime/document-migrations/<token>.json`。要求实际 Git 忽略生效；不在校验命令内修复忽略规则，必要时回到普通 Doctor 诊断后重跑。相同计划确认幂等，不覆盖其他收据。
- Agent 执行已确认范围内的 Git/文件操作，按批次调用 --doc-progress；默认只读，--confirm 仅保存带时间的独立观察收据。返回 pending/applied/unexpected、实际哈希、index 与相关工作区状态、建议回退范围。部分执行为 NOT_RUN；意外字节、相关 index 冲突、工作树或 HEAD 变更为 BLOCKED。PASS 仅说明列出的字节与预期匹配，不证明语义正确或无遗漏引用；重新执行 --check-docs、现有契约校验及实际全量 diff 审查。
- 回退前先复检。仅对用户同意的确切文件使用 Git 原生恢复或删除本次新文件；核实实际 index、文件内容和未提交修改，其他用户工作不动。unexpected 必须先人工/Agent 分析，禁止强行覆盖或全局 reset/clean。收据不是跨进程事务锁或安全沙箱；不能防止 Agent 绕过脚本及最后一次检查之后的并发编辑，遇到并发疑虑停止。

语义转换仍由 Agent 通过现有文件和 Git 工具及 dev-spec/dev-tasks 执行。旧 specs/plans 不自动变成 Feature Spec/Task DAG，旧完成标记不代表当前状态。已有项目约定优先；不恢复第三方流程。迁移后重新运行 --check-docs，并由 dev-doc 进行引用和契约验证；静态扫描通过不代表迁移验收通过。

## 组件维护

浏览器运行时由 Playwright CLI 统一提供。诊断检查 CLI、Playwright 版本、Chromium 缓存和可执行性。缺失时显示明确的安装动作，不在任务运行期间静默下载浏览器。

组件操作使用以下形式：

```text
node "<plugin-root>/scripts/doctor.mjs" --component=<name> --check --json
node "<plugin-root>/scripts/doctor.mjs" --component=<name> --install --confirm --json
node "<plugin-root>/scripts/doctor.mjs" --component=<name> --repair --confirm --json
node "<plugin-root>/scripts/doctor.mjs" --component=<name> --upgrade --confirm --json
```

Context Mode、Playwright 和 CNB CLI 的安装计划必须来自诊断结果中的 `plan` 或 `fix` 字段。不得在交互层自行猜测路径、版本、凭证或安装命令。使用 `--probe` 时，Context Mode 还会在 native readiness 通过后启动一次只读 MCP handshake，验证 initialize、initialized、tools/list 和干净退出；默认诊断不启动 Provider。

可选 Provider 仍按需管理。Doctor 只主动建议当前诊断明确需要、已经配置或被用户明确要求的组件，不一次性安装所有登记过的 Provider。

## Harness 版本更新

Harness 版本检查属于 Doctor 的显式诊断流程。Claude Code 优先读取插件安装记录和已缓存的 marketplace catalog，并可使用 `claude plugin list --json --available` 获取宿主提供的版本信息。Codex 和 Cursor 使用各自宿主提供的更新元数据。宿主提供可用的更新元数据时，必须显示当前版本、可用版本、变更摘要、更新来源和重启要求。

升级使用宿主的插件管理器。Claude Code、Codex 和 Cursor 分别使用各自的原生更新入口。Doctor 负责确认、调用和升级后复诊，不能直接覆盖自身所在的缓存目录，也不能把当前运行中的旧版本标记为已升级。

如果宿主无法提供更新元数据，返回 `NOT_RUN` 和原因。网络检查失败时保留当前插件继续工作，并允许用户稍后重新检查。

## 非交互调用

独立 Node CLI 保留脚本和 CI 使用的非交互边界：

- `--diagnose` 自动维护项目本机文件的 `.gitignore` 区块，不安装组件、不改用户规则
- `--diagnose --read-only` 严格只读；不能与写操作或 `--confirm` 混用
- `--reset-settings`、`--reset-hooks` 只显示计划；确认后分别使用 `--confirm` 执行
- `--restore-settings --backup-id=<id>`、`--restore-hooks --backup-id=<id>` 默认只显示计划；确认后使用 `--confirm` 执行，并在文件发生并发编辑时阻断
- `--component=<name> --check` 只诊断，不修改 `.gitignore`
- `--check-docs` 只扫描正式文档及候选，不执行迁移、不修改任何文件；禁止与 --confirm 或 --probe 混用
- `--doc-plan` 和 `--doc-progress=<token>` 默认只读；前者确认需原预检 token，后者确认只记录本机观察；不能与 --probe 或其他维护动作组合，也不调用自动忽略写入
- `--migrate-runtime` 只显示复制计划；`--migrate-runtime --confirm` 才执行复制
- `--install --confirm`、`--repair --confirm` 和 `--upgrade --confirm` 才执行写操作
- 缺少 `--confirm` 时只返回计划
- `--json` 输出完整机器可读结果

不要把非交互 CLI 的计划状态误报为安装完成。

普通规则写操作使用 `--confirm`。版本规则迁移的 `--force-migrate` 只作用于已识别或已登记的 AIB 区块。每次 SessionStart 会自动同步唯一的 AIB 托管 P0 区块，或在空的规则载体中首次写入该区块。自动同步保留区块外内容、私有备份和并发校验。非空的非 AIB 规则、歧义标记和第三方内容仍交由 Doctor 的确认流程处理。Doctor 不新增常驻 Hook，也不修改用户权限、凭证或第三方 Hook。

Claude Code 使用 `CLAUDE_PLUGIN_ROOT`，其他宿主使用其插件根变量或命令所在插件路径。项目目录优先使用明确的 `AIB_PROJECT_ROOT`；否则从当前 cwd 解析当前 Git 工作树根，非 Git 项目回退到 cwd。显式的项目子目录使用相对 Git 根的定向规则，不污染其他子项目。

## 私有 CNB Review Runner（可选，Agent 引导初始化）

普通诊断读取 `components.review-runner`；未配置且未请求时只显示
NOT_RUN，不加入“全部修复”，不影响 Host/Delegation Review。若已经配置
或用户明确请求远程 Review，按实际诊断引导初始化或修复：

```text
node "<plugin-root>/scripts/doctor.mjs" --component=review-runner --check --json
node "<plugin-root>/scripts/doctor.mjs" --component=review-runner --install --json
node "<plugin-root>/scripts/doctor.mjs" --component=review-runner --install --confirm --json
node "<plugin-root>/scripts/doctor.mjs" --component=review-runner --check --probe --json
```

repair/upgrade 复用同一 Agent 引导。组件 check/plan/confirm 都不创建仓库、
写 Git、推镜像、调用模型或自动触发远程 Job；confirm 只是启动 Agent
handoff，不能代替对具体外部写操作的批准。读取 action.plan、inspection，
按步骤实际执行，而不是把计划打印完即声称安装成功。Agent 先检查已配置
Runner 及组织权限；没有则建议共享私有 aib-review-runner，而不是按业务
仓库反复创建。使用现有 cnb-cli/cnb-setup 和官方 CLI help，先核对真实
命令、私有可见性、分支和制品库。云端构建默认使用 CNB 平台 Runner，
不要求本机 Docker 或自购机器；专用模型出口、Docker 隔离无法满足时
保持 BLOCKED，不自动降级到开放网络。

1. 向用户展示明确的目标组织/仓库、需要的源项目只读权限、模型/API
   网关、预算、变更清单、已有资源和回退方式，使用结构化交互单独确认。
2. 使用返回的可信模板，配置 CNB 私有仓库、固定镜像、密钥 imports、
   按项目授权、受保护分支和网络出口。让用户通过密钥管理器/云端 Secret
   输入凭据，绝不在聊天、命令行明文、Git、报告或证据中索取/回显值。
3. 构建镜像优先使用 CNB 平台临时构建机；在可信 Runner 中用官方
   OCR 安装器和真实 checksum/probe，固定镜像 digest。将部署回执与
   项目策略写在已有可信位置。Host policy 默认位于 AIB 私有 dataDir
   下 providers/review-runner/host-policy.json（或显式绝对路径
   AIB_REVIEW_RUNNER_POLICY），只保存非密钥配置，文件权限 0600。
   已有文件必须比较、保留其他项目和旧 pin；禁止覆盖未经批准的配置。
4. 先使用无敏感代码的独立测试仓库，单独取得有限模型预算/源码发送
   授权。通过真实 OCR Native/CNB Job、OCI artifact 及 collect 验证，
   核对 SHA/完整覆盖、私有制品访问、真实出口和取消/失败行为，再启用
   业务项目。Doctor 的静态/连通性检查不等于实际运行通过。
5. check --probe 只对已有配置使用显式 CNB_TOKEN，固定官方 CNB API
   执行有界 GET，检查私有仓库与批准 main SHA，不启动 Job。不读取
   本机 CLI 登录 token 文件；如果只有 CLI 登录态，由 Agent 使用已
   核实的 CLI 执行同样只读观察。无法确认时标 NOT_RUN/BLOCKED，不
   因 403/404 自行创建仓库。完成后复检并报告确切证据，未完成面单列。

详见 providers/ocr/cnb-runner/README.md。没有额外 Skill、Hook、状态
账本或安装执行器；实际操作始终由宿主 Agent 使用已批准的工具完成。

## Graphify 可选分析（ADR-0016）

`--component=graphify --check --json` 仅探测已安装的固定版本 0.9.114，不安装或改规则。`--component=graphify --analyze --json` 仅预览；`--analyze --confirm --json` 在用户授权、当前干净 Git 项目且 runtime 实际忽略时执行本机 code-only / no-cluster 提取。记录版本、候选 SHA、worktree 与真实 graph.json 哈希。失败不标 PASS，原生上下文继续工作。语义模型提取、图谱报告、自动安装、watch、默认 MCP 均非本适配范围。
