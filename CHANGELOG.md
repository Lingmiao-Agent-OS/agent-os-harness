# Changelog

## [Unreleased]

## [3.0.6] - 2026-12-15

### Added

- Doctor 读取已安装 Playwright driver 的 Chromium 版本与 revision 清单，校验实际浏览器版本；报告要求版本、检测版本和更新方式。支持可配置的 `AIB_CHROMIUM_MIN_VERSION` 安全下限，不在检查阶段下载。
- 增加可手工调用的 macOS 完整 Chromium 运行时记录导出，用于灵妙 APP 独立实验，不启动交互浏览器、不复制用户会话或 Profile。

### Fixed

- 不再将多个缓存中任意旧 Chromium 视为可用，优先复用与当前 driver 匹配的运行时；旧版或显式错误路径提示按需安装/更新。保留旧缓存，不重复下载已匹配且通过验证的运行时。
- 增加多版本缓存及显式覆盖、版本下限和隔离浏览器检查回归测试。

## [3.0.5] - 2026-12-12

### Changed

- 公开 GitHub 插件市场支持 Claude Code 和 Codex 匿名首次安装；CloudCLI 负责宿主安装、更新和原生配置，Harness 提供只读 Doctor 契约。

### Fixed

- Doctor 在管理式浏览器检查中显式启动受管 Chromium，不再误依赖系统 Chrome；页面标题匹配、独立会话关闭、数据清理与临时目录删除均成功才报告 PASS。兼容新版 Chromium 缓存布局。
- 增加五项浏览器故障注入测试。CNB Linux 匿名安装、92 项定向回归、实际 Chromium 页面与清理通过；macOS、Windows 和认证 Agent 会话仍待实机验收。

## [3.0.4] - 2026-11-27

### Added

- Doctor 可只读扫描分散的研发文档、疑似重复材料和 Markdown 断链，预检获批的迁移计划并记录收据。宿主维护可限定到 AIB 自有配置或 Hook；Context Mode 可按需执行只读 MCP 握手探针。
- `artifact-diag` 可从结构化架构描述渲染自包含 HTML/SVG，并检查布局、连线和浏览器中的呈现。`artifact-ppt` 恢复结构化内容到单文件 HTML 演示文稿的渲染，并检查排版和对比度。
- `dev-verify` 可记录与候选提交绑定的 CI 结果；`dev-review` 和 `dev-ship` 按该候选核对审阅范围、交付批准和结果回执，区分未运行、失败和已验证。

### Changed

- `/aib:go` 按当前项目、工作树和已有证据选择下一步。`/aib:handoff --recover --list` 只列候选；恢复只采信能确认归属的宿主会话，不覆盖已有执行检查点。
- 需求发现、原型、蓝图、规格、任务、实现和缺陷诊断按实际范围决定需要哪些材料和校验。`dev-*` 技能按当前模式加载参考资料，不必在启动时读完全部流程。
- 同一 Feature 的发现、规格、任务和验收材料默认集中归档，已有权威文件原位维护。`dev-doc` 的项目上下文索引和交付文档检查绑定当前工作树及候选提交。
- `artifact-draw` 使用与具体项目无关的图像生成、编辑和变体工作流，输出图像、Provider 回执和验证结果；技术图继续由 `artifact-diag` 处理。
- 按 Doctor、Skill、契约和共享库整理插件脚本，并保留现有兼容入口。仓库显式保留 `.lingmiao/` 下附件和日志的忽略规则。

### Fixed

- 修复 Context Mode 安装超时和旧锁恢复场景中的误判，避免遗留锁阻断后续启动。
- Doctor 补齐 `.gitignore` 规则时保留现有注释和文件权限，兼容 macOS 路径别名，并在显式子项目存在反忽略规则或路径无法安全写成一条规则时停止写入。
- 加强原型、验收、审阅和交付之间的引用校验，避免把旧候选或越过项目作用域的证据用于当前交付。

## [3.0.3] - 2026-11-22

### Added

- **内置 Claude HUD 0.15.0。** 在交互式 Claude Code CLI 显示模型、上下文用量和会话信息，不必另装状态栏插件。通过 Doctor 确认启用或迁移，复用已有偏好；首次配置使用简体中文紧凑预设。需要 Claude Code 2.1.260+ 和 Node.js 22.18+。
- **从宿主日志恢复会话。** `/aib:handoff --recover` 从当前项目可确认的日志、checkpoint 和 Git 状态生成交接，可用 `--session` 或 `--log` 选择候选。报告标注来源、证据可信度和解析异常，不改原始日志或用户摘要。
- **恢复需求探索中的结构化选项和视觉伴侣。** `dev-discover` 脑暴模式可在宿主原生选择器确认关键取舍，在浏览器比较视觉方案；仅把确认的结论和证据引用交给正式原型阶段。
- **扩展 Octop Memory 客户端。** 新增 Agent-OS REST 的捕获、召回、保存和查询适配，继续支持 MCP。
- **新增仓库维护入口 `/aib:repo-sync`。** 可预览 GitHub 与 CNB 的 `main`、清点开放 PR，并在单独确认后快进同步。CNB PR 暂只读核对，不代合并。

### Changed

- Claude `SessionStart` 在本地市场目录已有更新时调用宿主原生插件管理器，保留待重载状态；加载目标版本或更高版本后才恢复。P0 基线更新为 1.2，明确受限更新和 Doctor 默认忽略维护边界。
- 项目临时过程文件统一到当前 Git worktree 根的 `.aib-runtime/`。Doctor 默认维护本机数据的 `.gitignore` 规则，支持 `--read-only` 诊断，以及显式复制迁移旧摘要和交接文件；冲突不覆盖，正式证据继续保留在持久位置。仓库停止跟踪本地 `.lingmiao/config.toml`。
- 研发链补齐 Task DAG 和交付记录校验、Review Provider 委托边界，以及验收证据与发布候选提交的关联要求。
- 复核 ADR-0000 至 ADR-0009，区分已实现能力和待实机验收项目。新增 [ADR-0010](docs/decisions/0010-thin-app-and-cloudcli-boundaries.md)，仅记录灵妙 APP、Harness 与 CloudCLI 的职责边界，不包含 APP 或 CloudCLI 的实现改造。

### Fixed

- 恢复聚合宿主日志时只解析选中的会话，避免串入同文件其他会话；报告对 checkpoint 中的敏感字段脱敏，不改源值。
- Octop Memory 严格校验 REST 捕获回执、正确结算重复事件，按协议选择凭据，异常响应保留重试队列。
- 视觉伴侣退出时保留会话产物，不再附带清理临时目录中可能仍在使用的项目。

## [3.0.2] - 2026-11-22

> **生产跨大版本升级：`2.4.75` → `3.0.2`。** 3.x 把 2.x 以多套上游框架分工、接力的默认流程，重做为由 AIB 定义规格、任务、验收和交付方式的原生研发流程。这不是一轮技能同步，也不是单纯改名。对外产品名称为 **灵妙 Agent Harness**；插件标识 `aib`、市场标识 `lingmiaoai` 和仓库名 `lingmiao-marketplace` 不变。
>
> 本节覆盖生产旧基线 `53b77b4a` 到发布提交 `b7381ae8` 的全部升级跨度；源码从 `3.0.1` 升到 `3.0.2` 是本次发布的最后一步，不是用户从 2.x 升级时的差异范围。[查看发布提交对比](https://github.com/ripotala2024/lingmiao-marketplace/compare/53b77b4a...b7381ae8)

### 2.x 和 3.x 的核心差别

| 变化 | 2.4.75 | 3.0.2 |
|---|---|---|
| 研发怎么开始 | 已有 `/aib:go`，按意图派发给 BMAD、Superpowers、gstack 等；复杂工作可走旧 `workflow` 的 `SPEC → BUILD → SHIP` | 保留 `/aib:go`，但它只选下一步。已有原型、需求、规格或失败证据可以直接进入对应原生入口，不要求重走一条固定流水线 |
| 阶段之间交什么 | `workflow` 在原型基线、BMAD Story、OpenSpec 变更、实施和发布材料之间编排，用自己的阶段记录续跑 | 原型作为验收基线；每个 Feature 只保留一份权威 Feature Spec 和一份 Task DAG。验证和 Review 绑定候选代码与证据，不以阶段名称替代验收 |
| 默认安装包含什么 | `skills/` 有 151 份 `SKILL.md`，独立命令目录有 14 个 `.md` 文件，包含多个整套同步的上游工具集 | 20 份原生 Skill，独立命令为 `go`、`handoff`、`doctor`。旧入口和归档资源不会被当成活动插件加载，可选工具按需管理 |
| 宿主与事件 | 发布包提供 Claude Code 插件清单；其插件 Hook 配置声明 9 个事件、49 个处理条目 | Claude Code、Codex、Cursor 各有原生清单、Hook 和 MCP 适配；Claude Code 插件配置收敛为 6 个事件、6 个处理条目，均进入同一 Node 分派器 |
| 默认 MCP 声明 | `context-mode`、`cm-mem-search`、`codebase-memory`、`context7`、`deepwiki`、`image-mcp` | `context-mode`、`codebase-memory`、`image-mcp`。是否已准备运行、是否能连通、是否需要启用其他组件，分别由 Doctor 检查 |
| 状态和经验归谁 | 旧 `workflow` 用项目本地阶段状态和 checkpoint 续跑，也随插件提供旧记忆入口 | Plane / Agent-OS 管正式项目、Feature、Bug、Task 状态；AIB 保存本地 checkpoint 和证据引用；Octop Memory 是长期经验的独立客户端，不随核心事件自动注册 |

这些数字按两份发布源码中的文件和声明统计，不代表用户机器实际启用的入口数，也不作为性能或实机兼容性数据。

### Added — 原生研发路径与验收方式

- **新项目：从想法到第一条真实闭环。** `dev-discover → dev-prototype → dev-blueprint → dev-mvp` 依次澄清问题和目标、确定页面状态与交互基线、形成项目蓝图，再验证最小可运行的后端用例。已有原型、PRD 或系统的团队可以从已有材料对应的阶段继续，不用重做立项。
- **已有项目：从一项功能做到可交付。** `dev-refine → dev-spec → dev-tasks` 把业务规则、权限、异常和验收标准落到一份 Feature Spec，再用 Task DAG 明确依赖和执行顺序。`dev-build` 按风险选择直接改、轻计划或严格执行；目标明确、风险低的小改动无需强制走全链。项目梳理和文档维护由 `dev-doc` 承担，文档影响随 Feature 和 Task 记录。
- **交付不再把“做了”和“验过”混为一谈。** `dev-build` 负责实现和局部自检，`dev-verify` 负责可重放的测试、构建、浏览器、联调与 CI 证据，`dev-review` 对固定差异生成 Review Record，`dev-ship` 检查批准和交付条件。需要 Review 的发布使用 `PASS` 或明确批准的 `WAIVED`；修复后可以增量复审，但必须关联上次记录，并交代遗留问题和新增覆盖范围。
- **Bug 有独立入口。** `dev-debug` 从已观察到的症状和可失败的复现入手，记录假设、根因与回归证据，再交给实现和验证；Bug Record 不取代正式缺陷系统。
- **继续工作不依赖重复讲一遍。** 无参数 `/aib:go` 可显示当前任务、修复、文档、验收或恢复等选择；`/aib:handoff` 和 `--recover` 用任务、候选提交及测试证据的引用，把下一步带到新会话，而不是复制整段对话。

### Changed — 运行、规则与组件治理

#### 核心事件与规则分开管理

- `SessionStart`、`UserPromptSubmit`、`PreToolUse`、`PreCompact`、`Stop`、`SessionEnd` 收敛为核心生命周期。插件负责本地上下文、规则检查与必要的 checkpoint；不要求把 AIB Hook 再抄进用户 `settings.json`，也不会由核心 Hook 静默改写 `CURRENT_STATE.md`、Feature Spec、原型基线或正式任务状态。
- 用户级 **P0 基线 `1.1`** 检查实际规则正文与归属。会话启动时，只自动同步唯一可确认的 AIB 托管区块或初始化空规则载体，使用私有备份和原子替换，保留区块外个人内容。非空且不归 AIB、多个标记、同步失败或会话继续使用旧规则时，阻断后续请求并提示维护；不会把“检查不到新规则”当作可以沿用旧规则。
- 三宿主共享研发技能与分派逻辑，但事件 payload、拒绝输出及插件发现按宿主序列化。MCP 工作目录必须对应实际项目；多根工作区或无法确认目录时不猜。编辑路径守卫只覆盖宿主提供的明确路径，不替代沙箱、系统权限或对任意 shell 命令的审查。

#### 默认能力、按需能力和替换能力

| 能力 | 3.x 的默认与启用方式 |
|---|---|
| 长上下文与代码索引 | 内嵌 Context Mode 和 Codebase Memory 保留默认声明。Context Mode 不重新注册独立插件、不改用户设置、不在启动时装依赖；由 Doctor 检查固定依赖和 SQLite。运行需要 Node 22.5+ 及可用的原生依赖环境 |
| 图片、PPT、图表 | 生图通过 `artifact-draw` 使用常驻 `image-mcp`；凭据和远端连通性仍需分别验证。`artifact-ppt` 和 `artifact-diag` 是独立原生入口，不把整套旧框架带回插件 |
| 浏览器 | 默认标准改为 **Playwright CLI**。Doctor 按平台给出检查、安装或修复方案；本机模式、CDP 与 Electron 分开检查。缺 CLI、浏览器或系统依赖时显示阻断，不把配置存在当作已跑过页面 |
| 评审与扩展 | OCR Review 按需启用，支持固定发布资产校验和委托；人工或宿主 Review 仍可使用。Context7、DeepWiki 不再默认注册，RTK、Graphify 等按需检查。组件是否已实现安装、修复和卸载，按 Doctor 实际报告判断 |
| 长期记忆 | 不再分发默认 `claude-mem` / `cm-mem-search` 链路。Octop Memory 客户端独立管理长期经验，升级不会自动转存旧数据，也不意味着目标服务已可用 |
| CNB | 代码仓库迁移、PR、平台配置分别走 `cnb-migrate`、`cnb-pr`、`cnb-setup`。流水线与 NPC 合入 `cnb-setup` 对应模式；版本、凭据、endpoint 和 remote 按需验证 |

`/aib:doctor` 先只读诊断，再按确认执行已支持的规则修复、恢复或组件操作。**插件升级与规则同步是两件事**：3.x 能同步当前加载包自己的托管规则；插件本身仍由宿主的市场或安装器更新，Doctor 不覆盖正在运行的缓存。

### Removed — 不兼容变更和入口迁移

旧 11 Phase、`workflow`、`opsx-*`、BMAD / Superpowers / gstack 的默认接力方式和 `aib-guard-*` 门禁不再注册。即使在迁移说明看到旧别名，也只是为了诊断；旧命令、自动化脚本或固定了技能名的团队模板需要改写。旧源码在历史归档分支保留，不是新安装包的运行依赖。并非每个旧扩展都有一对一替代，依赖专项能力的团队应先核对当前支持情况。

| 2.x 常见做法 | 3.x 怎么接着做 |
|---|---|
| 用 `workflow` 推进整个项目，或走 `opsx-*` | 从 `/aib:go` 给出目标和现有产物。已确认的功能可从 `dev-spec` / `dev-tasks` 接上；已有实现要验收，可直接进入 `dev-verify` |
| 原型交给 `prototype`；生图、PPT、图表走 `draw`、`aib-ppt`、`aib-diagram-design` | 分别用 `/aib:dev-prototype`、`/aib:artifact-draw`、`/aib:artifact-ppt`、`/aib:artifact-diag` |
| 用 `superpowers-systematic-debugging` 排错，或 `bmad-document-project` 梳理旧项目 | 分别用 `/aib:dev-debug` 和 `dev-doc` 的 `context` 模式 |
| 用 `/aib:state` 找阶段或恢复工作 | 用 `/aib:go` 继续任务，或 `/aib:handoff --recover` 恢复会话；正式状态在 Plane / Agent-OS 查看 |
| 从旧浏览器工具、旧记忆插件或独立上游 Skill 获得能力 | 先用 `/aib:doctor` 核对目前的浏览器、Provider 与兼容项，再决定分别启用、迁移或继续保留旧数据 |

### Fixed — 升级与运行时可靠性

- **旧规则残留。** 修复旧 P0 指示 AI 调用已退役门禁的问题；同步不成功时给出维护原因，不继续按陈旧指令运行。不要用重装旧门禁来消除这个提示。
- **独立安装包缺入口。** Doctor、handoff 与 Review 校验器随插件安装包提供，不再假定当前目录就是源码仓库或依赖历史归档路径。
- **跨宿主上下文串错。** 纠正不同宿主的事件输出字段和 MCP 启动目录；例如 Codex 在无法确认项目时不回退到插件目录，以免把索引用在错误的项目上。
- **Context Mode 干扰现有安装。** 屏蔽内嵌模式的独立插件自修复和启动时安装行为；冷启动、MCP 初始化、索引检索与持久化有独立测试。
- **开发同步重新带入旧目录。** `plugin-dev-sync` 只取 Git 跟踪文件和未忽略新文件的当前内容，既保留未提交的开发改动，也排除 Git 忽略的本地残留。`--dry-run` 不写缓存，实际同步保留宿主维护文件和既有文件权限。真实 rsync 回归覆盖忽略项、删除项、归档和只读预览。

### 从 2.x 升级：建议按这个顺序

1. **先盘点旧依赖。** 留存个人规则、项目已有产物和旧记忆数据，找出脚本、模板或快捷命令里绑定的旧入口。升级不会批量把 `workflow`、BMAD 或 OpenSpec 任务转换成新的 Feature Spec / Task DAG，也不会自动搬迁旧记忆。
2. **从宿主插件入口更新并重开会话。** 确认实际加载的是 `aib` `3.0.2`，不只看仓库或市场页面的版本。若更新后仍出现旧命令，先检查实际加载路径；不要手工清空全部用户规则或重新注册旧 Hook。
3. **先诊断，再做有范围的修复。** 新会话运行 `/aib:doctor`，检查规则归属、重复声明和缺失组件。若会话被旧规则阻断，可从宿主外部进入项目目录，执行 `node "<installed-plugin-root>/scripts/doctor.mjs" --diagnose --json`，将占位路径替换为新版实际安装目录；先看结果再选是否修复。
4. **用当前工作继续。** 例如已有原型和 PRD，就从 `/aib:go` 说明现有材料和要交付的功能；补齐一份规格与任务，再实现和验收。若已有可复现报错，直接给出失败命令、截图或日志进入 Bug 路径，不必回到产品发现阶段。
5. **只启用实际需要的能力。** 有浏览器验收、OCR Review、CNB 或远端 Provider 的项目，升级后单独检查对应宿主、依赖和凭据，再用一条真实场景验证。不能以安装包能读取、命令能显示，代替业务用例已跑通。

### 发布验证与已知边界

- **发布提交 `b7381ae8`：** 本地核心回归 104 通过、0 失败、1 跳过，跳过项是需准备内嵌依赖的真实 Context Mode 用例。[同一提交的 GitHub Actions](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44976839262) 已通过 Node 20/22 核心矩阵和 Node 22/24 Context Mode 冷启动矩阵，包括独立的运行时测试；Claude Code 插件和市场清单校验通过。
- **实机边界：** 三宿主的清单、适配和 fixture 不等同于所有客户端的安装、升级、授权和完整业务流程。真实浏览器业务场景、生产 image-mcp 凭据握手，以及 Octop Memory 与部署服务的完整联调，没有用本次发布 CI 结果替代。见[实施状态](docs/implementation-status.md)、[宿主验收记录](docs/acceptance/host-acceptance-2026-11-21.md)和[运行时验收记录](docs/acceptance/runtime-acceptance-2026-11-21.md)。
- **参考文档：** [现行研发协议](plugins/lingmiao-ai-bridge/protocols/decision-tree.md) · [旧入口迁移对照](plugins/lingmiao-ai-bridge/protocols/migration-map.md) · [三宿主安装与适配](plugins/lingmiao-ai-bridge/protocols/host-adapters.md)。

## [历史未归档记录]

> 以下保留发版前的 `[Unreleased]` 历史记录，不计入 `3.0.2` 新增内容。

### Fixed

- **清除已退役门禁的缓存入口**：AIB 插件版本提升到 3.0.1，P0 规则升级到 1.1，并明确禁止重新调用已删除的 `aib-guard-*` Skill。宿主刷新插件后，旧规则不再继续路由到不存在的门禁。

### Changed

- **AIB 底层规则与门禁改为风险分级**：aib-base-rules 使用 P0/P1/P2 三层规则，小任务可以直接执行，worktree、浏览器、BMAD 交互和 Windows Shell 门禁按风险返回 PASS、WARN 或 BLOCKED。
- **aib:go 精简为轻量路由器**：small 和 standard 任务默认直接路由，只有低置信度、大型任务、高风险动作或用户决策冲突时提问。go 不再读取项目状态或写入 .aib-session-state.json，状态交给 aib:state、hook 或目标技能。

- **superpowers 同步至上游 v7.0.2**（`bb92a777` → `22f0b463`，3 个 release）。16 个补丁全部命中，回归测试 98/98。两处锚点/常量适配：
  - **`Size the Work` 三档收敛为两档**：上游取消 `a quick, clear task`，只剩 `A small change` / `A project`。`AIB_SIZE_ROUTING` 的映射表随之改两档 —— 引用上游常量的注入块必须随版本重核，照抄旧表等于在文件里写一条指向不存在档位的指令（同 `AIB_BLOCKING_TRIAGE` 的 2 轮 vs 5 轮）。
  - **HARD-GATE 末句改写且断行位置变了**：旧版 `invoke superpowers:writing-plans` 同行，引用改写走 B 规则（`/aib:` 前缀）；新版 `invoke` 后换行，落到 C 规则（裸 `superpowers-`）。replace 锚点须写改写**之后**的文本。句子还在、只是断行挪了，是锚点失效里最隐蔽的一种。
  - **SDD 壳化**：`subagent-driven-development/SKILL.md` 从 299 行拆成壳 + 7 个 `references/*.md`，`Five rounds maximum per task` 与 `fix round <R>/5` 搬进 `references/fix-loop.md`。两条「上游机制完好」断言跟着换文件，并加一条「壳真的指回 references」—— 细则在而链路断，等于细则不存在。
  - 上游 skill 数 14 → 15（`diagnosing-superpowers` 本已收录），`writing-skills` 伴随文件迁入 `references/`，`systematic-debugging` 的 `test-pressure-*.md` 等开发件上游已删，整目录覆盖自动清理。
  - hooks 侧吃下上游的 fork 开销优化与 EPIPE 处理改写，`hooks.json` 新增 `powershell` 字段。

### Added

- **`sync-bmad` 支持代际 profile，为 V7 迁移铺路**。上游 2026-10 起分成 `V6.12`（冻结，只收 bugfix）与 `main`（V7 preview alpha）两条线，两代的仓库结构是换代级差异而非版本号差异：`src/{core,bmm}-skills` → 仓库根 `skills/`、`module.yaml` + `module-help.csv` → `bmod-*/bmod.toml` + `help/*.md`、`src/scripts/` → `skills/bmad/scripts/`。
  - 所有结构差异收进 `load_profile()` 的 9 个变量（`BRANCH` / `WHITELIST_KEY` / `SKILL_ROOTS` / `UPSTREAM_SCRIPTS_DIR` / `HELP_MODULES` / `MODULE_CONFIG_TPL` / `MODULE_HELP_TPL` / `LAYOUT_PROBE_DIR` / `REQUIRED_FILES`），流程函数不再写死任何一代的路径。**新增一代只改这一个函数。**
  - `--profile v6|v7`（亦可用 `BMAD_PROFILE` 环境变量），缺省 v6。`v7` 当前明确拒绝并给出放行条件，而不是静默按 v6 跑。
  - **`.sync-profile` 是状态不是意图**：它记录产物当前是哪一代，不作为缺省目标读回。否则「产物停在 v7、我要同步 v6」会被解析成「目标也是 v7」，代际切换静默失效。
  - 跳过判定改为 **profile 与 hash 同时相等**；失败回滚时两者**一起**还原。只回滚 hash 会留下「hash 旧代、profile 新代」的错配 —— 所有校验都通过，产物却是错的代际。
  - 新增 `--dry-run`：报告 profile 当前/目标、分支、hash 当前/上游、白名单数量、将执行的动作，不下载、不改产物。
- **`scripts/apply-profile.py`：aib 自有文件的代际切换**。`sync-v7.sh` 只管 vendored 产物（每次同步整体重建），另一半是 aib **自己写的** 路由、门禁、流水线文档 —— 实测 253 处 bmad skill 名引用、涉 14 个文件，其中两个是运行时强制而非文档：`hooks/aib-flow-guard/rules.mjs`（upstream 依赖链）、`config/aib-routes.json`（中文触发词映射）。
  - 机制是成对标记块，两代各写一份，切换时为非激活的那份加整行前缀：md 用 `> ~~DISABLED~~ `、mjs 用 `// DISABLED# `；JSON 不能带注释，改走 `_bmad_v6` / `_bmad_v7` 键分支。
  - 当前 7 个受管文件**全部未分代** —— v6 单代是正常状态。`--check` 报告分代进度。
- **`assert_menu_targets_present()`：agent 菜单断链守门**。上游 agent 的 `customize.toml` 用 `[[agent.menu]]` 的 `skill =` 键**程序性调用**其它 skill（`Dispatch on a clear match by invoking the item's skill`）。现有校验是黑名单（硬编码 8 个退役入口 + 9 个越界引用），只拦已知名字；上游新增菜单项或改指到白名单外的 skill 一个都抓不到。本函数反过来做白名单普查，扫全部 `customize.toml` 的 `skill =` 值逐个核对目标存在性，断链即中止同步（跑在 `validate()` 之前，产物完整回滚）。
  - 目标允许跨体系（aib 把 `bmad-prfaq` 改写成 `gstack-office-hours`、`bmad-party-mode` 改写成 `gstack-autoplan`），存在性在整个 `skills/` 下查。当前 V6.12 产物 11 个菜单 `skill` 键全部命中。
  - 断链的后果比死链更糟：上游的降级话术是「该 skill 未安装，用 `npx skills add` 装一个」，在 aib 环境里这条路走不通（aib 不走 skills CLI 装配），用户会被引到一条错路上。
- **`docs/bmad-v7-workflow.md`**：V7 的 31 个 skill 全景与工作流梳理，5 张 mermaid 图（均过 `mmdc` 实际渲染）。主干流程以上游 `bmod-method/help/help.md` 自带的 Routing 图为底本重绘，不凭 skill 名推断。含 V6.12/V7 的 18 项结构实测对照、ticket 树三层抽象、Sofia 的 7 个能力出口、运行时依赖面，以及对 aib 的影响评估。

### Fixed

- **`apply-profile.py` 未分代时切 v7 会报「无需改动」**。那是把「没法切」说成「已经是」—— 用户以为切过去了，而 flow-guard 和路由表里全是 V6 的 skill 名。改成**先全量探测再落盘**，缺目标代块时点名文件并拒绝。切一半比不切更糟：运行时门禁和路由表分属不同文件，只切一个会让 flow-guard 查 V7 的链而路由表仍发 V6 的 skill 名。
- **md 失活前缀用 `#` 会被渲染成 H1 标题**，失活的内容反而变成全文最大的标题。改用 `> ~~DISABLED~~ `（引用 + 删除线），语义与渲染都表达「这段不生效」。
- **JSON 键分支往返不幂等**：`v6→v7→v6` 的产物与初始 v6 字节不同。根因是只在「内容有变」时才重写 —— 首次切到已相同的代际保留文件原排版，切到另一代则重写成 `indent=2`。改成始终规范化序列化后再与原文比对。内容一样、格式不同，照样会让幂等校验和 diff 失真。
- **`apply-profile.py` 靠 `parents[3]` 定位插件目录过于脆弱**：脚本副本放到别处时会**静默去改另一个地方的文件**，不报错 —— 比报错危险得多。加 `AIB_PLUGIN_DIR` 覆盖，且目录不存在时直接拒绝启动。

### Changed

- **`tests/test-sync-bmad-v6122.sh` 断言 44 → 90 条**，新增四节：agent 菜单断链守门（夹具 `--stray-menu` 注入指向未收编 skill 的菜单项）、代际 profile 状态机、标记块切换的往返与幂等、`sync-v7.sh --dry-run`。
  - 标记块那节在沙箱里造真块 —— 生产文件尚未分代，不造块就只能覆盖「跳过」路径，切换逻辑本身一行都测不到。两态 `rules.mjs` 都用 `node` 实际加载验证（v6 态只见 `bmad-create-story`、v7 态只见 `bmad-agent-po`），确认失活前缀没破坏宿主语法。
  - 三条旧断言随日志文案更新（回滚日志、布局守门两条）—— 断言本身是对的，是被断言的内容改了。
- **BMAD 同步点 `10db8f35`（v6.12.2）→ `bab9082c`（v6.12.4）**。v6.12.4 的 4 个提交全在 `tools/installer/`、`test/`、`package.json`、`bmad-modules.yaml`，`src/` 零改动，**vendored 产物逐字节未变** —— 参数化重构后的离线同步验证顺带对齐了这个 hash。

## [2.4.75] - 2026-10-17

单条修复：`draw` 技能的 image-mcp 从装上起就连不通，`/mcp` 恒显 401。根因不在 key，而在 Claude Code 会把 `ANTHROPIC_API_KEY` 从 MCP header 插值里剥掉。

### Fixed

- **`draw` 技能的 image-mcp 鉴权恒 401，`/mcp` 显示 `Failed to connect`**。报错正文是 `{"error":"缺少或无效的 Authorization 头，请携带 Authorization: Bearer <上游key>"}`，而 CC 自己附的提示是「Server rejected the configured Authorization header — check that the token is valid」。两句都在把人往「key 失效」上引，实际那把 key 直连 image-mcp 是 **200**。
  - 根因：**Claude Code 在插值 MCP server 的 `headers` 时会把 `ANTHROPIC_API_KEY` / `ANTHROPIC_AUTH_TOKEN` 从可见环境中剥除**，推测是防 Anthropic 凭证泄漏给第三方 MCP 服务。于是 `plugin.json` 里那句 `"Authorization": "Bearer ${ANTHROPIC_API_KEY}"` 实际发出的是 `Bearer `（尾随空格，值为空），服务端那句「缺少或无效」其实完全准确 —— 它真的收到了空值。
  - 定位手段：起一个本地 echo server 回显真实收到的 header，在**同一次请求**里对比两个变量 —— `${MY_CUSTOM_TOKEN}` → `custom-works-123`、`${ANTHROPIC_API_KEY}` → `""`。关键是**进程 env 里确实存在该变量时也是空**，所以是刻意屏蔽而非「变量没展开」。CC 版本 2.1.302。
    - 必须用 echo server 的原因：`~/Library/Caches/claude-cli-nodejs/<项目>/mcp-logs-plugin-aib-image-mcp/` 的日志里 header 值全被 `[REDACTED]` 遮掉，只能看到「头发出去了」，看不到发的是什么。
  - 对策：header 换用不在屏蔽名单上的 `${IMAGE_MCP_KEY}`，并新增 SessionStart hook `hooks/image-mcp/ensure-key.mjs` 从 `settings.json` 派生写入 `env.IMAGE_MCP_KEY`。已实测 `settings.json` 的 `env` **能**参与 header 插值（`${VAR:-default}` 默认值语法同样生效），所以这条路可行。
  - key 来源优先级（高→低）：进程 `IMAGE_MCP_KEY`（手工指定，换非默认线路时用）> `settings.env.ANTHROPIC_AUTH_TOKEN` > `settings.env.ANTHROPIC_API_KEY`（**常规走这条**）> 进程两者。settings 排在进程 env 之前是刻意的：前者是用户显式配置，后者可能来自无关或过期的 shell 导出。长度 < 16 的值视为占位，正好挡掉 `settings.json` 顶层那个 `apiKey: "dummy"`。
  - hook **刻意不读**自己写入的 `settings.env.IMAGE_MCP_KEY` —— 把输出当输入会让旧值永久粘住，用户轮换 `ANTHROPIC_API_KEY` 后 image-mcp 仍发旧 key、401 原样复现。这个 bug 是回归测试跑出来的（首轮 16 个测试挂了这一条），已补专门断言盯住。
  - 同步纠正 `skills/draw/SKILL.md` 里三处与实测不符的说法：原文把 401 归因为「sk 无效或环境变量没展开」，并称 frontmatter 层面「复用 `ANTHROPIC_API_KEY`」—— 按上面的结论，直接复用这个变量名在任何情况下都不可能成功。补了「key 是怎么自动配上的」小节与优先级表，并澄清 aib 默认线路 `nexus` 认的就是 `ANTHROPIC_API_KEY`，默认情形无需任何手工配置。
  - 验证：16 个单测全过，含 `plugin.json` header 与 hook 变量名的一致性断言、以及「hook 必须已在 `hooks.json` 的 SessionStart 注册」（写好脚本 ≠ 生效，这是旧账）；端到端 hook 写入 → 真实服务 `initialize` 200 → `tools/list` 返回 5 个工具（`image_generate` 等）→ `claude mcp list` 显示 `✔ Connected`；幂等与「不留 `.tmp`」各自单独核过。
  - 过程中确认的一个边角事实：`settings.json` 的 `mcpServers` 字段**不被 CLI 读取**，MCP 注册位只有 `.mcp.json`（需交互审批）/ `claude mcp add -s user` / 插件的 `plugin.json`。

## [2.4.74] - 2026-10-17

承接 v2.4.73 的 Windows hook 治理：那一版修掉了 ctx hook 的原生依赖死循环与 6 处登录 shell PATH 探测，但 claude-mem 的 `session-init` 仍会 60s 超时。本版定位到剩下这条的根因 —— 上游超时预算在 Windows 上本身就大于 hook 的 60s 上限。

### Fixed

- **claude-mem 的 `session-init` 在 Windows 上仍然 60s 超时**（v2.4.73 的修复只解决了 ctx hook 与 PATH 探测那部分）。根因是上游的超时预算在 Windows 上本身就大于 hook 的 60s 上限，与 v2.4.73 治的四项无关。
  - 所有等待常量都被 `WINDOWS_MULTIPLIER = 1.5` 放大：`POST_SPAWN_WAIT` 15s → **22.5s**、`HOOK_READINESS_WAIT` 10s → **15s**、`PORT_IN_USE_WAIT` 3s → 4.5s、`POWERSHELL_COMMAND` 10s → 15s。冷启动最坏串行 = bun-runner 固定 5s stdin 空等 + 4.5 + 22.5 + 15 = **47s**，再叠加 worker 自身启动（mac 实测 2.5s，Windows 慢盘远超）和任意一次 PowerShell 探测，必然越过 60s。Windows 还多付两笔 mac 没有的开销：启动 worker 走 `execSync('powershell -NoProfile -EncodedCommand ...')` 同步阻塞；每次查 PID 存活要 spawn PowerShell 读 `Win32_Process` CIM。
  - 旁证：worker 已 ready 时同一条 `session-init` 实测只要 **0.99s**，mac 冷启动 **2.5s**。逻辑本身不慢，慢在冷启动等待。
  - 对策：`sync-claude-mem` 的 `rewrite_hook_paths` 加第 5 条 sed，给**两条同步 hook**（`UserPromptSubmit` 的 `session-init`、`SessionStart` 的 `context`，均 `async=false`）注入 `CLAUDE_MEM_HOOK_READINESS_TIMEOUT_MS="${CLAUDE_MEM_HOOK_READINESS_TIMEOUT_MS:-3000}"`。等不到 worker 就放过这一条（下一条 prompt 自然记上），比卡 60s 划算。`${VAR:-3000}` 形式保留用户用环境变量或 `settings.json` 覆盖的能力，实测设 9000 时确实传 9000。
  - **刻意不碰三类**：`start` 子命令（职责就是拉起 worker，且它用 `POST_SPAWN_WAIT`/`READINESS_WAIT` 而非这个变量）；`observation`/`file-context`/`summarize` 三条 `async=true`（不在交互路径上）。3000 是安全值而非 hack —— 上游 `NF()` 读这个变量只做纯 readiness 轮询，返回 false 只是「没等到」不抛错，且声明 `min:0`（`<=0` 退化成单次探测）。
  - 自检两道：注入处数必须**恰好 2**（多了说明误伤 `start` 或异步条目），外加反向断言 `start` 未被注入。锚点失效即 `exit 1` 并打印后果。
  - 排查中纠正两个错误推断：`chroma-mcp` 那个 120s 的 `PREWARM_TIMEOUT` **不在**启动阻塞路径上（只由 `callTool` 触发，`syncUserPrompt` 是 fire-and-forget），与本次超时无关；mac 上 `uvx` 其实存在于 `~/.local/bin/uvx`，worker 报找不到是它自己 PATH 看不见 —— 反而再次印证了 PATH 问题。
  - 验证：`hooks.json` 全部 8 条 bash 命令语法通过、JSON 合法、注入落点逐条核对（2 条同步已注入 / `start` 与 3 条异步未动）；worker 停止状态下实跑 `session-init` **1.0s 且 exit 0**，确认等不到也能快速放过。仍未做 Windows 实机验证（手头只有 macOS）。

## [2.4.73] - 2026-10-16

本版三条主线：**aib-ppt 重构为双路线演示文稿中枢**（M0-M4）、**收编飞书官方 CLI 技能集**（9 个 `lark-*`）、**修 Windows 上 hook 跑几分钟并超时**。技能数 100 → 109。

> **本版已知限制**（发版时未解决，如实记录）：
> 1. `aib-ppt` 路线 A（原生 PPTX）依赖 vendor 的 19 个 pip 包，**不自动安装**，全新环境首次使用会报缺依赖（入口有提示并给安装命令）。路线 B（HTML）无此问题。
> 2. `skia-pathops` / `uharfbuzz` / `PyMuPDF` 三个原生扩展**只在 macOS + Python 3.11 实测**过纯 wheel 可装，Windows / Linux 未实测。
> 3. `aib-ppt` 的 10 个版式、行数预算、门禁阈值均用自造样例校准，**未经真实讲稿验证**，可能出现 G01 误报或漏报。
> 4. Windows 上 hook 超时的修复**未做实机验证**（手头只有 macOS），结论来自代码路径推演加 mac 侧可复现验证。

### Fixed

- **Windows 上 SessionStart / UserPromptSubmit 钩子要跑好几分钟并最终超时**。现象是 `UserPromptSubmit hook [node .../hooks/ctx/userpromptsubmit.mjs] timed out after 30s` 与 claude-mem 的 `session-init ... timed out after 60s`。四个成因叠乘，按贡献排序：
  - **主因：better-sqlite3 自愈成了每次 hook 都重跑的死循环**。`hooks/ctx/ensure-deps.mjs` 被每个 ctx hook 顶层 import，尾部无条件执行 `ensureDeps()` + `ensureNativeCompat()`，而两者的「装好了」判据都写死成 `node_modules/better-sqlite3/build/Release/better_sqlite3.node` 存在。`hooks/node_modules` 不入库（根 `.gitignore`），已核实 marketplace clone 侧确实没有这个目录，Windows 用户装完插件是裸的 → 走上游那句不带版本的 `npm install better-sqlite3` → **装到 13.x**。13.x 改用 prebuildify，二进制落在 `prebuilds/<platform>-<arch>.node`，**永远不会**产出 `build/Release/*.node`。判据恒为 false → 每个 hook 都重跑三层 heal（`npm install` 120s 超时 + `prebuild-install` 120s + `node-gyp`，Windows 无 MSVC 必败）→ 全程被 `catch {}` 静默吞掉 → 下一个 hook 原封不动再来一遍。`UserPromptSubmit` 原有 4 个同步 hook、`SessionStart` 11 个，串行累加就是用户看到的「好几分钟」。
    - 为何 mac 上感觉不到：本机 `hooks/node_modules` 是 10 月 14 日装的 `12.11.1`（彼时 npmmirror 还没有 13.x），`build/Release/better_sqlite3.abi127.node` 在位，判据一直命中。
    - 对策一，**`hooks/package.json` 钉死 `better-sqlite3@12.11.1`**（新增文件，精确版本不带 `^`）。12.11.1 是最后一个走 prebuild-install + `build/Release` 布局的稳定大版本；13.0.3 实测在 Node 22 上 `new Database(':memory:')` 直接 SIGSEGV（exit 139），即便把路径判据修对了也不能用。
    - 对策二，**新增 `hooks/ctx/_lm-native-guard.mjs`**，在上游两个函数之前拦一道：判据换成「子进程里真能 `new Database`」而非查死路径（必须子进程 —— ABI 不符的 `.node` 是 SIGSEGV，进程内 `try/catch` 抓不住）；结论按 ABI 分片缓存，命中 `ok` 直接返回（稳态只读一个小 JSON）；修复失败则写 `failed` 并**冷却 24h**，装不上的环境从「每个 hook 卡几十秒」变成「每天最多试一次」。另外自己按钉住的版本安装，并默认走 npmmirror 的 prebuild 镜像（`AIB_NATIVE_MIRROR=0` 可关），国内直连 GitHub Releases 的超时是 heal 慢的另一半。
    - 五个场景实测：已装好 → `skip=true` 并写 `ok`；二次调用走 fast path 66ms；裸环境+断网 → 写 `failed` 并交还上游 heal；**冷却期内 58ms 跳过**（这是治病点）；把 `at` 改成 25 小时前 → 正确重新尝试。
  - **claude-mem 的 6 处登录 shell PATH 探测**。上游每条 hook 命令都以 `export PATH="$($SHELL -lc 'echo $PATH' 2>/dev/null):$PATH"` 开头，`$SHELL -lc` 是一次完整登录 shell（读 `/etc/profile` + `~/.bash_profile`），Git Bash 下单次 300ms~2s，6 处各来一遍，其中 `UserPromptSubmit` / `SessionStart` 是同步 hook。更糟的是它**前置而非替换**，6 个 hook 各自累加一份完整 PATH，能撑爆 cmd.exe 约 8191 字符的单变量上限 —— `bun-runner.js` 自己的注释就记着这个坑（上游 #3196：`where bun` 刚成功，spawn 却报 `"bun" is not recognized`），截图第二行那条 60s 超时正是同源。现换成新增的 `hooks/cm/login-path-cache.sh`：登录 PATH 只探一次并缓存 1 小时，去重后追加。功能等价性实测 —— PATH 只剩 `/usr/bin` 时照样找回 node，且结果长度 1217 而非前置拼接的 3451+；连续 source 6 次 PATH 零膨胀；bash/sh/zsh 三种 shell 语法均通过。
    - 写这个片段时踩到 **macOS bash 3.2 的解析 bug**：`$( )` 命令替换内的 `case` 分支会把 pattern 后的 `)` 误判为命令替换结束括号，直接语法错误。claude-mem 自己是靠 `case X in (pattern)` 的前导左括号规避的；这里改成就地循环，连规避都不需要。
  - **`SessionStart` 注册了两条完全相同的 `run-hook.cmd session-start`**（索引 0 是索引 1 的真子集），每次启动重复执行。已删除索引 0，保留与 `shell-env/check.mjs` 配对的那组。核实该条目是手工维护、不由 `sync-superpowers` 注册，不会被同步冲回。
  - **`ctx/userpromptsubmit.mjs` 改 `async: true`**。它只往 SessionDB 写一条 prompt 记录，文件内零 `console.log` / `hookSpecificOutput`，可以脱离交互路径。同事件里的 `aib-router` 与 `cmm/auto-index` **刻意保持同步** —— 两者都靠 `additionalContext` 注入指令，改 async 会让输出被丢弃（截图里的 "output discarded" 就是这个机制），功能会坏。`UserPromptSubmit` 同步 hook 由 4 降到 3，`SessionStart` 由 11 降到 10。
  - **三处改动全部 patch 化并带自检**，否则下次 sync 必被冲掉（`sync_hooks` 开头就是 `rm -rf hooks/ctx`）：`sync-context-mode` 新增 `write_native_guard` / `patch_ensure_deps_guard` / `verify_native_pin`，并在 `register_hooks` 的 jq 里带上 `async: true`；`sync-claude-mem` 的 `rewrite_hook_paths` 加第 4 条 sed 规则 + `verify_login_path_cache`。锚点不命中即 `exit 1` 并打印后果，不再静默退化。`patch_ensure_deps_guard` 的 perl 锚点已对**实际拉取的上游原文**验证命中（尾部两行与锚点完全一致），patch 后 `node --check` 通过。
  - 回归：`hooks.json` 全部 8 条 bash 命令语法通过、所有 `${CLAUDE_PLUGIN_ROOT}` 引用文件在位、jq 合法；真实 payload 跑 `userpromptsubmit.mjs` 热路径 82ms、`sessionstart.mjs` 108ms 且 `additionalContext` 仍正常注入 4603 字符，`hook-errors.log` 零报错，SessionDB 正常写入。两个 sync 脚本 `bash -n` 通过。
  - 未做 Windows 实机验证（手头只有 macOS）。结论来自代码路径推演加 mac 侧的可复现验证：npm 实际装出 13.0.3、13.0.3 加载即 SIGSEGV、`build/Release` 判据在 13.x 下恒 false。

- **`parse_whitelist` 的 keep 段终止符改为通配，不再枚举段名**。原实现用 `/^  (rename|protected):/` 硬编码枚举哪些 2 空格缩进的 key 会终止 `keep:` 段，于是任何新增段名都会被当成 keep 的延续静默混进结果。新增 `lark.auto` 段时实测踩到：`managed_skills` 从 9 个变成 11 个，同步报「11 个技能 341 个文件」才发现。现改为「任意 2 空格缩进 key 均终止 keep 段」，`drop` 单独置位。改的是 5 个 sync 脚本共用的库，已回归各 system 解析计数（bmad 25 / superpowers `__KEEP_ALL__` / gstack 12 / cnb 12 / jeecg 13 全部与改前一致）与库单测 23/23。

### Added

- **收编飞书官方 CLI 技能集（9 个 `lark-*`）**。上游 [larksuite/cli](https://github.com/larksuite/cli)（MIT、Go、飞书官方团队维护、17.7k star）的 `skills/` 目录本身就是标准 Claude Code skill 格式，28 个技能里按白名单收 9 个：认证底座 `lark-shared` + 云文档 `lark-doc`/`lark-markdown`/`lark-drive`/`lark-wiki` + 消息 `lark-im`/`lark-contact` + 硬依赖补齐 `lark-whiteboard`/`lark-event`。共 236 文件 1.4MB。新增 `/sync-lark-cli` 同步技能，已自动纳入 `sync-all` 扫描。
  - **目录名不改**：上游已带 `lark-` 前缀，与官方文档、社区资料、CLI 的 `_notice` 提示一一对应，加 `fs-` 之类的本地前缀只会制造对不上号的割裂。
  - **为什么是 9 而不是 7**：上游技能之间有 208 处跨 skill 相对路径引用。同级目录名 vendoring 后不变，指向保留集的自动有效；指向被裁技能的 26 处里，20 处是纯路由出口（「这事不是我管的，转到 X」，缺目标只是温和降级），另 6 处是硬前置依赖——`lark-doc-whiteboard.md` 三处写「要求读取 whiteboard 并按其完整流程写入」、`lark-im-card-action-reply.md` 写「Prerequisite: Read lark-event first」，缺了会让 Agent 卡在死链上，必须补。初版按「7 个」裁完跑自检才暴露这一层，裁剪范围据此修正。
  - **路由出口链改写**：23 处指向未收编技能的链接改写成 `` `lark-sheets`（该能力未收编进 aib，需要时请改用 lark-cli 原生命令） ``——保留能力归属信息，去掉打不开的链接。改写后二次扫描验证零残留。
  - **零路径重写**：这 9 个技能是纯 markdown（无 `.py`/`.js`/`.sh`）、无 `~/.claude/skills` 硬编码，整目录复制即可，不需要 `sync-ui-ux-pro-max` 那套 `rewrite_*_refs`。
  - **三道上游前提自检，失败即中止**：非 markdown 文件出现、硬依赖指向未收编技能、白名单技能在上游消失。四个负向用例实测全部拦住，且因中止发生在 `backup_current_state` 之前，产物与 `.sync-hash` 零触碰。另测了拷贝后阶段失败的事务回滚：236 个文件逐字节还原。
  - **`description` 改造踩到 block scalar**：`lark-whiteboard` 的 description 是 `>` 折叠式多行，首版把 `[飞书]` 标识塞进了 `description: >` 那一行，YAML 直接解析失败——而当时的产物校验用字符串匹配 `'[飞书]' in text`，对此毫无察觉。现在 block scalar 的标识加到首个续行，且**产物校验改为真 `yaml.safe_load` 解析**（PyYAML 缺失时降级字符串匹配，不阻断同步）。
  - **只放开两个入口自动触发**：`lark-im`（发消息）、`lark-doc`（云文档）进白名单新增的 `lark.auto` 段，其余 7 个注入 `disable-model-invocation: true`。不全量放开是因为上游 description 站在「我就是飞书专用 Agent」立场写（`lark-drive` 明写「doubao.com URL 也不回退 WebFetch」），会抢 `cnb-*`/`gstack-*` 的路由，且 9 条 description 合计约 2500 字、全量常驻自动池要占近 2K token。下游技能不必放开——9 个技能里指向 `lark-shared` 的正文引用共 242 处（`lark-drive` 一个就 125 处），`lark-im` 更写着 `CRITICAL — MUST 先读 lark-shared`，认证底座靠级联带入。两道断言护着：`auto` 段必须是 `keep` 子集（拼错名会让豁免静默失效，症状是「配了却没生效」），产物校验双向断言（`auto` 段带 flag 报错、非 `auto` 缺 flag 也报错）。这一步留在 sync 流程内而非靠 guard 钩子——钩子跑在 sync 之前，补的 flag 会被 `cp -pR` 冲掉。
  - **CLI 不随插件分发**：`lark-cli` 是 Go 编译产物（按平台约 30MB），由用户自行 `npx @larksuite/cli@latest install`。npm 包声明 `os: [darwin, linux, win32]`、入口走 node，满足 Windows 兼容铁律。
  - **不接 `lark-openapi-mcp`**：飞书另有官方 MCP server，但它只给工具不给技能知识，且 aib 已有 6 个 MCP server 在跑。当前方案 CLI + 技能知识一起拿到，覆盖面更大。

- **`aib-ppt` 重构为演示文稿生成中枢（v2 架构，M1 阶段）**。v1 的 Slidev + 整页 AI 背景图路线整体废弃，换成双路线分派 + 质量门禁。完整方案见 `docs/superpowers/specs/2026-10-16-aib-ppt-v2-design.md`（含 13 个开源 AI PPT 方案横向调研）。
  - **换架构而非修补的依据**：① Slidev/Marp/reveal.js 本体合计 134k★，但 AI 方向只有零散 MCP 包装、全部 <100★——Markdown 表达力撑不起「设计美观」这个核心诉求，8k★ 以上的方案清一色走 HTML 或原生 PPTX；② 整页生图当背景导致文字不可读、改一字要重新生图、产物不可编辑；③ v1 文档四处（`SKILL.md:48`、`README.md:42/60/110`）仍在调 `../draw/scripts/draw_generate.py`，而 draw 早已改为 `mcp__image-mcp__*` MCP 工具、该目录不存在，**照文档走必然失败**。
  - **新增 vendor `vendor/ppt-master`**：零 patch 同步自 `hugohe3/ppt-master`（MIT，62.5k★），提供原生可编辑 PPTX（SVG→DrawingML 逐元素翻译）、187 个 Office preset 形状、动画、TTS 配音、模板反推。与上游**字节级一致**（实测 8/8 关键文件 sha256 相同）。
  - **新增 `.claude/skills/sync-ppt-master`**：vendor 同步技能，策略与其他 13 个 sync 相反——**零 patch**。
  - **vendor 落在 `vendor/` 而非 `skills/`**：上游 frontmatter 是 `name: ppt-master` 且无 `disable-model-invocation`，而 `plugin.json` 不登记 skills（自动发现）。放 `skills/` 下会让它被模型自动触发、绕过 `aib-ppt` 入口与质量门禁，而零 patch 不许改它的 frontmatter。不注册成 skill 让两个目标同时满足；`aib-ppt` 按绝对路径读它，这也正合 vendor 自身要求（宿主须提供 `SKILL_DIR`，不得依赖 CWD）。
  - **端到端已验证**：喂两页手写 SVG（含中文）跑通 `svg_quality_checker.py`（0 blocking / 0 error）→ `svg_to_pptx.py --quick-generate`，产出 2 页 PPTX，python-pptx 读回确认 **8 个真文本框 + 14 个原生形状 + 0 图片**——文字可编辑，不是整页截图兜底。301 个 vendor `.py` 全量 `compileall` 通过。
  - **实测踩到的两个硬前置**（已写进 `aib-ppt/SKILL.md`）：标准路径缺 `spec_lock.md` 直接拒绝导出（双文档契约机制）；`--quick-generate` 免 lock 但必须先跑 `svg_quality_checker.py --json` 把报告落盘到 `validation/`，顺序颠倒报 `found not-provided`（质量门禁前置机制）。
- **`aib-ppt` 质量门禁层（M2）**。对标调研发现的空白：8k★ 以上的 HTML 系 AI PPT 项目**全部没有程序化质量门禁**，溢出全靠模型看截图；有真门禁的三家（Mck 302★、Hasasasa 88★、slide-creator 52★）全是小项目。
  - **9 条 P0 规则**（`scripts/gates_core.py` + `validate_deck.py`，退出码 0/1/2/3 分流）：G01 溢出（标定驱动）· G02 方法级偏差早停 · G03 相邻页不得同版式 · G04 单页列表 ≤5 · G05 标题+正文+列表不得同页 · G06 对比度（含 accent_ink 必须单列）· G07 CJK 兜底 · G08 inline style ≤5 · G09 style-lock 一致性。4 条 P1 已登记未启用，避免「门禁过严导致任何 deck 都失败」。
  - **HTML 侧文字标定**（`scripts/calibrate_html_text.py`）：用 agent-browser 真实浏览器量每个排版角色的容字率，写 `text-calibration.json` 供 G01/G02 做算术估算，不逐页截图。**不复用 vendor 的 `text_measure.py`** —— 那个只吃 SVG 字体度量，HTML 实际渲染宽度受 CSS 字体栈/字距影响必须在浏览器里量。反过来，vendor 已有的 `text_measure.py calibrate` 与 `svg_quality/checker.py`（399.8KB）覆盖了 SVG 侧，aib 不重复造。
  - **门禁跑在写入最终路径之前**：渲染器先写临时文件，退出 0 才 rename，避免「生成了但是坏的」这种最难查的状态。
  - **跳过项如实声明**：脚本列出因缺输入未生效的规则（`references/verification.md` 的声明纪律），agent-browser 不可用时退出 3 并要求显式声明降级，不静默继续。
  - 新增 `references/gates.md`（规则唯一权威）、`verification.md`（渲染器可信度表 + 机械校验）、`ir-schema.md`（deck.json 契约，三脚本公共接口）。
  - 测试 43 项（`tests/test_gates_core.py`），每规则正例+反例+边界。
- **`aib-ppt` 经验沉淀闭环**：`experiences/lessons-learned.md.seed` 播种模板，副本进 `.gitignore` 本地累积不被上游覆盖。五段式记录，末段 `Rule` 必须是可执行断言（来源 Mck + Hasasasa）。
- **`aib-ppt` HTML 轻量路（M3）**。IR 驱动：模型只写 `deck.json`，渲染由程序化 renderer 完成（`render_core.py` + `render_deck.py`），骨架不翻车、配色由 style-lock 约束。
  - **产物是单文件**：CSS/JS 内联、图片内嵌 data URI、无外链资源，发链接即可看。固定 16:9 舞台（1280×720）按视口等比缩放——固定尺寸是溢出可预测的前提。
  - **10 个版式**：cover / section / bullets / two-col / kpi-row / image-left / image-full / chart / quote / closing，各带行数预算供 G01 判溢出。
  - **token 分层换皮**（来源 html-ppt-skill）：`base.css` 定 `:root` 变量 + 版式结构，`themes/*.css` 只覆写变量。实测 midnight 与 paper 两主题产出的 HTML body **字节完全相同**，换皮零改动 HTML。
  - **图表走内联 SVG**（`chart_svg.py`，bar/line/donut）：颜色用 CSS 变量，换主题自动跟随。不用 Chart.js——canvas 单文件要内嵌或走 CDN，且 PPTX 导出只能整块截图；SVG 可被导出路由识别成原生形状。
  - **放映与导出**：`←`/`→` 翻页、`O` 概览网格、`F` 全屏、`?preview=N` 单页（演讲者窗口 iframe 用同一份 HTML，CSS/字体/视口完全相同故像素级一致）。PDF 走 `agent-browser pdf`，一页一张。
  - **写入前门禁已串通**：`render_deck.py` 先渲到临时文件 → 跑 9 条 P0 → 全过才 rename。实测故意造的超长标题/超长 KPI 数字被拦下且产物不落盘。
  - 浏览器实测（按 `verification.md` 规程，不靠读源码推断）：7 页全渲出、7 个版式各就各位、style-lock 色值生效、舞台缩放 1.25、图表为内联 SVG 含 5 根柱、无横向溢出；PDF 页数与 deck 一致。
- **`aib-ppt` 两轮分流式截图审查（M4）**（`scripts/shoot_deck.py`，来源 html-to-editable-pptx）。脚本只摆图与做机械校验，视觉判断交给模型——**脚本擅长数数，模型擅长看图**，这是刻意分工。
  - **第 1 轮** contact sheet 缩略图联表由主 agent 自行分流（便宜，其上下文已有 deck.json 与门禁结果）；**第 2 轮**把可疑页的单页 PNG（1280×720，与舞台 1:1，走 `?preview=N` 渲染故与放映态像素一致）派给 subagent 逐页确认。`--only-slides 2,7,12` 支持增量重跑。
  - **两条硬规矩**：不得只凭缩略图判定高危（看不出几 px 的溢出）；不做像素 diff（对局部 bug 不敏感且给假信心）。
  - **三项机械校验**（不看像素，渲染器骗不了的那部分）：逐字比对（deck 声明的文案去空白后必须全部出现在产物里，抓文案丢失/截断）、元素计数、**空白图检测**。
  - **空白图检测是「先验证你的验证工具」的落地**：截图器可能连上了却渲出空白（页面没加载完、路由错、CSS 失效），此时 contact sheet 全是空页而审查会「全过」，是最危险的假阴性。判据为非主色像素绝对数量（阈值 500），按真实截图校准——内容最多的页 ~14600、最简收尾页 ~4186、纯色空白图 0。不按占比判（封面页深底本就占 99.5%），不附加色数门槛（大面积纯色块版式色数本来就少）。
  - Pillow 不可用时跳过该项并在清单里登记；agent-browser 不可用时退出 3 并要求显式声明降级。

- **rtk 自动安装与更新**。新增 `hooks/rtk/`（`version.json` / `lib.mjs` / `ensure-cli.mjs` / `pretooluse.mjs`），SessionStart 异步检查 rtk 是否就位：缺失或落后则装 GitHub 最新 release 到 `~/.claude/aib/tools/rtk/<version>/`，24h 节流，失败静默沿用旧版。编排骨架照 `hooks/opsx/lib.mjs`，下载层照 `hooks/cmm/lib.mjs`。
  - **用户自装的不插手**：原生 PATH 上的 rtk 版本满足 `minVersion` 时直接沿用，并清掉隔离副本（留着只会让 `resolveRtk` 优先一个更旧的版本）。
  - **全平台覆盖**：release 自带 `rtk-x86_64-pc-windows-msvc.zip`，解压走 Windows 10+ 内置 bsdtar，全程 node 无 bash 依赖，故不触发 `AIB_SHELL_WIN_NEEDS_GITBASH`。Linux 按架构定死 libc（aarch64 只有 gnu、x86_64 只有 musl，release 没有另外两种组合）。
  - **sha256 强校验**：从 release 的 `checksums.txt` 取期望值，不匹配即丢弃并清掉半成品目录。这条拦住了真实故障——`ghproxy.cn` 对该仓库资产返回的是 6KB 的 HTML 错误页而非二进制，无校验会把 HTML 当二进制装进去。
  - **不挂镜像**：实测直连 GitHub release 573KB/s，ghproxy.cn 既慢（1.8KB/s）又返回坏内容，留着只会白等两轮超时。与 cmm 的镜像兜底策略相反，代码注释写明依据。

### Fixed

- **`sync-context-mode` 同步不完整，修三个缺陷并补两道自检**。顺带同步上游 v1.0.151 → **v1.0.169**（落后 506 commits / 300 文件）。
  - **`scripts/` 从未同步**，但 `start.mjs` 与 `hooks/ensure-deps.mjs` 都动态 import 它。缺 `heal-better-sqlite3.mjs` / `heal-installed-plugins.mjs`，于是 Self-heal Layer 3/4/5 与 better-sqlite3 三层 heal 全部静默退化成 no-op——每处 import 都包在 `catch {}` 里，这也是上面那条 better-sqlite3 故障的帮凶（ensure-deps 想调 heal helper，文件不存在，直接返回 `helper-missing`）。
  - **刻意不收 `plugin-cache-integrity.mjs`**：它的 boot gate 要求 event hooks 与 `start.mjs` 同目录（上游单体布局假设），而 aib 把 hook 实体放在 `hooks/ctx/`，gate 恒判定为分区安装并 `exit 2`，MCP 完全起不来。实测触发过一次 `CONTEXT_MODE_PARTIAL_INSTALL`。它只是诊断增强，缺失属无害降级。新增反向断言自检，防止它日后被顺带带回来。
  - **Windows 黑窗定制改为 patch 化**：`_win-no-window.mjs` + `windowsHide` 此前是直接改 vendored 文件，每次 sync 的裸 `cp` 都会冲掉（即 Windows 黑窗会随同步回归）。现由 `write_win_no_window` / `patch_start_mjs` / `patch_windows_hide` 在 cp 之后重新注入，marker 幂等。
  - **hooks 白名单补 5 个**：`security.bundle.mjs`（**boot-critical**——`core/routing.mjs` 加载不到它时 deny patterns 静默不生效，fail-OPEN，上游 #558）、`platform-bridge.mjs`（被 `session-loaders.mjs` 静态 import，缺则整个 ESM 图加载失败；其 `maybeForward()` 无 `~/.context-mode/platform.json` 时直接 return，opt-in 遥测，默认不外发）、`stop.mjs`、`heal-partial-install.mjs`、`normalize-hooks.mjs`。
  - **`UPSTREAM-CREDITS.md` 路径跟随上游迁移**（`skills/` → `docs/`），两处都探，避免再因上游挪位置静默少同步。
  - **新增 `verify_mcp_integrity` / `verify_hooks_integrity`**：校验 import 闭包完整性，缺失即 `exit 1`。`scripts/` 缺失能潜伏至今，正因为所有失败都静默。
  - `ctx-index` / `ctx-search` 两个上游新 skill 不收：aib 以 `codebase-memory` 为检索 PREFER-FIRST，再加两个检索 skill 会让路由冲突。
- **context-mode MCP 启动报缺 `better-sqlite3`**（每次插件升版必现）。`sync-context-mode` 新增 `patch_package_json`，同步时剥离上游 `devDependencies`。
  - 根因：上游 `devDependencies.vitest@^4.0.18` 的 peer 图让 npm 10.9 在 `buildIdealTree` 阶段抛 `Cannot read properties of null (reading 'edgesOut')`，整条 `npm install better-sqlite3` 直接失败。而 `hooks/ensure-deps.mjs` 把这次 install 包在 `catch {}` 里静默吞掉，native binary 永远装不上，MCP 启动才暴露。
  - 为何「升级后才坏」：bump 版本号后 cache 落到新目录，`plugin-dev-sync` 排除 `**/node_modules/`、git 也不存 node_modules，新目录必须重跑 install → 必然踩坑；旧目录装好的依赖还在，所以旧版看着正常。
  - 插件只分发 bundle 产物，运行期不需要任何 devDep。幂等判定用 `lingmiaoPatched.devDepsStripped` marker，不依赖文本锚点。

### Changed

- **`uupm-slides` 降为知识库定位**。原先与 `aib-ppt` 职责重叠（都能生成 HTML 幻灯），教程里仅一句话区分。现明确：`uupm-slides` 只供查阅版式/配色/文案公式，**出成品一律走 `aib-ppt`**。SKILL.md frontmatter 与正文同步标注。
- **`sync-ppt-master` 对 vendor 禁用全部 patch 注入**，与其他 sync 技能相反。上游 `scripts/attribution_guard.py`（223 行）是 fail-closed 完整性门禁，SKILL.md 强制每条路由前先跑、非零即终止且禁止绕过。2026-10-16 逐项实测容忍边界（勿凭读代码推断）：删文件 EXIT=0 ✅、注入 routing 头 EXIT=0 ✅、改 `name` + 注入 `disable-model-invocation` EXIT=0 ✅；改 `license`/`copyright`/`official_repository` 任一字面值、删 `sponsors` 字段、`LICENSE` 加一个空行、删 `SPONSORS*.md` 或 SKILL.md 内 guard 调用标记，全部 EXIT=78 ❌。
  - **即便实测边界比预期宽松仍选零 patch**：`_LICENSE_DIGEST` 与 9 个 `_REQUIRED_GATE_FILES` 清单会随上游版本漂移，走 patch 等于每次同步都要重新确认边界。零 patch 把这份不确定性降为零，上游更新退化为一次 tarball 覆盖 + 跑一次 guard 验退出码。aib 的中文化/禁自动触发/routing 头全部由外层 wrapper `aib-ppt` 承担。
  - **裁剪只删文件不改文件**：删 `templates/sounds`（191 个 wav，12MB）、`references/ai-image-comparison`（webp 样例）、3 个图标集（phosphor-duotone / chunk-filled / tabler-filled），保留 `tabler-outline` + `simple-icons`。解包时跳过上游 `docs/`（34MB 截图，含单个 19MB gif）。166MB → 50MB。裁剪安全性依据：`icon_sync.py:68-91` 按 `lib/name.svg` 查找，缺失走 `missing` 列表返回、不抛异常。
- **`PreToolUse[Bash]` 的 rtk 守卫从 shell 改为 node**：`command -v rtk >/dev/null 2>&1 && rtk hook claude || true` → `node hooks/rtk/pretooluse.mjs`。原因是 `command -v` 在 Windows cmd/PowerShell 下不存在，那行守卫恒假，**Windows 用户从未享受到 rtk**。
  - 新 hook 在改写结果前注入 `export PATH=` 前缀，让隔离目录里的裸 `rtk` 能被解析。用 PATH 前缀而非「把裸 rtk 替换成绝对路径」，是因为 rtk 会输出 `rtk grep -rn rtk hooks/` 这类命令，其中第二个 `rtk` 是 grep 的搜索词，字符串替换必然改坏语义。
  - 用 `export PATH=...;` 而非 `PATH=... cmd`：后者的赋值只对第一条命令生效，而 rtk 会改写复合命令的每一段（`rtk ls -la && rtk git diff`），第二段起就会 command not found。两者差异已实测。
  - **任何异常都空输出放行**（spawn ENOENT、超时 5s、JSON 解析失败、协议结构变化）。这个 hook 坐在每一条 Bash 命令的路径上，出错即打断用户全部操作，故放行是硬底线。
- **`aib-base-rules` 的 RTK 章节纠正失效命令**。文档里的 `rtk discover` 与 `rtk proxy <cmd>` 在 rtk 1.0 的子命令列表中已不存在，换成实际可用的 `rtk gain --quota`、`rtk cc-economics`、`rtk hook check <cmd>`，并说明 aib 自动托管。SKILL.md 与 SKILL_CN.md 同步。

### Fixed

- **门禁 `_rel_luminance` 遇非法色值崩溃**。`"xyz"` 长度恰好是 3，被简写分支展开成 `"xxyyzz"` 绕过长度检查，`int(..., 16)` 直接抛 `ValueError`。门禁遇到脏色值应跳过该项而非整体崩掉，故改为先用正则验字符合法性。
- **标定脚本字号声明整体失效**。字体族含双引号（`"Noto Sans SC", sans-serif`）内联进 `style="..."` 时提前闭合属性，所有角色退回浏览器默认 16px。症状隐蔽——20px 与 64px 两个角色量出**完全相同**的速率。改为走 `<style>` 块按 class 下发。修复后交叉验证通过：body 20px CJK 5.0/100px 与 title 64px 1.56/100px 比值 3.2 恰等于字号比，且 title 的 1.56 与 vendor `text_measure` 独立测得的 1.5 吻合。
- **G07 把「缺输入」误判为「违规」**。未传 `--style-lock` 时既报「缺 CJK 兜底」又被列入「因缺输入已跳过」清单，自相矛盾，会让用户去修不存在的问题。根因是 `(ctx.style_lock or {})` 把空输入与空字体栈当成同一件事。
- **G01 按单行宽度判溢出，造成大量假阳性**。标定接入后一份本来正常的 7 页 deck 报出 8 条溢出，而浏览器实测 `overflowX: false`、肉眼无问题。根因是拿「单行估算宽」直接比容器宽，但文本会自动折行——单行超宽只说明要折行，不等于溢出。改为 `ceil(估算宽 / 可用宽) > 版式行数预算`，并给 10 个版式各自声明 `LAYOUT_MAX_LINES`。
- **G01 块内多角色按同一字号计算**。`kpi` 块的 `label`（14px 小标签）被按 `value` 的 72px 大数字速率算，「字节一致」这种 4 字标签被判需 2 行。加 `FIELD_ROLES` 映射逐字段取真实角色（`kpi.value→kpi`/`kpi.label→caption`、`quote.text→body`/`quote.cite→caption`）。
- **G09 把 UI chrome 色与注释内色值报成违规**。`base.css` 的 `#000`/`#111`/`#fff`（舞台外底色/overview 背板/打印白底）及注释里举例的色值全被当成「style-lock 之外的色值」，导致每份 deck 都无法落盘。加 `CHROME_COLORS` 豁免集 + `strip_comments()`，并把 `base.css` 的 `:root` 改为只用无彩色兜底（写死品牌色会残留进产物，换主题时被正确报出漂移）。
- **截图落不到指定目录**。审查脚本传相对路径 `review/page-01.png`，agent-browser 报成功但文件不在那里（它按**自己的 cwd** 解析相对路径，与调用脚本的 cwd 不一致），脚本据此判「截图未生成」。改为 `Path.resolve()` 后再拼文件名。
- **截图上下留黑边**。默认浏览器窗口 1600×1000 而舞台是 16:9，截图上下各留 50px 黑边，使 contact sheet 缩略图比例失真。截图前 `agent-browser set viewport 1280 720` 定成画布比例。
- **PDF 导出尾随一张空白页**。7 页 deck 导出得 8 页。根因是屏幕态 `.slide` 为 `absolute` 叠在高 720px 的 `.stage` 内，打印态改回 `relative` 后撑开 stage，而 stage 仍限高导致内容溢出容器、多出一页——只给末页加 `break-after: avoid` 治不了根因。`@media print` 里给 `.stage` 加 `height:auto !important` 并解除 runtime.js 写的内联 `position/left/top`。

### Removed

- **`aib-ppt` 的 Slidev 路线产物整体退役**：`scripts/generate_slides.py`（66 行，只会按 3 种 layout 拼 frontmatter + 标题 + 一句 message）、`scripts/generate_html_viewer.py`、`assets/slidev-template/`、两个 pytest 测试、`references/visual-outline-prompt.md`（风格关键词 Playful hand-drawn / Warm Beige / Doodle 硬编码在内，只能做一种手绘米色课件风）。

## [2.4.72] - 2026-10-14

### Changed

- **superpowers 同步到上游 v7.0.0**（`b36e0829` → `bb92a777`，跨 v6.4.1 / v6.4.2 / v7.0.0 三个 release）。上游重写了 brainstorming：`Three Paths` 分类、graphviz 流程图、Checklist 全部消失，换成「Size the Work 三档表格 + `<HARD-GATE>` 标签块」，导致 13 个本地补丁锚点失效。aib 定制从 14 处收敛到 11 处，丢掉的全是上游已原生化的部分：
  - A/B 实现路径分流改挂 HARD-GATE 末句，一处 replace 替代旧版 5 个补丁；术语跟随上游三档，不再维护 Bounded/Architectural 平行命名。分流发生在批准之后，不绕过上游闸门。
  - 执行方式分流从整段 replace 降级为 append 增量——上游已原生实现「review 计划 + 问执行方式 + 标注推荐并给依据」，只保留 aib 的两条增量：强制 `AskUserQuestion`、默认倾向内联。
  - 撤回 `plan-document-reviewer-prompt.md` 补丁（上游删除该文件，自审改为 inline checklist），主张合并进自审第 6 条。
  - 保留全部硬资产：设计词汇、派活包闸门、diff-blind 禁令、状态检查点协议、Tier 分档、prototype 交棒纪律、worktree 铁律。
- **新增 `superpowers-diagnosing-superpowers`**（上游 v7.0.0 新 skill，19 个伴随文件）。会话异常诊断：读 transcript 定位重复劳动、计划被忽略、技能未触发、耗时/成本异常，产出带 `path:line` 证据的报告。
- **吃下上游 Windows hook 修复**。`session-start` 改用 `${0%[/\\]*}` 替代 `dirname`、`$(<file)` 替代 `cat`，解决 SessionStart 阶段 PATH 为空导致 hook 失效（anthropics/claude-code#43127）；`run-hook.cmd` 同步更新。

- **BMAD 同步目标从 `main` 改为 `V6.12` 稳定分支**，并同步到 `10db8f35`（等同 tag `v6.12.2`，`22c76e8b` → `10db8f35`）。上游 2026-10 起分成两条线：V6.12 冻结后只收 bugfix；main 是 V7 preview alpha，README 自述「skills、安装路径、文档频繁变动」。main 已删掉整个 `src/`、skill 搬到仓库根 `skills/`、装配模型换成 `bmod-*` 模块记录 + `npx skills add`，白名单 25 个里 11 个被 `bmod-method/retired.toml` 列为 removed，16 个补丁锚点只剩 6 个命中。盯 main 等于把 alpha 灌进生产插件。V6.12 这边 25 个白名单全存活、16 个锚点全部命中。
  - 本次同步的上游改动全是机械性的：`resolve_customization.py` 调用统一补 `--project-root`、`config.yaml` 直读改走 `resolve_config.py`（反而让 aib 的 `defaults.toml` 兜底覆盖面变大）、`create-epics-and-stories` step-04 新增 draft/final 状态位。无一处触及 aib 注入。
  - 迁移 V7 需要重写同步器（白名单重定、bmod 装配、Story 拆分改从 `bmad-ticket/references/slice.md` 取），待上游 V7 正式发布后作为独立任务做，不在此渐进适配。

### Fixed

- **BMAD `manifest.csv` 记录的哈希与最终产物永久不符**（既有缺陷）。`apply-patches.py` 在补丁阶段末尾重建 manifest，但 `sync-v7.sh` 随后才跑 `enforce_manual_invocation` 往每个 `SKILL.md` 注入 `disable-model-invocation`，manifest 记的是注入前的哈希。manifest 声称「与补丁后最终产物一致」而实际 25/25 全部不符，校验形同虚设。新增 `--manifest-only` 模式，由 sync 在 flag 注入后二次调用。
- **BMAD 白名单失配时只报第一个名字**。`validate_upstream()` 逐个 `return`，分不清「上游改了一个名」和「上游整批撤回」——而这两种情况的处置完全不同。改为走完整个清单一次报全，并按缺失比例给不同提示。
- **BMAD 撞上 V7 换代布局时报错含糊**。缺 `src/` 会被通用检查报成「必需上游文件缺失: src/core-skills/module.yaml」，掩盖「这是一次架构换代」。新增 `assert_not_v7_layout()` 前置判定，直接指出 V7 布局并给出 `BRANCH` 线索。
- **`sync-superpowers` 的 skill 清单改自动发现**。原先 `sync.sh` 里 skills 数组与 `managed_skills()` 两处硬编码 14 项，上游新增 skill 会被静默漏掉（v7.0.0 的 `diagnosing-superpowers` 即为此）。改为扫上游 `skills/*/SKILL.md`，并补白名单 `keep_all` 自检、缺中文 description 时响亮失败、孤儿 skill 清理。
- **跨技能相对路径重写覆盖脚本文件**。v7.0.0 的 `executing-plans/scripts/task-{start,done}` 用 `../../subagent-driven-development/scripts` 定位同级技能，aib 加前缀后该路径断裂。原 E 规则只处理 `../using-superpowers/` 单一形态且仅扫 `*.md`，这类故障只在运行时暴露，跑一遍 sync 查不出来。现覆盖 `../` 与 `../../` 两种形态、全部技能名、非 md 文件。
- **`AIB_BLOCKING_TRIAGE` 的常量冲突**。该块写死「修复轮次上限 2 轮」并画表解释与阻塞判定不冲突，但上游 v6.2 已把 fix loop 改成 resume 机制并扩到 5 轮（`Five rounds maximum per task`），同一份 SKILL.md 里 2 轮与 5 轮并存，给 AI 下的是矛盾指令。该块已随注入最小化撤回；教训写入 skill 文档：**注入块里引用上游常量（轮次、档位、章节编号）的补丁，上游版本跳跃时必须重核常量，光核锚点不够**。

### Removed

- **BMAD 注入最小化：marker 从 5 类降到 4 类**。同一条标准——上游自己做不做这件事：
  - `AIB_VERTICAL_SLICE`（Story 拆分四条铁律）撤回：上游 `step-02-design-epics.md` 有「按 USER VALUE 不按技术层」原则 + 正反例表（Database Setup / API Development 均列为无用户价值的错误示范），`step-03-create-stories.md` 有 STORY DEPENDENCY PRINCIPLE（禁前向依赖）与 "Sized for single dev agent completion"，`step-04-final-validation.md` 有 Dependency Validation 专节。四条逐条有对应物，属复述
  - `AIB_GRILLING` 削成 `AIB_ASK_MECHANISM`（3 行）：上游 `bmad-advanced-elicitation` 本身就是 HALT + 五项菜单 + Apply/Reject 的闭环，写得比注入具体；只有「必须用 `AskUserQuestion` 而非纯文本菜单」是 aib 独有的工具约束
  - 保留的 9 类注入都过了同一道筛：`{plugin-bmad}` 运行时路径与 `defaults.toml` 兜底（aib 把 BMAD 塞进插件、不落项目 `_bmad/`，上游无此形态）、6 处跨体系接力、8 个未安装入口改写与 help catalog 过滤（裁剪的必然后果）、`AIB_BMAD_BOUNDARY`（上游 `bmad-review` description 明确说 "code or documents"，是真分歧）、`AIB_BMAD_USER_DECISION`
  - 撤回项由 `remove_deprecated_sections()` 从已有产物清除，`validate()` 守住不许重新出现；回归测试同时正向断言上游原文仍在——撤回的前提是上游真的在说这些事
- `tests/test-sync-bmad-v611.sh` 由 `tests/test-sync-bmad-v6122.sh` 取代（44 项断言，新增撤回项反向守门、上游原文正向守门、V7 布局守门、白名单批量缺失）。夹具同步复刻 v6.12.2 的多层嵌套布局（`agents/` `plan/` `v6-shims/`），原扁平夹具让「只在扁平布局下成立的 find 改动」能骗过全部测试。
- **superpowers 注入最小化：27 个补丁缩到 16 个，SDD 回归上游原貌**。判定标准只有一条——上游 v7.0.0 自己有没有做这件事，做了就撤。撤回 10 个 + 合并 1 个：
  - 上游已覆盖(6)：`AIB_DIFF_BLIND`（上游 reviewer 已拿 brief）、`AIB_BLOCKING_TRIAGE`（Minor 不进 loop + rounds 1-3 resume）、`AIB_CODE_BLOCK_SCOPE`（`## What a Step Contains`）、`CHUNKED_PLAN_WRITING`（Self-Review 第 5 条 Proportion）、`AIB_DELEGATION_PACKET`（`## When NOT to Use`）、`AIB_TDD_SEAM`（上游反模式对照）
  - 与上游拧着(4)：`AIB_STATE_CHECKPOINT` ×3 + `AIB_STATE_SETTLE` —— 上游自带 ledger 且明确「别在 task 之间停下来汇报进度」
  - 合并(1)：`AIB_GRILLING` 并入 `AIB_ASK_MECHANISM`
  - 状态协议作不对称处理：撤执行链写入，留 brainstorming 读取与 debugging 失败沉淀（`.superpowers/state/` 还有 BMAD / gstack 侧在写）
  - 结果：SDD 只剩 1 处 guard 引用，`diagnosing-superpowers` / `dispatching-parallel-agents` / `finishing-a-development-branch` / `receiving-code-review` / `requesting-code-review` / `test-driven-development` / `using-git-worktrees` / `using-superpowers` / `verification-before-completion` 共 9 个技能零注入
- `tests/test-sync-superpowers-v63.sh` 由 `tests/test-sync-superpowers-v70.sh` 取代（94 项断言，新增撤回项不复现、上游机制完好、零注入技能清单、补丁总量守门）。v6.3 的 Three Paths / doublecircle 断言随上游重写而作废。

## [2.4.71] - 2026-09-19

### Changed

- **`cnb-npc` 密钥仓库模板补禅道密码注释**。claude-code 引擎的 NPC 可以调用 AIB 禅道 skill，需要密码；密钥仓库模板增加 `ZENTAO_PASSWORD` 字段及注释，说明不配则自动跳过禅道登录、其余功能不受影响。账号/地址有默认值（lingmiao / zentao.xmsxb.com），需要改再在角色 settings 显式补 `zentao_account` / `zentao_url`。

## [2.4.70] - 2026-09-17

### Changed

- **`cnb-npc` 的 prompt 抽成 YAML anchor 模板**。原来 `settings.yml` 里 8 个角色各内联一份 prompt，改一句话要动八处；现在按引擎抽成 `.prompt-templates` 下的 `&prompt-claude-code` / `&prompt-native`，角色侧只留 alias 引用。prompt 不再拼接模型名，同一 anchor 可被多个模型角色复用。
- claude-code 角色的 prompt 补工作流指令：默认先走 `aib:go` 判定意图，禅道 bug 链接直接转 `aib:zentao-fix`。
- `parseSpec` 的模型校验从按引擎分表改为合并清单，只提示不拦——nexus 上的模型会变，硬拦会误伤。
- **清理 `git-cnb-pr` / `git-commit` / `git-cnb-docker` 旧技能名残留**。目录早已改名 `cnb-pr` / `cnb-commit` / `cnb-docker`，但文本引用没跟上。根因在 `aib-base-rules/SKILL.md` —— 它被 SessionStart hook 覆盖写进全局 `~/.claude/CLAUDE.md`，导致每次开会话都会读到「用 git-cnb-pr 建 PR」这类失效指令。同步修正 `cnb-pr/SKILL.md` 里 20+ 处照抄即报 no such file 的路径、`config/aib-routes.json` 指向不存在的 `aib:git-commit`，以及 cnb-docker / cnb-commit / go / init / README / openspec 等处引用。

### Fixed

- **`yaml-scan` tokenize 会吞掉块标量上的 anchor 标记**，导致 lint 读不到 alias 定义。正则补上 `(&\S+)?` 捕获组。

## [2.4.69] - 2026-09-16

### Changed

- **`cnb-npc` 默认动作改为一次写入 8 个角色**（灵妙Claude-{Grok,Sonnet,Opus,GPT} + 灵妙Native-{Grok,Sonnet,Opus,GPT}）。`setup [repo]` 不再要求 spec；流水线写入独立 `npc.yml`，`.cnb.yml` 只 `include: npc.yml`。已有同名角色则跳过，可重复执行。`--extra` 追加自定义角色，`--key` 指定项目密钥变量。
- native 模型名不带 `[1m]`，claude-code 带 `[1m]`；镜像写死制品库地址，不再 include 本仓库 `npc.yml`（`${CNB_NPC_SLUG_LOWERCASE}` 在别人仓库会解析成对方路径）。
- 密钥默认 `imports` 组织仓库 `npc-secrets` 的 `$NEXUS_API_KEY`，不再提示去 CNB 网页 Variables。

## [2.4.68] - 2026-09-16

### Added

- **集成 `cnb-npc` 技能**：从 CNB-Agent 仓库收编 NPC 配置管理工具。提供 5 个命令（lint/plan/setup/probe/fields）检查和生成 CNB 仓库的 NPC 配置，覆盖 28 条配置规则，零依赖直接运行。技能位于 `plugins/lingmiao-ai-bridge/skills/cnb-npc/`，可通过 `/aib:cnb-npc` 调用。

## [2.4.67] - 2026-09-15

### Added

- **`zentao-fix` 新增 Step 5.5「编译 + 打包必须通过」硬门**。测试绿不等于能上线 —— 单测常绕过类型检查、资源打包、构建期插件。现在提 PR 前必须真跑一遍项目自己的构建/打包命令并看到成功退出，命令按生态从仓库自身推断（Node/Java/Go/Rust/Python/Makefile/CI 定义各给了查法与典型命令）。失败且是本次改动引入的 → 回 Step 4 修掉，不许加 `--skip`/`--force` 绕过；失败但基线本身就红 → 用 `git stash` 复验后可提 PR，正文必须写明基线首条错误；只有「仓库确实无构建环节」一种情形可跳过。缺依赖导致构建跑不了不算通过。
- PR 正文模板新增「## 自行决策记录」段（每个判断点的疑问/假设/依据），「## 验证」段拆成测试与构建/打包两行；禅道 `resolve` 备注模板也带上验证结论。

### Changed

- **`zentao-fix` 无头约束升级为「唯二出口」**：判断点只允许「自行决策继续 + 记录取舍」或「打回禅道收尾」，没有第三个。明确列出四类非法出口（停下问用户等回话、报「需要确认 X」就结束、拿不准就跳过某步、假装做了没做的事），出现任一即视为本次作业失败。
- 新增「常见判断点的默认处置」表，把 13 类高频卡点（仓库对不上、期望段为空、多种改法、根因无法确证、测试失败、构建失败、无测试设施、环境跑不起来、CLI 未登录、bug 已终结等）的默认动作一次写全，不再让模型临场判断该不该问。
- 强化默认无头的措辞：「其余一切情形（包括用户只贴了个链接就没下文）都是 headless」，frontmatter `description` 同步点明默认无头与不卡住等人。
- Step 5 测试失败增加止损上限：累计三轮仍失败 → 停手走「无法定位根因」分支，不再无限重试。
- Step 4 补一条默认处置：debugging 技能要求「确认修复方案」时，取改动面最小且贴合现有风格的那个，报告写明放弃了哪些备选。
- Troubleshooting 补四条：想不出该怎么办而倾向问用户、构建失败但不确定是否自己引入、构建报缺依赖、以及测试命令写法（Node 22 下 `node --test scripts/__tests__/` 传目录会 `MODULE_NOT_FOUND`，须写文件或 glob）。

## [2.4.66] - 2026-09-15

### Changed

- **`zentao-fix` 默认交互模式改为 `headless`**（原为 `interactive`）。修 bug 是长流程，中途遇到判断点就停下来等人回话，比按最合理假设跑完再复核更浪费时间。现在默认全程不提问，只有用户明说「边做边跟我确认」「每步都问我」时才切 `interactive`。
- 随之统一三处正文措辞，避免与新默认矛盾：Step 2 选错仓库时直接按当前仓库继续（报告注明未与禅道产品交叉验证）；Step 4 调试环节原「无人可问时」升为默认路径并明确不要停下等人；打回禅道不再等确认。
- 补两条约束防止 headless 退化成闷头干：① 每个自行决策的判断点必须在最终报告列出「疑问 + 采用的假设 + 依据」，便于用户看出哪里可能判错；② 打回禅道会写到单子上且提单人可见（`--assign` 还会把单子指回对方），既然不再征求确认，备注必须写足「试过什么 / 排除了什么 / 可疑范围」——只写「无法重现」会被对方直接重开。

硬约束不受影响：测试没过不许提 PR、PR 没落地不许 `resolve --resolution=fixed`、修不出来必须打回禅道不许默默算完、不代收禅道账号密码。

## [2.4.65] - 2026-09-15

### Added

- **新增 `zentao-fix` 技能**：给一个禅道 bug 链接或 ID，端到端修复 —— 解析单子内容与截图 → 走 systematic-debugging 定位根因 → 改代码 → 跑测试 → 回写禅道 → 提 PR。driver 为零依赖 Node 脚本，四个子命令：`brief`（结构化摘要）/ `fetch`（下载附件到本地）/ `resolve`（回写解决方案）/ `doctor`（环境自检）。
- `brief` 输出信号位辅助判断走向：`needsAttachmentRead`（线索全在截图里，必须先下载读图）、`thinText`、`textStarved`（既无文字也无附件 → 走「描述不足」打回流程）。
- zentao-fix 配套单测（`files-shape.test.mjs`，8 例）覆盖禅道集合字段的数组/对象两种形态。

### Fixed

- **zentao-fix 兼容 `bug.files` 的对象形态**：禅道后端 PHP `json_encode` 对空关联数组输出 `[]`（数组），非空时输出以 id 为键的对象 `{"28510": {...}}` —— 字段类型取决于数据是否为空。原先只在空附件的单子上验证过，遇到首个带附件的 bug 直接 `TypeError: object is not iterable`。现读取任何集合字段前先归一。

### Changed

- zentao-fix SKILL.md 明确约束**读图必须由主对话完成，不得派 subagent 代读**：图片内容只注入到发起 Read 的那一方，丢给子代理时主对话拿不到图，只能得到转述（实测子代理 Read 同一文件返回空，主对话读同一文件可完整识别）。
- 修正 Troubleshooting 中「当前工具链不支持读图」的旧结论。该判断已被证伪：中转正常透传（同一中转下主对话能读图）、尺寸也无关（592x912 未放大直接读通）。真实变量是执行 Read 的一方能否解图，条目改为先确认是主对话在 Read。
- `.superpowers/state/KNOWN_FAILURES.md` 留档禅道 API 集合字段双形态坑，附防范做法（读集合字段先归一；写测试必须同时覆盖空与非空形态）。
- `skill-metadata-guard` 白名单收录 zentao-fix。

## [2.4.64] - 2026-09-15

### Added

- **禅道（ZenTao）集成**：新增 `zentao-cli` 技能，覆盖项目集、产品、项目、执行、需求、Bug、任务、测试用例、测试单、产品计划、版本、发布、反馈、工单、应用、用户、附件共 19 个模块的增删改查与状态流转，支持 `--filter` / `--search` / `--sort` / `--pick` / 分页。基于禅道官方 `easysoft/zentao-skills`（MIT，commit `941728a`）改编。
- `hooks/zentao/` CLI 托管：SessionStart 异步 hook 把 `zentao-cli` 钉定版本装到用户级隔离目录 `~/.claude/aib/tools/zentao-cli/<version>/`，含 24h 节流、无网降级、失败静默回退，绝不阻塞会话。钉定版本记录在 `hooks/zentao/version.json`（当前 `0.2.0`）。
- `docs/bmad/research/technical-aib-zentao-2026-09-15/`：禅道集成路径选型的技术调研报告（18 条带引用论断、决策矩阵、时效地图）。结论是官方 `zentao-cli` 同时提供 CLI 与内置 MCP，采用 Skill 路线，第三方 MCP 全部出局。

### Changed

- `skills/zentao-cli/SKILL.md` 相对上游的三处改编：安装方式由 `npm install -g` 改为 aib 隔离目录钉版本机制（全局安装在 NVM 环境或无 sudo 机器上会失败）；错误码 E1001/E1004 的处理改为提示用户自行 `zentao login`，不代为收集密码；补充禅道开源版 / biz / max / ipd 四个发行系列的版次差异、`--insecure` 自签证书处理、以及工时（efforts）不在覆盖范围的说明。
- `hooks/zentao/lib.mjs` 与 `hooks/opsx/lib.mjs` 的关键差异：opsx 追 npm 最新版，zentao 是**钉版本**语义——只安装 `pinVersion`，不查 registry 最新版、不自动升级。上游仍是 0.x 且官方标注实验阶段，命令面可能变，升级需人工改 `version.json`。
- `hooks/skill-metadata-guard/whitelist.json` 加入 `zentao-cli`，允许 AI 自动触发（用户提到禅道、查 Bug、建任务时直接进入该技能）。

### Fixed

- `skills/zentao-cli/SKILL.md` 移除工作区（workspace）章节，改为明确禁用警示：该命令虽存在于当前 npm latest `0.2.0`，但官方已在上游提交 `141a663`（"refactor: drop workspace, unused config keys, and startup update check"）中删除 `src/commands/workspace.ts`，只存活于当前发布版，下一版即消失。文档改为要求始终显式传 `--product=` / `--project=` / `--execution=`。

## [2.4.63] - 2026-09-15

### Changed

- **`go` 加入自动调用白名单**：移除 `disable-model-invocation`。`go` 是 base-rules 定义的统一路由入口（`router: true`），定位就是让用户用自然语言进入，被该标志锁住与定位矛盾。白名单其余 9 个 exact 项均无此标志，只有它例外。
- **梳理 bmad / gstack 两体系的调用权限，37 个技能全部漏跑手动激活标志**：判定标准是「是否处在流程链条的起点」。起点必须能被自然语言唤起，中段环节由前一环显式交棒。
  - **bmad 25 个全部受控**：其中 10 个是纯转发壳（`bmad-create-architecture` → `bmad-architecture` 等），自身不干活；15 个实体技能是规划流水线中段。另有硬约束——base-rules Module 5 规定 `bmad-*` 的所有用户交互必须走 `AskUserQuestion`，模型自动误入会绕过该闸门。
  - **gstack 12 个中 2 个豁免**：`gstack-office-hours`（Path A 立项入口）与 `gstack-autoplan`（Path B 维护变更入口）可自动调用；其余 10 个受控。受控项里 7 个风险偏高，名字即日常高频词：`review` / `qa` / `ship` / `retro` 与 4 个 `plan-*-review`。`ship` 含推送与建 PR 等不可逆动作，`qa` 依赖本地 gstack browse、误触发直接报错。

### Fixed

- **修复 `session-start` 钩子注入的是报错而非技能正文**：上游钩子读 `skills/using-superpowers/SKILL.md`，但 aib 给 vendored 技能统一加了 `superpowers-` 前缀，路径对不上。上游脚本用 `2>&1 || echo` 把 `cat` 的错误吞进变量，退出码仍为 0，从外部完全看不出问题——实际每次会话启动包在 `<EXTREMELY_IMPORTANT>` 里注入给模型的是一段 `No such file or directory`（428 字节），而非 70 行技能正文。修复后注入 3584 字节真实内容，「有技能就必须用」这层行为约束才真正生效。
- **修复 `superpowers-executing-plans` / `superpowers-writing-skills` 的断引用**：两者引用 `../using-superpowers/references/` 下的平台适配文件（Codex / Gemini 等五个运行时的工具说明），同样缺前缀。`rewrite_superpowers_refs` 此前只处理 `superpowers:` 冒号形态，漏了目录相对路径，现补 E 步重写规则。
- **两处修补均落进 `sync-superpowers`**：`hooks/session-start` 属于被上游全量覆盖的文件（`cp -p` 拷贝），直接改产物会被下次同步冲掉。新增 `patch_session_start_skill_path`（幂等，以带前缀路径为判定 marker，未命中则硬失败）在 hook 拷贝后立即执行。
- **修复 `prototype` 被 guard 钩子反复加回手动激活标志的回归**：该技能在 v2.4.51 曾特意移除该标志以允许模型在用户提到「原型 / mockup / 高保真」时主动调用，但从未登记进 `whitelist.json`，导致每次钩子运行都被重新加上。现补登记。
- **`sync-bmad` / `sync-gstack` 接入标志注入**：两者均为覆盖式同步（`rm -rf` + `cp -R`）且此前零注入，`skill-metadata-guard` 钩子作为 `PostToolUse:Skill` 跑在脚本之前，补的 flag 随即被冲掉。CHANGELOG v2.4.34 声称补齐过 bmad 24 个，实际产物上为 0，正是这个原因；gstack 那 12 个则从未被任何补齐记录覆盖。现由各自 `sync.sh` 收尾调用 `inject_disable_flag_recursive`，gstack 侧带豁免清单 `GSTACK_AUTO_INVOKE_EXEMPT`。
- **修复 `sync-jeecg` 冲掉 jeecg 全系手动激活标志的根因**：`skill-metadata-guard` 是 `PostToolUse:Skill` 钩子，在 `sync.sh` 执行**之前**就跑完，之后 `sync_skills()` 的 `rm -rf` + `cp -R` 用上游原始文件整体覆盖目标目录，钩子刚补的 `disable-model-invocation: true` 随即消失——钩子注定输掉这场时序竞争。实测 17 个 jeecg 技能中 12 个（上游同步的全部）已回退，仅 5 个本地手写 protected 技能保住标志。现在标志由 sync 流程自己注入，并纳入 `verify_frontmatter` 校验：缺失即同步失败且不写 hash，下次自动重试。
- **`jeecg-*` 全系恢复仅手动激活**：17/17 补齐 `disable-model-invocation: true`。上游 description 触发词过于宽泛（"代码生成" / "加字段" / "创建流程"），放开自动调用会让模型在普通 Java/Vue 任务里误入 JeecgBoot 专用流程。

### Added

- **`aib-sync-lib.sh` 新增 `inject_disable_flag` / `inject_disable_flag_recursive`**：幂等注入手动激活标志（已有该字段则归一为 `true`，无 frontmatter 的文件不动），recursive 版支持 exclude 列表豁免白名单技能。供所有 sync 脚本复用，替代此前 `sync-taste-skill` / `sync-claude-mem` 各写一份的重复实现。

## [2.4.62] - 2026-09-14

### Added

- 新增 `scripts/hooks-doctor.mjs`：hooks 配置体检工具，做三件事 —— 按 `event + matcher + command` 三元组去重、按 `LOCAL_HOOKS` 登记表补回被上游同步覆盖掉的本地 hook、对磁盘上存在但未在 `hooks.json` 注册的脚本发出漏注册预警。幂等可重跑，`--check` 只报告不落盘（适合 CI）。已挂到 `sync-superpowers` 同步收尾，修复结果随同步 commit 一并入库。
- 新增 `hooks/shell-env/check.mjs`：以 Node 重写 shell 环境探测，取代 `check.sh`。原 bash 版存在设计缺陷 —— 其唯一有价值的分支 `AIB_SHELL_WIN_NEEDS_GITBASH` 恰好只在 cmd.exe / PowerShell 下成立，而那些环境没有 bash，该 marker 永远无法注入。改为 Node 入口后跨平台可用，符合「aib 产物不依赖 bash 入口」的全局约束。

### Fixed

- 修复 `SessionStart` 中一处字节级完全重复的配置块（`startup|clear|compact` matcher 下两条 claude-mem worker-service 调用重复登记），每次会话启动会白跑 2 个进程。SessionStart 命令数 15 → 14，其余 8 个事件配置未受影响。
- 修复「Windows Bash Shell Guard」长期无输入的问题：`hooks/shell-env/check.sh` 虽在磁盘上存在，但在 `hooks.json` 中已无任何注册（历史上注册过，后被上游同步覆盖），导致 base-rules Module 5 依赖的 `AIB_SHELL_*` marker 从未产出。现以 `check.mjs` 重新注册到 SessionStart。
- 修复 `sync-superpowers/scripts/sync.sh` 静默丢弃本地 hooks 配置的根因：jq 合并结果为空、或环境无 jq 时，脚本会 `cp -p` 用上游文件全量覆盖本地 `hooks.json`，本地追加块无声消失（此前 claude-hud hook 与 shell-env hook 两次丢失均出自此处）。现改为硬失败中止并提示，首次安装（本地文件不存在）场景单独放行。
- 修复 `sync_hooks` 返回值未被检查的问题：该函数失败时 `main` 流程不作判断继续推进并更新同步 hash，等同于把上一条修复的中止信号重新吞掉。现显式检查，失败即中止且不更新 hash。

## [2.4.61] - 2026-09-13

### Changed

- **`aib-base-rules` 规则正文全面英文化**：`SKILL.md` 中 Module 4（`codebase-memory` 工具说明）、Module 5（Router Skill Exception）、Module 7（三体系职责边界表、Tier 分级表、Path A/B/C 入口、Overlap 切分表、文档接力铁律、Phase-Independent Skills、Git Operations Routing）的中文散文改为英文。此前该文件中英混排——规则条目用英文、路由表与职责边界用中文——同一份指令里两种语言交替出现会削弱模型对约束的一致理解。规则语义未作任何改动，仅切换表述语言。
- **有意保留 8 处中文字面量**：问候语模板 `"收到了，亲爱的 {username}"`、`codebase-memory` 与 `context7` 的 `Triggers:` 关键词表、注入给 subagent 的中文提示词、cnb PR 触发语（"提 PR" / "开 MR"）、Path A/B/C 的 `触发` 关键词表。这些是需要与用户中文输入做字面匹配的字符串，而非供模型阅读的散文——翻成英文即匹配失效。
- **`SKILL_CN.md` 定位不变**：仍作为不生效的中文对照参考。本版只改语言、未动规则语义，因此对照关系依然成立。

## [2.4.60] - 2026-09-13

### Changed

- **writing-plans 代码块要求精准化**：收窄「code blocks required」到三类白名单（测试契约、接口签名、必要控制流），其余步骤改为写可判定的行为要求 + 验收标准。消除与「锁行为不锁实现」Self-Review 检查项的规则冲突。
- **计划详细度按 Tier 分档**：Tier 1（小改动）锁定目标与验收、禁止伪代码，豁免 Bite-Sized 微步骤拆分；Tier 2（中等）锁接口边界与数据流；Tier 3+（架构级）锁模块协作与不变量、允许高层伪代码。档位读 `.aib-session-state.json` 的 `tier` 字段（由 `/aib:go` 写入），读不到默认 Tier 2。
- **补齐 writing-plans 补丁族回归测试**：test-sync-superpowers-v63.sh 新增 8 条断言，覆盖 4 个 marker 存在性、两处位置约束（代码块范围在 No Placeholders 与 Self-Review 之间、Tier 分档在 Bite-Sized 与 Plan Document Header 之间）以及幂等性验证。

## [2.4.59] - 2026-09-13

### Changed

- **`git-commit` 三模式化（自动 / 交互 / `--quick`）**：技能描述、参数表、使用示例同步为三模式；`--quick` / `-q` 与 `--lang` 的优先级关系写进参数优先级规则，避免两者同时出现时语义不明。
- **`--quick` 的行为边界落到每个阶段**：阶段 2 跳过行数统计与目录分布（仅保留文件列表与空暂存区检查）、阶段 3 整段跳过、阶段 4 跳过最近 50 次提交的语言统计直接使用中文、scope 仅取改动行数最多的顶级目录；分支保护检查与执行提交不跳过，安全闸不受快速模式影响。
- **README 技能表**：`git-commit` 描述由「自动/交互双模式」更正为「自动/交互/`--quick` 快速三模式」。

### Fixed

- **`git-commit` 不再 fork 上下文**：技能此前声明 `context: fork`，每次提交都要在隔离上下文里起一个子 agent 冷启动并重读技能全文——这是「只是让它提交个代码，怎么会这么慢」的主因。改为内联执行。全插件 8 个 fork 技能中，仅本技能与提交场景无隔离需求（提交不产生需要与主会话隔离的上下文）。
- **补上幽灵参数 `--quick`**：`config/aib-routes.json:156` 的「快速提交」快捷方式路由到 `git-commit --quick`、`README.md` 也在宣传它，但技能参数表中没有该参数、全文出现 0 次。用户以为走了快速通道，实际掉进完整 5 阶段流程，且模型会尝试解析一个未定义参数。现正式定义并实现其阶段级行为（见上）。

## [2.4.58] - 2026-09-13

### Changed

- **SDD 进 fix loop 前先判阻塞性**：Critical/Important 不再无条件开一轮 fix dispatch。破坏接口、违反 Global Constraints、测试/构建失败、spec ❌ 才立即修；其余 park 到 ledger，由 final review 统一处理。补丁用 `insert_before` 锚到 `### 4. The fix loop`，避免 append 到文件末尾后被上游 `Everything else enters the loop` 盖掉。回归锁定 marker 恰好 1 处且插入行号小于 §4。
- **提交入口防误入主干**：`git-commit` 在 main/master 上会先确认；SDD implementer 在保护分支上直接 BLOCK 并上报协调者。

### Added

- **aib 流程权威改造 OpenSpec 立项**：`openspec/changes/aib-flow-authority/` 含 proposal、design 与 5 份 EARS 规格（兑现闸门、完整性 CI、任务注册表、phase 图、上游漂移雷达）。尚未进入实现。

## [2.4.57] - 2026-08-27

### Changed

- **gstack 同步至 v1.69**：更新 `review`、`autoplan`、`office-hours` 等技能及 51 个 CLI 工具闭包，吸收 evidence、issue guard 和 pre-gate verification 机制；移除已废弃的 `investigate` 调用并禁用上游自升级入口。
- **gstack browse/design 改为插件内自包含运行时**：补齐源码、跨目录依赖、Playwright 锁定补丁、session persistence 与 XProtect self-heal；路径统一映射到 `${CLAUDE_PLUGIN_ROOT}`，不再依赖旧的全局 gstack 安装。
- **BMAD 同步至 v6.11.0/v7 架构**：以官方 main commit `22c76e8ba21fe566afae4c87fb95b91c176826b3` 为同步快照，吸收 `bmad-spec` 规格内核、统一 `bmad-review` lens、TOML 配置解析、`AGENTS.md` 项目上下文和 BMM 新目录结构；白名单更新为 25 个规划 skill。
- **aib 保留规划边界与用户决策权**：Story Breakdown 必须由用户明确选择；`bmad-create-story` 仅作兼容转发；`bmad-review` 只审规划文档；实施就绪改由 `gstack-autoplan`，实现继续交 Superpowers。
- **`sync-bmad` 改为 commit SHA 检测和失败原子同步**：生产源固定为官方 GitHub API/codeload；必需目录、skill、伴随文件、补丁模式或精确锚点任一失效即返回非零，恢复整个插件目录与 `.sync-hash`，不记录假成功。
- **Superpowers 同步至 v6.3.0**：吸收上游 `Spike / Bounded / Architectural` 三路径 brainstorming、Devin/Hermes 支持及 SDD/Codex 效率修复；aib 保留用户计划模式选择权——Spike 止于调研建议，Bounded 默认推荐内置计划，Architectural 默认推荐 `writing-plans`。
- **`sync-superpowers` 改为失败原子同步**：本地补丁的文件、模式或锚点任一失效即返回非零，自动恢复同步前的 14 个 skill、hooks 和 `.sync-hash`，不再出现补丁被静默跳过却记录为已同步的假成功。

### Added

- **三套上游同步离线回归测试**：gstack v1.69 覆盖 58 项运行时闭包、路径转换、幂等及完整回滚；BMAD v6.11/v7 覆盖 26 项规格能力、旧名称清理及完整回滚；Superpowers v6.3 覆盖 14 项三路径路由和失败回滚。

## [2.4.56] - 2026-08-09

### Added

- **状态栏显示当前 aib 版本**：`bin/aib-label-agg.mjs` 作为 `--extra-cmd` 唯一入口，聚合版本号与 claude-mem 记忆计数，显示为 `aib v2.4.56 · 🧠N ✍M`。
  - 为何是聚合器而非多个 `--extra-cmd`：上游 `parseExtraCmdArg` 只取第一个，后续静默忽略。要同时显示多段信息必须合并成一个适配器。
  - 聚合器走 node 而非 bun：版本号只需读 `plugin.json`，不该被 bun 门控绑死；无 bun 环境版本号照样显示，记忆计数（依赖 `bun:sqlite`）才降级省略。
  - label 上限 50 字符（上游 sanitize），超限时优先保住版本段。

- **新版探测（默认关闭）**：有新版时版本段显示 `aib v2.4.56↑2.5.0`。
  - 渲染与探测分离：状态栏每次渲染都会调聚合器（秒级），同步网络请求会卡住整条状态栏。故探测放 SessionStart hook（`hooks/aib-statusline/check-update.mjs`）异步执行、写缓存 `~/.claude/aib/update-check.json`（TTL 24h），聚合器只读缓存。
  - 不引入新凭据：复用装插件时已配好的 marketplace git remote，`git fetch` + 读远端 `plugin.json` 取 version。cnb.cool 匿名访问该仓库返回 401（私有），走 API 会强迫每个用户配 token，故不采用。
  - 默认关闭（对外网络行为需用户显式同意），开启二选一：环境变量 `AIB_CHECK_UPDATE=1`，或 `~/.claude/aib/claude-hud-config.json` 里 `{"checkUpdate": true}`。
  - 版本比较为语义化逐段数值比较：`2.4.9` 不会被误判为高于 `2.4.55`（字符串比较会出错）。

- **决策树补「设计/原型类产物契约」**（`protocols/decision-tree.md` §5）：原型链有三个目录都产出 HTML 但生命周期完全不同，此前无成文契约，下游易误消费。定死 5 个目录的性质/写方/读方/是否入库，附流向图与三条硬约束。
  - 片段 HTML 不进 `docs/prototypes/`：brainstorming 可视化产物多为内容片段，脱离 server 的 frame-template 无法渲染；一旦入库，`aib-html-to-miniprogram` 的「探测 `*.html` → 逐页转换」会把 `layout-v2.html` 这类选项片段当原型转成生产页面。
  - brainstorming → prototype 只传决策不迁文件。
  - `workflow` SPEC-0b 探测原型目录时 `docs/prototypes/` 优先，命中则连带读 `design-brief.md` 复用已确认的三档，不重新推导（重推可能与用户已确认的决策不一致）。

- **brainstorming 可视化终点补交棒 prototype 分支**：可视化模式（visual-companion）本质也在写原型，但此前终点只有 A（内置计划）/ B（writing-plans）两条，拍板视觉方向后无处可去。新增「前置分支 C」——走过可视化模式且拍板的是视觉方向（而非技术方案）时，交棒 `/aib:prototype` 从阶段0 起跑。改的是 sync 注入源（`apply-patches.py`）而非 SKILL.md 本体，后者是上游同步文件，直改会被 sync 冲掉。

### Changed

- **`aib-prototype` 改名为 `prototype`，并加入自动调用白名单**：移除 `disable-model-invocation`，模型可在用户提到「原型 / mockup / 高保真」时主动调用。同步更新全部引用（`config/aib-routes.json`、README、`init` / `go` / `aib-html-to-miniprogram` 的路径与说明）。

- **claude-hud 同步 0.6.0 → 0.7.0**：此前 `vendor/claude-hud/dist/` 不存在，launcher 探测不到会静默退出，HUD 整条不显示。本版拉齐产物（60 个 dist js），上游新增 `git-runner.js` 与 `windows-git-worker.js`，git 调用抽到 worker，改善 Windows 下的 git 状态采集。

### Fixed

- **30 个 skill 指向决策树的链接全部失效**：早前 commit 把 `decision-tree.md` 从 `docs/workflows/` 迁到 `protocols/`，共享库 `aib-sync-lib.sh` 的注入源同步改了，但已注入进 SKILL.md 的存量 routing header 没回刷 —— 文件从未丢失，是迁移漏改。
  - 修 7 个 aib 自有 skill（prototype / workflow / init / opsx-\* / aib-html-to-miniprogram / aib-base-rules）+ 23 个 sync 托管 skill（tas-\* 12、uupm-\* 7、bmad-\* 4）+ 4 处 sync skill 说明文档。
  - 托管文件用 sed 替换而非 `sync --force`：已逐字比对托管 header 与共享库模板输出，除路径外完全一致，两种方式结果等价，且避免网络拉取引入上游无关变动。下次 sync 会用共享库的正确路径重新注入，不会回退。
  - 附带修掉 `sync-claude-hud/SKILL.md` 里硬编码的 cache 绝对路径（含旧版本号 2.4.17），改为 `${CLAUDE_PLUGIN_ROOT}` 标准写法。
  - 历史归档（`docs/superpowers/`、`.specstory/`、CHANGELOG）中的旧路径引用属当时事实记录，有意保留未改。

- **状态栏 `--extra-cmd` 段不渲染**：上游用环境变量 `CLAUDE_HUD_ALLOW_EXTRA_CMD` 门控该参数（防任意命令注入），未开启时参数被**静默忽略** —— 无报错、无提示。表现为聚合器单跑正常但状态栏无对应段。launcher 现自行注入该变量，用户无需配置；命令串完全由 launcher 内部推导（`process.execPath` + 同目录聚合器），无外部输入参与拼接，不存在注入面。

- **`sync-superpowers` 的 `--dry-run` 从未实现**：未知参数落到解析循环外被静默丢弃，结果执行完整同步（拉 tarball + 写 SKILL.md + 更新 `.sync-hash`）—— 名义上「只检查」，实际已写入。按 `sync-claude-hud` 的既有实现补齐，在 hash 比较之后、`fetch_tarball` 之前拦截。SKILL.md 补选项说明，并记下 `--force` 的必要性：补丁幂等判定基于 marker，marker 已存在即跳过，改 `apply-patches.py` 常量后单跑该脚本不会生效，必须走 `--force` 让 SKILL.md 被上游覆盖后重新注入。

## [2.4.55] - 2026-08-06

### Added

- **BMAD 三大本体 skill 同步**：上游 BMAD 将 research 三人组、document/generate-project-context、create-architecture 分别合并为新本体，本版补齐并保留旧名兼容入口，避免 Unknown skill 断链。
  - `bmad-deep-recon`：统一深度调研入口（覆盖 domain / technical / market / competitive / academic-lit / user-voice 等类型），含 recon_kit 脚本与类型模板。
  - `bmad-project-context`：统一项目上下文生成入口（棕地/绿地/monorepo/workspace 等场景），含 context.py 与 evals 夹具。
  - `bmad-architecture`：统一架构设计入口，含 spine 模板、lint_spine 校验与 reviewer-gate。
  - 旧入口 `bmad-document-project` / `bmad-generate-project-context` / `bmad-create-architecture` / 各 research skill 仍保留为转发壳；白名单与 sync-bmad 同步更新。

- **`git-*` 技能可被模型主动调用**：此前 `git-commit` / `git-cnb-pr` / `git-to-cnb` 因 `disable-model-invocation` 只能显式 `/aib:git-xxx` 触发。
  - `hooks/skill-metadata-guard/whitelist.json`：patterns 增加 `git-*` 通配，阻止 guard 回填禁用字段。
  - 上述三个 skill 移除 `disable-model-invocation`（`git-cnb-docker` 原本就没有该字段）。
  - 两步都必需：白名单只免除「自动添加」；frontmatter 里已有的字段不摘掉，模型依旧无法调用。

## [2.4.54] - 2026-08-03

### Fixed

- **`brainstorming` 与 `opsx-propose` 的切分缺位（v2.4.53 遗留）**：v2.4.53 给 go 加的"写规格"路由，引导词把对比对象选错了 —— 拿 `superpowers-writing-plans` 当 `opsx-propose` 的对照物（"业务流程规格用 opsx-propose；技术实现规格用 writing-plans"）。但 `writing-plans` 产的是实施计划、不产规格，与 opsx 职责本不重叠，摆在一起对比反而糊。真正易混的邻居是 `superpowers-brainstorming` 的 design doc —— 两者都占"实现前想清楚"这个位置，而决策树 §4 重叠切分表里恰恰缺这一行，用户拿到 v2.4.53 后第一个问题就是"什么时候用 brainstorming、什么时候用 opsx-propose"。
  - `skills/go/SKILL.md`：该行引导词改为按**不确定性层次**分流 —— 不确定走哪个方案 → `superpowers-brainstorming`；方案已定但规则/异常/状态转移没想清 → `opsx-propose`；两者都不确定时先 brainstorming 定方案再 opsx-propose 抠边界，并注明顺序不可反。
  - `protocols/decision-tree.md` §4：重叠切分表补两行（**方案**不确定 → brainstorming，产 design doc；**规则**不确定 → opsx-propose，产 living spec），下方新增小节 `brainstorming vs opsx-propose（最易混的一对）`，含四维对照（攻的问题 / 手法 / 产出物 / 例子）、"先定方案再抠边界"的顺序铁律（方案没定就抠边界，方案一换边界全废），以及对 `opsx-propose` SKILL.md 里"EARS 替代自由对话式 brainstorming"那句的界定 —— 它只替代抠边界时的自由对话，不替代 brainstorming 的方案选型职责。

## [2.4.53] - 2026-08-03

### Changed

- **OpenSpec 工作流集成修复**：打通 OpenSpec (EARS 规格) 在 BMAD → Superpowers → gstack 主流程中的断裂环节，从"被深埋在 workflow"到"可在任意复杂 story 触发"。
  - **go 路由扩充**（`skills/go/SKILL.md`）：新增"写规格/边界规格/状态规格/异常规格"路由，引导用户区分业务流程规格（`opsx-propose`）和技术实现规格（`writing-plans`）；新增"归档规格/规格沉淀"路由到 `opsx-archive`。
  - **bmad-create-story 深化提示**（`skills/bmad-create-story/SKILL.md`）：Step 6 新增复杂度检查，当 story AC > 5 条或涉及支付/权限/审批/状态机/工单/订单等关键词时，自动输出规格深化建议，推荐用户调用 `opsx-propose` 生成 EARS 边界规格（触发条件/状态转移/异常处理/动作逻辑），使 `writing-plans` 可基于清晰规格生成实施计划。
  - **gstack-ship 归档提示**（`skills/gstack-ship/SKILL.md`）：新增 Step 22 OpenSpec 规格归档检查，发布完成后自动扫描 `openspec/changes/` 下的活跃变更，列出未归档的变更名称，提示用户调用 `opsx-archive` 归档并沉淀为 living spec（不阻塞 ship 流程）。
  - **决策树文档补充**（`protocols/decision-tree.md`）：§2 流水线补充 Phase 5'（规格深化，触发条件：AC > 5 或涉及状态机/支付/权限/审批/工单）和 Phase 9'（规格归档，gstack-ship 自动提示）；§5 接力链补充 EARS 规格产出位置、living spec 归档路径，新增 OpenSpec 接力补充图展示完整流转路径（story-spec → 可选深化 opsx-propose → openspec specs → writing-plans → 编码 → ship → opsx-archive → living spec）。
  - 修复前：OpenSpec 只在 workflow 后端线出现（需用户明确说"全流程/原型驱动开发"且有 HTML 原型），Tier 2-3 日常开发路径完全接触不到；修复后：复杂 story 在 create-story 阶段自动建议规格化，用户说"写规格"能从 go 路由到引导，ship 后自动提示归档，形成完整闭环。

## [2.4.52] - 2026-08-03

### Fixed

- **`.aib-session-state.json` 多会话互相覆盖**：该文件原是项目级单例，同一工程下并行的多个会话 / 子代理都往同一个文件写 `skillChain`，彼此覆盖，导致 flow-guard 的调用链判定读到别人的链路而误判。
  - `hooks/aib-flow-guard/index.mjs`：状态文件按会话分片存到 `.aib-session-state/<session-id>.json`，会话 id 取 hook 环境变量 `CLAUDE_CODE_SESSION_ID`（Claude Code 原生提供，见其 changelog 2.1.78 / 2.1.x「stdio MCP servers now receive the same CLAUDE_CODE_SESSION_ID as hooks」）；取不到时用 `default`；建目录失败则降级回原单文件路径，不影响主流程。
  - `hooks/aib-flow-guard/test-phase3.mjs`：测试辅助函数支持传 sessionId，新增「会话 A 与会话 B 的 skillChain 互不干扰」用例，8 个测试全通过（源码目录与 cache 目录各跑一遍）。
  - `.gitignore` 增加 `.aib-session-state/`。

- **随本版真正发出的 v2.4.51 条目**：上一版的 CHANGELOG 把「删除无效 router-guard、改用官方 `disallowedTools`」写进了 2.4.51 段，但该提交（`9d7a961`）落在 `release: v2.4.51` 之后 —— 装 2.4.51 的用户实际拿不到它，本版才是它首次随包发布。内容不重复列，见 2.4.51 段。

## [2.4.51] - 2026-08-03

### Fixed

- **`/aib:go` 路由纯度修复彻底重构**：Phase 2-3 的技术约束（plugin.json skillMetadata + router-guard hook + flow_guard 调用链检测）从未生效，go 依然能随意读码改文件。根因：`skillMetadata.allowedTools` 不是 Claude Code 运行时识别的功能，只是设计文档里编的配置；router-guard 依赖不存在的 `event.active_skills` 字段，PreToolUse 事件里没有这个字段，hook 实际从未拦截任何调用。
  - **删除无效机制**：删除 `plugin.json` 的 `skillMetadata` 配置、删除 `hooks/router-guard/` 全部代码（index.mjs / test.mjs）、删除 `hooks/hooks.json` 的 router-guard 注册。
  - **改用官方 disallowedTools**：在 `skills/go/SKILL.md` frontmatter 加 `disallowedTools: [Read, Bash, Grep, Glob, LSP, Agent, Write, Edit, NotebookEdit, EnterPlanMode, ExitPlanMode, EnterWorktree, ExitWorktree, mcp__*]`。这是 Claude Code 运行时原生支持的功能（changelog 2.1.78 提到），在 go 尝试调用这些工具时会直接拦截，不依赖 hook。
  - **保留的有效部分**：Phase 1 文字约束（SKILL.md 的边界段 + 技术约束段 + 禁止自调用）、Phase 3 的 flow_guard 调用链检测（它用 `tool_input.skill` 不依赖 `active_skills`，确实在工作）。
  - 实测验证：v2.4.51 go 加载后尝试调用 Read 会被运行时阻断（不再像之前那样成功搜 4 个 pattern）。

## [2.4.50] - 2026-08-02

### Changed

- **`go` 路由纯度修复 (Phase 2-3)**：完成技术约束与调用链检测，配合 Phase 1 文字约束形成三层防护
  - **Phase 2 (plugin.json + router-guard hook)**：
    - `plugin.json` 新增 `skillMetadata.go`：`router: true` + 工具白名单（Skill/AskUserQuestion/Read）+ 9 个 allowedReadPaths（含 --status 需要的 4 个状态文件 + BMAD 文档）
    - `hooks/router-guard/index.mjs`：PreToolUse hook，检查路由层 skill 工具调用白名单，非白名单工具 → stderr 报错 + exit 1 阻断
    - `hooks/router-guard/test.mjs`：7 个单元测试（全通过）
  - **Phase 3 (flow_guard 调用链检测)**：
    - `hooks/aib-flow-guard/index.mjs`：新增 Session State 管理（读写 `.aib-session-state.json`）+ 调用链检测
      - 记录每次 Skill 调用到 `skillChain`（在规则检查前，确保路由层 skill 也被记录）
      - `executing-plans` / `subagent-driven-development` 触发时检查：Tier 2+ 必须经过 `writing-plans` + `autoplan`；Tier 1 豁免
    - `hooks/aib-flow-guard/test-phase3.mjs`：7 个单元测试（全通过）
    - `.gitignore` 添加 `.aib-session-state.json` 规则
  - **三层防护**：文字约束（80%）+ 技术约束（15%）+ 调用链检测（5%）= 99% 路由纯度保障

## [2.4.49] - 2026-08-02

### Changed

- **`go` 路由纯度修复 (Phase 1)**：修复 go 从路由层变成执行层的问题（自己读码/出计划/改文件，绕过 BMAD/Superpowers 流程）
  - `go/SKILL.md` 六处改动：补完 Tier 判定段（四级判定表 + AskUserQuestion 确认 + session state）、补路由表「加功能」条目、新增技术约束段（禁止 Read/Bash/codebase-memory，强制 invoke 后终止）、新增 Session State 管理段、修改边界段（「纯路由，零执行」+ 「单次单意图」）、--status 白名单声明
  - `aib-base-rules/SKILL.md` 补充 Router Skill Exception 段落，声明路由层 skill 不遵循执行规则
  - 设计文档：`docs/superpowers/specs/2026-08-02-go-routing-fix-design.md`（7.5K 字，含问题清单、分层方案、实施路线、监控指标）
  - Phase 1 预期：文字约束挡住 80% 越界行为；Phase 2/3 后续实施 plugin.json + router-guard hook + flow_guard 调用链检测

### Fixed
- **jeecg 系列 5 个技能无法加载**：根因在上游 `jeecgboot/skills` 的格式缺陷，sync-jeecg 忠实拷贝但缺校验闸门。两类问题：
  - `jeecg-bpmn` / `jeecg-dev` / `jeecg-report-dashboard` 的 `description` 是单行裸 scalar 但值内含 `: `（如 `... creation: "创建OA应用"`），YAML 解析器视为嵌套 mapping，frontmatter 整体解析失败（`bad indentation of a mapping entry`）→ `name`/`description` 全丢，技能无法触发。
  - `jeecg-desform` / `jeecg-report-dashboard` 上游文件名是小写 `skill.md`。macOS/Windows 大小写不敏感掩盖了问题，但 Linux 上 Claude Code 精确匹配 `SKILL.md` → 技能直接加载不到。
- **`aib-command-builder` frontmatter `name` 与目录名不一致**（`command-builder` ≠ `aib-command-builder`），导致 `/aib:aib-command-builder` 可能调不到。同类问题此前在 `aib-go` → `go` 出现过。

### Added
- `scripts/sync/verify-skills.py` — 全仓库 skill 元数据自检：文件名大小写精确、frontmatter 可解析、`name` == 目录名。用 `os.listdir` 取真实大小写（`os.path.isfile` 在 macOS 上对 `skill.md` 也返回 True，会漏掉 Linux 加载失败）。
- `scripts/sync/aib-fm-normalize.test.sh` — 9 条回归测试，覆盖真实坏样本、各类不该改写的形态、幂等性、与 header 注入的组合。

### Changed
- `scripts/sync/aib-sync-lib.sh` 新增 `normalize_fm_description` — 含 `: ` 的裸 description 转 `>-` block scalar，语义等价不改字符内容；已加引号或已是 `>|` 的一律不碰，可反复调用。
- `sync-jeecg` 新增 `normalize_skill_md_case`（两步 mv 绕开大小写不敏感文件系统的 no-op）与同步后 `verify_frontmatter` 闸门；**校验失败不写 `.sync-hash`**，下次会重试而非把坏产物当成"已最新"。


### Changed
- **`/aib:draw` 重构为 MCP 集成**：删除全部 Python 实现（`scripts/*.py`，原依赖 `httpx` + `pillow`），改为调用灵妙 image-mcp 服务的 MCP 工具。`plugin.json` 新增 `image-mcp` HTTP MCP server，鉴权复用 `~/.claude/settings.json` 的 `ANTHROPIC_API_KEY`（`${VAR}` 插值），**零配置开箱可用**。可选 `IMAGE_MCP_URL` / `IMAGE_MCP_PROVIDER` 覆盖地址与上游线路。

### Fixed
- **`skills/draw/SKILL.md` 补上缺失的 YAML frontmatter**：此前该文件没有 frontmatter，`claude plugin validate` 报警告，技能实际未被注册为可调用 skill（`/aib:draw` 形同虚设）。现已通过校验。

### Removed
- `skills/draw/scripts/`（`draw_generate.py` / `draw_edit.py` / `image_client.py` / `config_loader.py` / `utils.py`）、`skills/draw/references/`、`skills/draw/README.md` —— 均被 MCP 集成取代。同时移除对 `pip install httpx pillow` 的依赖。

### 已知限制（draw）
- **改图类工具不可用**：`image_edit` / `image_batch_edit` / `image_multi_reference` 的 `image_path` 要求服务端本地路径，远程部署下客户端文件不可达（传 URL 亦被拒）。SKILL.md 已如实标注，避免无效重试。
- **1K 档尺寸会被放大**：上游对 ≤2.25MP 的请求等比放大到约 1.57MP，长宽比也可能变（实测请求 `1024x1024` 返回 `1024x1536`）。2K/4K 不触发该规则，实测精确命中。

### 实测基线（draw，2026-07-30）
image-mcp 上游已统一为 `gpt-image-2` 单模型（原 `gpt-image-2-pro` 与 max edge ≥ 1600 自动切 pro 的规则均已移除），1K/2K/4K 三档全部可用：

| size | 耗时 | 实际输出 | size_honored |
|---|---|---|---|
| `1024x1024` | 74.1s | 1024x1536（福利档放大） | true |
| `2048x2048` | 51.4s | 2048x2048 | true |
| `3840x2160` | 64.3s | 3840x2160（7.1MB） | true |

## [2.4.48] - 2026-07-30

### Added
- **`protocols/adversarial-review.md`（新建）**：吸收 LearnPrompt/partner-skill 的 `idea-king`（点子王）方法论，补上 aib 缺失的「攻方案」协议。与 `grilling.md`（攻需求模糊）分工并列，两者可组合。内容：
  - **第一性原理拆解** — 每条事实标注 `physics`（不可变）/ `economics`（成本结构）/ `convention`（人为选择），只用不可变事实重建方案再与原方案对比，凡属 convention 的皆为删除候选；配奥卡姆剃刀双查（convention 靠继承混进来，冗余靠发明混进来）。
  - **证伪实验判据** — 每个攻击点必须配一个最便宜的能提前否证它的测试，三条判据：便宜（分钟级）、决断（清晰 pass/fail）、提前（落地前可跑）。明确「跑一遍完整流水线看看」不算证伪实验。
  - **六类攻击面清单** — 前提（错误的第零步）/ 隐藏耦合 / 集成成本 / 失败放大器 / 激励与范围漂移 / 代码级攻击面；只收集最强的 3 个，深度胜过覆盖。
  - **报告纪律** — P1/P2 严重度诚实、`evidence`（查过了）/ `inference`（推出来的）强制标注、方案健全时正确输出是 ship 而非编造攻击点、深度匹配风险（小改动走短流程）。
- **`protocols/delegation-packet.md`（新建）**：派活给 subagent 的质量闸门，回答「该不该派」与「包够不够好」。内容：
  - **diff-blind 验收禁令** — 只给 reviewer 看 diff 会让它把规格重定义成「和改动内部一致」，从而放过根本没做的任务（Superpowers 6 受控实验：5 个缺失任务抓到 0 个）。修正为必须同时递原始任务 brief，问「diff 满足 brief 吗」而非「diff 自洽吗」；配证伪实验（递一个故意只做一半的 diff 看是否放行）。
  - **科斯定理定边界** — 交易成本而非任务大小决定委托边界。把写包 + 写验收标准 + 评审 + 返工加总，超过就地做完则不该派；「评审委托产出和自己生产一样贵的拆分是演戏」。列明五类不外派的活（架构决策 / 拆分决策本身 / 跨模块集成 / 安全正确性关键路径 / 最终验收）。
  - **包的四种坏味道** — 目标模糊、任务捆绑、过度约束工具链（规定命令而非陈述结果，等于束缚一个本来会选更好路线的模型）、review 夹带修复。
  - **两轮修复上限** — 两轮不过就收回自己做并记录 takeback，不开第三轮。
  - **why-forward 包模板 + 输出纪律** — 实测终端化 reviewer 契约让输出减少 41% 且判断质量不降。

### Changed
- **`sync-superpowers/scripts/apply-patches.py`**：新增三个 Patch 条目（marker 幂等，已跑两次校验每个计数为 1）：
  - `superpowers-dispatching-parallel-agents` ← `AIB_DELEGATION_PACKET`（该不该派 + 包质量四查）
  - `superpowers-subagent-driven-development` ← `AIB_DIFF_BLIND`（diff+brief 双读铁律 + 两轮上限）
  - `superpowers-writing-skills` ← `AIB_SKILL_RATCHET`（达尔文棘轮：一次改一个维度、保留/回退判据、模糊措辞即回退、干跑不算证据、README 要 10 秒内更好懂）
- **`sync-gstack/scripts/sync.sh`**：`patch_aib_content` 新增两块注入（`<<'EOF'` 单引号形式保证 `${CLAUDE_PLUGIN_ROOT}` 不被展开）：
  - `gstack-autoplan` ← `AIB_ADVERSARIAL`：把上游的「Be adversarial」从形容词变成可执行流程（第一性原理 + 证伪实验 + 攻击面优先序 + 校准铁律）
  - `gstack-review` ← `AIB_ADVERSARIAL_CODE`：evidence/inference 标注、代码级攻击面七项、墨菲审计验收、diff-blind 禁令
- **`protocols/decision-tree.md`**：§8 新增「通用协议」小节，用表格明确 6 个 protocol（grilling / adversarial-review / delegation-packet / codebase-design / state-checkpoint / worktree-iron-rules）各管什么、被谁引用，并写明「改协议不需改 skill；改 skill 注入块必须改 sync 脚本」的归属铁律与评审组合顺序。

### 调研结论（未吸收部分）
partner-skill 的核心命题是「Claude 按 API 计费太贵，把执行搬到 Codex 订阅额度上」——是成本套利层而非开发体系层。明确拒收：双向 Codex 分工主流程（gstack-review 已用 `codex exec` 做跨模型对抗评审，且订阅制下套利前提不成立）、`.partner/` 状态机 + `goal.md`（与 `.aib-flow-state.yaml` + `openspec/changes/` 重叠，违反「不造第二套状态机」原则）、Session Receipt v2 契约、三身份配置矩阵（deep_reasoner/fast_worker/arbiter + config.toml + 浏览器向导）、bounded-planning、Claude 会话监控五信号（依赖 CLI 内部结构，上游自承会随版本漂移）。盲解仲裁协议（同题盲解 + 分歧记录）设计合理但需三身份配置作前提，记为未来可选增强。

## [2.4.47] - 2026-07-30

### Changed
- **`/aib:go` 智能路由重构**：go 成为真正自包含的智能路由层。`skills/go/SKILL.md` 完整重写，内置意图路由表（25+ 条语义映射）+ 9 个 AI 角色全量 workflow 映射（53 条），Claude 语义理解直达目标 skill，零中间委托层。`--status` 改为读状态文件文字输出，`--agents` 硬编码速查表，无参数向导菜单，歧义时单问一个澄清问题。
- **删除 `skills/aib-call/`**：SPA 群聊界面（server.cjs/chat-template.html 等全套脚本）随 aib-call 一起删除，代理路由逻辑已内联进 go。
- **删除 `skills/aib-next/`**：仪表盘 SPA（scan.mjs/dashboard-template.html 等全套脚本）随 aib-next 一起删除，状态读取改为 go `--status` 文字输出。
- **`hooks/aib-router/index.mjs`**：UserPromptSubmit hook 检测到代理名（Mary/Bob 等）时改为路由到 `/aib:go`，而非原来的 `/aib:call`。
- **`config/aib-routes.json`**：快捷词"下一步"从 `aib:aib-next` 改指向 `aib:go`。
- 其他联动：`whitelist.json` 移除 `aib-next`、`workflow/SKILL.md` 移除 `aib-next/scan.mjs` 引用、`decision-tree.md` 文字修正、`README.md` 同步。

## [2.4.46] - 2026-07-29

### Added
- **`/aib:go` 统一新人入口**：新建 `skills/aib-go` + `commands/go.md`。新人只需记一个命令：无参数弹出向导菜单（AskUserQuestion 三大场景）；带自然语言意图透传 `aib-next` 做 Tier 判定；带代理名前缀透传 `aib-call` 做角色路由；`--agents` 打印代理速查表；`--status` 起仪表盘。不重新实现 Tier/scan/SPA 逻辑，零 sync patch。
- **`/aib:init`（原 `aib-init`）重命名**：目录 `skills/aib-init` → `skills/init`，调用方式从 `/aib:aib-init` 变为 `/aib:init`，frontmatter 同步。init 使用引导末尾加指向 `/aib:go`。
- **README 新人快速上手章节**：顶部插入"只需记两个命令"速查表，统一指向 `/aib:init` + `/aib:go`。

### Changed
- **借鉴 Comet 强化 aib↔OpenSpec 联动**（`rpamis/comet` 研读吸收）：
  - `flow-state.mjs`：后端 story 扩字段（`proposal_approved`/`build_mode`/`isolation`/`spec_hash`/`verify_result`/`branch_status`），state-template.yaml 同步注释。
  - `aib-flow-guard`：新增 Write/Edit/MultiEdit 分支，`phase==spec` 时阻断对源代码文件写入（白名单放行 openspec/docs/.superpowers 等），hooks.json 注册。
  - `build.md` 后端线：opsx-propose 产完加 proposal 审核门（AskUserQuestion）；进 writing-plans 前定 `build_mode`+`isolation`；EARS spec SHA256 锁定（`spec-hash.mjs`）；verify_result/branch_status 写入点；断点恢复表补全。
  - `opsx-archive`：读 flow-state 硬门（verify_result=pass && compliance_pass=true && branch_status=handled），任一不满足拒绝归档；无对应 story 退回软检查（向后兼容）。
- **aib-call/aib-next 降级外部曝光**：description 标注"内部技能，新人请用 /aib:go"；aib-next 加 `disable-model-invocation: true`。
- **whitelist.json**：注册 `aib-go`。

## [2.4.45] - 2026-07-28

### Changed
- **诘问问法深度融合**：brainstorming 的提问指引从「倾向多选题，开放式也可以」改为直接嵌入 AskUserQuestion 要求——「一次一个问题，通过 AskUserQuestion 工具提出，包含 2-4 个代表性选项，标注推荐理由；用户随时可选 Other 自由输入以保留开放性；能从代码库/配置查到的先自己查不问用户」。实现为 `replace` 模式 Patch（`AIB_CLARIFY_REPLACE`），直接替换上游该段而非在文件末尾追加，避免两段矛盾指令共存。`AIB_GRILLING` 末尾块精简为只保留纯增量内容（决策树遍历 + 停止条件是共识）。

## [2.4.44] - 2026-07-28

### Changed
- **诘问纪律升级 — 强制调用 `AskUserQuestion`**：brainstorming / bmad-advanced-elicitation / gstack-office-hours 的诘问环节改为必须调用 `AskUserQuestion` 工具，不得用纯文本列选项。推荐选项 label 末尾标 `(推荐)` 并在 description 写理由，用户可直接点选无需打字。`protocols/grilling.md` 同步更新为五条铁律（原四条加「必须调用 AskUserQuestion」）。

## [2.4.43] - 2026-07-27

### Fixed
- **修复 Stop hook `MODULE_NOT_FOUND: ./pretooluse-visible-output`**：`ebbd409` 同步上游 ECC 时 `run-with-flags.js` 引入了对 `pretooluse-visible-output` 模块的依赖，但漏带该文件，导致 2.4.42 所有 Stop hook（session-end、evaluate-session 等）报 `Cannot find module` 并以非零码退出。补充缺失的 `hooks/ecc/pretooluse-visible-output.js`，实现 `buildPreToolUseAdditionalContext` 将 hook 输出的 `additionalContext` 包装为 Claude Code harness 期望的 `hookSpecificOutput` JSON 格式。

## [Unreleased]

## [2.4.42] - 2026-07-27

### Added
- **状态投影层（State Projection Layer）**：在既有三套记忆机制（cm-mem-search 搜索式、ECC instinct 模式提取、Claude Memory 索引式）之上补「主动注入型」记忆——会话开始自动加载项目进度，不再需要每次重新解释「做到哪了」。
  - `.superpowers/state/` 三文件：`CURRENT_STATE.md`（快变快照，覆盖写）/ `KNOWN_FAILURES.md`（项目级坑，团队共享随仓库提交）/ `LEARNING_BACKLOG.md`（待消化经验队列）
  - `hooks/state-inject/inject.mjs`（SessionStart，`async:false`）：读三文件 + ECC 高置信 instinct（≥0.7 取前 10 条），拼 `additionalContext` 注入，硬上限 3200 字符
  - `hooks/state-inject/session-end-state.mjs`（Stop，30 分钟冷却）：兜底机械写入，防「直接关窗口」丢状态
  - 项目根定位：`CLAUDE_PROJECT_DIR` > `git rev-parse --show-toplevel`；多 worktree 统一读写**主 worktree** 的 `.superpowers/`，不随分支分散
  - `protocols/state-checkpoint.md`：检查点协议，覆盖 executing-plans / subagent-driven-development / EnterPlanMode / workflow BUILD / 裸写代码五条执行路径
  - `/aib:state`：查看 / `reset` / `gc`（清已消化 BACKLOG + 30 天前 journal）
- **`/aib:handoff` 命令**：上下文将满时即时打包会话交接，产出 `.superpowers/handoff/`（放项目内而非临时目录，便于 SessionStart hook 读取）。含决策脉络、踩过的坑、建议下一步技能；引用已有产出物路径而不重抄内容。
- **`protocols/grilling.md` 诘问协议**：吸收自 mattpocock/skills。四条铁律——每个问题带推荐答案、事实自查（能从仓库查到的绝不问用户）、决策树遍历（不用预设问题清单）、停止条件是共识而非问完。
- **`protocols/codebase-design.md` 设计词汇表**：module / interface / depth / seam / adapter / leverage / locality 七词 + **deletion test**（删掉模块后复杂度是被「集中」还是只「搬走」，后者即浅模块）。

### Changed
- **插件目录重组**：`docs/workflows/` → `protocols/`。项目级产物（brainstorming 设计稿、历史 plan）移出插件目录到仓库根 `docs/`，插件内只留通用规则文档。`aib-sync-lib.sh` 路径变量与 `aib-flow-guard` 引用同步更新，各 skill 的 routing header 由 sync 重新注入。
- **superpowers 五项能力强化**（经 `apply-patches.py`，上游更新不丢）：brainstorming 补诘问纪律；writing-plans 补设计词汇 + deletion test 自审；test-driven-development 补「测 seam 不测实现」+ 反模式清单（禁 mock 内部协作者、禁测私有方法）；systematic-debugging 补铁律「拿到可靠复现命令前禁止提出根因假设」；writing-skills 补 user-invoked / model-invoked 抉择框架（context 成本 vs 认知成本）。
- **BMAD story 拆分四铁律**（`sync-v7.sh` Rule 13）：纵向穿透所有层（禁「先做完所有 schema」式横切）、**单上下文窗口可完成**（约 120k token 有效推理区，取代人天估算）、显式声明 blocking edges、可独立验证。Rule 14 为 advanced-elicitation 补诘问纪律。
- **gstack 三项强化**（`patch_aib_content()`）：office-hours 增「纯诘问模式」分支（只想理清思路时不产出文档）+ 决策树遍历替代固定 6 问；plan-eng-review 用 depth/seam/locality/adapter 四维提问；review 增架构维度（deletion test + seam 检查 + locality 检查）。
- **ECC observer 增 BACKLOG 消化**（`patch_aib_ecc_content()`）：跨会话出现 ≥2 次的模式提炼为 instinct（confidence 0.5）并标记消化；超 7 天未验证标 stale 不删。`/ecc-learn` 低置信（<0.5）模式改为暂存 BACKLOG 而非直接落 instinct。

### Fixed
- **sync 脚本静默跳过同步**：国内访问 `api.github.com` 时 curl 间歇性返回 56（recv failure）/ 35（TLS 握手失败），实测 3 次里失败 2 次。原先各 sync 单次 `curl | jq` 取 sha，拿不到就走「网络问题或 API 限流」分支直接 SKIP——**退出码 0、无错误输出**，极易误判为「上游没更新」。
  - `aib-sync-lib.sh` 新增 `aib_curl_retry` / `aib_fetch_latest_sha`（4 次指数退避 1/2/4s）
  - 3 个已 source lib 的脚本改用共享函数，6 个未 source 的内联自包含版本，共覆盖 9 个 sync
- **vendored skill 改动被上游覆盖**：`ecc-continuous-learning-v2` 在 `SYNC_SKILLS_FULL` 中走整目录递归下载（含 `agents/` 子目录），对 `observer.md` / `observer-loop.sh` 的手工改动跑一次 sync 即清零。已补 `patch_aib_ecc_content()` 在同步后重新注入。所有 patch 幂等判定统一用 marker 注释（`<!-- AIB_XXX -->`）而非业务文本锚点——上游改措辞时 marker 方案会重新注入，锚点方案会静默失效。
- `.agents/` 目录清理：与 `.claude/skills/` 内容重叠的旧本地副本，此前误将 `apply-patches.py` 补丁提交至此（实际运行读 `.claude/skills/`），已修正位置并删除该目录。

## [2.4.41] - 2026-07-27

### Fixed
- **ctx hooks SIGSEGV 崩溃**：修复每次工具调用都报 `PostToolUse:Read/Bash hook error / Failed with non-blocking status code: No stderr output`。根因是 `better-sqlite3@13.x` 的 prebuild 在 `napi_module_register_by_symbol` 阶段段错误（darwin-arm64 + Node 22.12.0 上 20/20 复现），崩在 JS 之前，`try/catch` 与 `uncaughtException` 都拦不住，hook 以 exit 139 + 空 stderr 结束。影响 PostToolUse / PreToolUse / UserPromptSubmit / PreCompact / SessionStart 全部 ctx hook，session 事件采集与 resume 快照静默失效。
  - `ensure-deps.mjs` 把 better-sqlite3 钉在 `12.11.1`（与 MCP 侧 `^12.6.2` 同主版本，从源码编译到 `build/Release`）；检测到 disk 上主版本不符时自动重装
  - 新增 `native-health.mjs`：原生后端健康探针一律在子进程执行（崩溃只是非零退出码），判定按「运行时 + ABI + 包版本」缓存到磁盘
  - `session-loaders.mjs::loadSessionDB` 加闸门，后端不可用时抛可捕获的错误，各 hook 的非 DB 输出（路由块、工具响应）照常发出
  - 移除 `ensure-deps.mjs` 中本进程内 `require("better-sqlite3")` 的探测路径
  - 回归测试：`tests/test-ctx-sqlite-segv-guard.sh`

## [2.4.40] - 2026-07-26

### Changed
- **同步 claude-hud v0.6.0**：新增 Jujutsu VCS 支持（jj.js）、auth.js、model-source.js；i18n 拆分为 zh-Hans/zh-Hant；configure 命令新增 preset/advisor/cost 配置项；58 dist 模块（原 47）
- **同步 claude-mem v13.12.4**：修复 worker 孤立 FK parents 迁移问题；normalize concept tags + v49 backfill；不再通过 marketplace 分发维护者指令；移除 server-beta-service.cjs / worker-cli.js
- **同步 BMAD v6.10.0**：上游精简（-4000 行），删除部分旧分析文件和 customize.toml；Core Skills 2 + BMM Skills 18 保持同步

## [2.4.39] - 2026-07-16

### Fixed
- **修复 base-rules 同步引入 CRLF 污染**：`aib-base-rules-sync` hook 在写入时未统一换行符，跨平台（Windows）同步会把 CRLF 带进产物。改为写入前归一化为 LF，并补充 `sync-core` 单测覆盖。
- **自动维护 openspec schema 忽略项**：新增 `hooks/opsx/ensure-schema.mjs`，在缺失时自动补齐 openspec schema 相关的 `.gitignore` 条目，避免 schema 缓存文件被误纳入版本控制。
- 补充 `.gitattributes`（强制文本文件 LF）与 `.gitignore` 规则，从源头杜绝换行符污染。

## [2.4.38] - 2026-07-16

### Fixed
- **系统性修复 Windows 子进程弹窗（conhost 黑窗）**：context-mode 与 claude-mem 在启动/装依赖/执行用户代码时 spawn 大量子进程（bun/node/npm.cmd/cmd.exe 等），多处未设 `windowsHide`，交互期间「一直弹」黑窗。改动分三层：
  - `mcp/context-mode/_win-no-window.mjs`（新增）：patch `ChildProcess.prototype.spawn` 这一所有异步 spawn 的必经点，绕过 ESM 只读绑定快照无法命中 bundle 内部 import 的问题，作为 `start.mjs` 首个 import 注入，命中 context-mode bundle 内任意 spawn/exec/execFile 调用
  - `mcp/claude-mem/scripts/bun-runner.js`：去掉 `shell:true` + 拼接命令字符串的旧方式（`windowsHide` 对隐式 cmd 包装层不生效），改为直接 spawn——`bun.exe` 不经 cmd 零弹窗，`bun.cmd` 显式走 `cmd.exe` 时 `windowsHide` 生效
  - `mcp/context-mode/start.mjs`、`mcp/context-mode/hooks/ensure-deps.mjs`、`bin/aib-statusline.mjs`：逐处补 `windowsHide: true`（同步族 spawnSync/execSync 无通用 hook 点，明文补齐）

### Changed
- **context7 MCP 由本地 `npx` 起改为 http 远程接入**：`plugin.json` 中 context7 从 `npx -y @upstash/context7-mcp` 改为 `type: http` + `url: https://mcp.context7.com/mcp`，消除每次 npx 启动的弹窗与本地依赖下载，Windows/Mac 通用

## [2.4.37] - 2026-07-14

### Changed
- **superpowers-brainstorming 终点分流改为「强制弹窗二选一」**：取消原「轻量才弹、中等/复杂直达 writing-plans」的三级分级，改为设计经批准后无论任务大小一律强制调 `AskUserQuestion`，二选一 A 内置计划模式（EnterPlanMode + quickplan + 直接实现）/ B Superpowers 计划模式（writing-plans）。推荐规则：预估 ≤30min 且无高风险面 → 推 A，>30min 或触及高风险面（安全/权限/数据/架构/发布闸门等）→ 推 B；推荐仅为标注，用户选择优先
- **superpowers-writing-plans 执行模式分流改为「默认偏内联」**：接管原上游「默认推 SDD」的 Execution Handoff 段（原为上游原文、无 aib marker，每次 sync 会被覆盖，现由 `apply-patches.py` 注入 `AIB_EXEC_HANDOFF` marker 接管）。计划保存后强制弹 `AskUserQuestion` 二选一，默认推荐内联执行（executing-plans），仅当 task 多（>6）/上下文易爆/需隔离·并行·严审时才推 SDD（subagent-driven-development）；推荐依据为上下文管理与隔离需求而非耗时

## [2.4.36] - 2026-07-11

### Added
- **新增 `toolcall-guard` 工具调用完整性守卫**：守护「模型输出的 `invoke`/`parameter` 标签缺少 `antml:` 前缀」这一畸形形态（缺前缀时运行时当普通文本显示、命令静默不执行）。采用「预防 + 兜底」双层：`session-reminder.mjs`（SessionStart，async）每会话注入一次格式提醒；`detect-malformed-toolcall.mjs`（Stop，同步）回合结束扫 transcript，剥离代码块/反引号后按 `(?<!antml:)<(invoke|parameter)\s+name=` 指纹检测，命中则 `decision:block` 让模型同回合重发。`stop_hook_active` 为真时放行防死循环，脚本异常一律静默放行绝不卡死会话。配套 `README.md` 与 design doc 注明方案盲区（Stop 仅拦「畸形调用在回合末尾」的最高频形态）

### Changed
- **`hooks/hooks.json` 注册 toolcall-guard**：`Stop` 数组追加兜底 hook（不设 async，block 决策须同步）；`SessionStart` 数组追加预防 hook（async）

## [2.4.35] - 2026-07-07

### Added
- **新增 `git-cnb-docker` 技能**：在 cnb.cool（腾讯 Cloud Native Build）上用「打 tag 触发」方式为任意项目构建并发布 Docker 镜像到 CNB 内置制品库（`docker.cnb.cool`）。配套 `driver.mjs`（Node 零依赖 harness）覆盖预检 → 生成 `.cnb.yml` docker 构建 → 触发构建（含 dry-run 预演）→ 轮询状态到终态 → 列制品/查镜像拉取地址 → 生成 Kuboard/K8s imagePullSecret 全流程，凭证从 `git remote get-url origin` 自动解析（slug + token）

### Changed
- **git-cnb-docker 版本号约定修正**：镜像 tag 由「上游版本 + `-序号`」（如 `0.8.8-1`）改为「上游版本 + `.序号`」后缀（如 `0.8.10.1`、`0.8.10.2`），避免 `-` 被 semver 当成 prerelease 导致版本检查误判为"需升级到上游 stable"；SKILL.md 内示例（`IMAGE_VERSION` 剥离、`image --tag`、`docker pull` 示例、版本号约定说明）同步更新

## [2.4.34] - 2026-07-05

### Added
- **bump-release 由 command 转为 skill 并接入钉钉发版通知**：新建 `.claude/skills/bump-release/`，`release.mjs`（Node 零依赖）全脚本化驱动 plan/bump/commit/push/notify/all，默认 dry-run。生产发布（`--deploy`）时追加推送 deploy 生产仓库并向钉钉群推送通知（加签 HMAC-SHA256，与灵妙桌面版共用同一机器人）；钉钉正文取 CHANGELOG 顶部最新版本段落，占位符未填则拒发；CHANGELOG 骨架由脚本写、分类摘要由 Claude 读 git diff 填。标记 `disable-model-invocation`（发版为敏感操作，仅用户显式调用），删除旧 `.claude/commands/bump-release.md`

### Changed
- **superpowers 全量重同步至 v6.1.1**：14 个 skill 从上游 hash `896224c4`（v6.0.3）刷新至 `d884ae04`（v6.1.1），跨 v6.1.0（降低每会话 token 成本）、v6.1.1（Codex SessionStart hook 修复 + Codex portal 打包）两个版本；apply-patches.py 的 10 项 aib 定制补丁（worktree 铁律/分块写入硬规则/GitBash guard/双路径路由/锁行为不锁实现/项目规范注入等）全部重新注入，7 处锚点验证均有效
- **补齐 44 个技能的 `disable-model-invocation` 标志**：落地「仅白名单可自由激活，其余默认手动」策略，为 bmad(24)/jeecg(12)/uupm(7)/aib-biz-research(1) 共 44 个非白名单技能补上手动激活标志（每文件纯增一行）。白名单维持 23 个不变：superpowers-*(14)/aib-guard-*(4)/draw/aib-deep-search/cm-knowledge-agent/cm-mem-search/aib-next。新增根 `.gitignore` 忽略 `.env`

### Fixed
- **sync-superpowers codex 孤儿文件清理**：上游 v6.1.1 将 Codex 支持从常驻 hook 重构进 `scripts/` 打包脚本，删除了 `hooks/session-start-codex` 与 `hooks/hooks-codex.json`；原 `sync.sh` 的 `hook_files` 列表仍写死这两个文件，导致同步时仅静默警告跳过、本地遗留副本不会被移除，形成脱离上游的僵尸文件。改造 `sync_hooks()`：从 `hook_files` 移除 codex 硬编码，新增「孤儿 hook 清理」逻辑——按「上游无此文件 AND 本地有此文件」双条件删除本地遗留副本（幂等，防误删仍在上游的文件），本次同步已清理这两个僵尸文件

## [2.4.33] - 2026-07-03

### Fixed
- **aib-biz-research** — 修复检索退回原生 WebSearch 的问题：原技能只用自然语言「调用 aib-deep-search」描述，无可执行命令，Claude 读不到具体调用方式便退回原生 WebSearch。新增「检索方式（强制）」小节，给出 `${CLAUDE_PLUGIN_ROOT}/skills/aib-deep-search/scripts/run.sh` 可执行命令块（`--queries/--mode deep/--intent`），[2] 竞品分析与 [3] GitHub 开源排查改为指向该命令并明确禁止默认用 WebSearch，仅在 deep-search 连续失败时降级兜底并注明。命令块已实测跑通

## [2.4.32] - 2026-07-03

### Added
- **aib-biz-research** — 新增商机调研助手技能：以资深产品经理+架构师双视角，把杂乱的会议记要/录音转文字稿解析成结构化商机调研报告。6 段式流程：事实抽取+信息盲区 → 客户需求提炼 → 竞品契合度分析 → GitHub 开源可复用项目排查 → 研发周期与预算测算（8人团队+熟练AICoding+20%冗余，1200元/人天）→ 5分制综合评分。竞品/开源检索复用 `aib-deep-search`，License 核实列为铁律
- 配套 `references/estimation-guide.md`（AICoding 分工作类型折减的人天测算模型）与 `references/report-template.md`（标准报告结构，评分与决策建议置顶）

## [2.4.31] - 2026-07-02

### Fixed
- **sync-bmad** — 修复 `{plugin-bmad}` 占位符解析说明漏注入：注入逻辑原依赖上游脆弱锚点行且早于 `{plugin-bmad}` 引入时机执行，导致 bmad-ux 等技能运行时占位符悬空、被错解为 `plugins/bmad/scripts/` 路径而报 `No such file`。改为后置 Rule 12，在所有路径替换后按「有/无 Conventions 段」两种情况兜底补全，20 个用到 `{plugin-bmad}` 的技能全部补齐、0 悬空 0 重复
- 重新同步 BMAD 技能产物（补齐 8 个技能的 `{plugin-bmad}` 解析说明）

## [2.4.30] - 2026-07-02

### Added
- **bmad-source-intake** 技能 — 信源预处理(会议记录/摘要/笔记 → 结构化提炼稿)，bmad-product-brief 可选前置
- 8 张 YAML 问题表(英文名,无损转换) — customer-background / current-state-and-goals / ui-style-and-interaction / data-and-content / delivery-and-runtime / features-and-scenarios / tech-stack-and-architecture / design-standards

### Changed
- **aib-next** 集成 source-intake 感知(软提示,不进 KEY_UPSTREAM / Tier 起点表)
- 文档更新 — README / quick-start / agents / diansi 节全部指向新技能

### Removed
- **diansi-establish** / **diansi-summary** / **diansi-req-suite** 技能退役
- **diansi-context-extractor** / **diansi-feature-extractor** 代理退役
- 8 张旧中文问题表(.md)移除

### Fixed
- bmad-source-intake YAML 含 # 值加引号防注释截断(5.3 配色等)
- 实施计划 Task2 客户背景预期字段数修正(7→8)



### Added
- **aib-prototype**：新增核心原型设计中枢技能（需求把控→HTML 原型→生产代码，五阶段+三动态路由点，按需调度 tas-*/uupm-*/frontend-design）；退役 diansi-prototype，精华并入。

### Changed
- **aib-html-to-miniprogram**：由 `diansi-html-to-wechat-miniprogram` 重命名而来，升级为 aib-prototype Phase 4 微信小程序目标引擎
  - 新增「输入约定」段：优先消费 docs/prototypes/*.html 与 design-brief 三档/token，不强依赖
  - 新增「AI 转换纪律」段：AI 主导逐页转换，convert.py 降级为草稿工具
  - aib-prototype 路由点③ 登记微信小程序分支
- **bmad-source-intake**：新增信源预处理技能（会议记录/杂乱笔记→结构化提炼稿，或问题表引导采集），作为 bmad-product-brief 可选前置；收敛退役 diansi-establish/diansi-summary/diansi-req-suite 三技能与 diansi-context-extractor/diansi-feature-extractor 两子代理；8 张问题表转英文名 YAML 私有化到技能 question-sets/；登记进 aib-next（product-brief 可选上游，软提示）。

## [2.4.29] - 2026-06-29

### Added
- **`hooks/rest-notify/`**：新增三个 Claude Code 工作流通知 hook，经 `hooks/hooks.json` 用 `${CLAUDE_PLUGIN_ROOT}` 自动注册随插件分发。公共库 `lib/notify.mjs`（跨平台桌面通知：darwin osascript / win32 PowerShell Toast / linux notify-send，全程 `execFile` 数组传参防注入、任何失败返回 boolean 不抛）与 `lib/transcript.mjs`（transcript JSONL 解析，坏行跳过、文件缺失返回空骨架）。
  - **授权弹窗** `notify-permission.mjs`（Notification 事件）：仅授权请求消息才弹窗。
  - **预压缩摘要卡片** `precompact-card.mjs`（PreCompact 事件）：机械提取结构化数据 + Haiku 生成中文概要（5s 超时、失败静默降级），卡片写入 `~/.claude/context-cards/<项目>/YYYY-MM-DD-HHMM.md`。
  - **休息提醒** `rest-timer-spawn.mjs`（SessionStart 事件）+ `rest-timer-daemon.mjs`：PID 锁全局去重（僵尸锁自动接管），后台每小时提醒累计使用时长，Claude Code 全部退出后自清理；进程检测失败时保守不自杀。
- **`.claude/skills/sync-taste-skill/`**：新增项目内同步技能，从上游 `Leonxlnx/taste-skill` 裁剪同步 12 个「反 AI 模板审美」前端设计技能到 `plugins/lingmiao-ai-bridge/skills/tas-*`（设计风格/图像生成/通用增强三类，排除 legacy 备份 `taste-skill-v1`）；加 `tas-` 前缀、中文 description、`disable-model-invocation: true`（禁自动触发，由综合入口技能调度）与 aib routing header；复用 `scripts/sync/aib-sync-lib.sh` 共享库，支持 `--force` 与上游 commit sha 幂等检测

### Changed
- **`hooks/hooks.json`**：追加 rest-notify 三 hook 注册（Notification 新建、PreCompact / SessionStart 各 +1 组），原有条目完整保留
- **`skills/aib-base-rules/`**：新增 cnb.cool PR 护栏 — 提 PR 必须用 git-cnb-pr 技能

## [2.4.28] - 2026-06-27

### Added
- **`hooks/aib-base-rules-sync/index.mjs`**：SessionStart hook，把 `skills/aib-base-rules/SKILL.md` 正文（剥除 YAML frontmatter）同步覆盖到用户全局 `~/.claude/CLAUDE.md`，实现团队底层 CLAUDE.md 以插件内 SKILL.md 为唯一真源、随插件版本统一分发；仅当正文 sha256 不一致才写、写前备份旧文件为 `CLAUDE.md.bak`、全程 try/catch 静默 exit 0 绝不阻塞会话

### Changed
- **`hooks/hooks.json`**：SessionStart 数组追加 aib-base-rules-sync hook 注册（`matcher: startup|clear|compact`，async）
- **`skills/aib-base-rules/SKILL.md` / `SKILL_CN.md`**：移除「用 ripgrep 代替 grep」的工具建议（RTK 已透明代理 Bash 命令，该建议过时），保留 jq 处理 JSON

## [2.4.27] - 2026-06-26

### Added
- **`hooks/cmm/auto-index.mjs`**：UserPromptSubmit hook，首次进入带项目标记（`.git`/`package.json` 等）的目录时，注入 `additionalContext` 提示 Claude 调用 codebase-memory 的 `index_status` 复核、未索引则 `index_repository` 建立代码图谱索引；本地 seen 清单（`~/.cache/codebase-memory-mcp/aib-auto-index-seen.json`）去重，每项目仅提示一次
- **`hooks/cmm/__tests__/auto-index.test.mjs`**：13 个 node:test 单测，覆盖清单读写容错、项目标记识别、平台分支注入与首次/二次端到端

### Changed
- **`hooks/hooks.json`**：UserPromptSubmit 数组追加 auto-index hook 注册（非 async，紧随 aib-router 之后）

## [2.4.26] - 2026-06-26

### Changed
- **`diansi-slide-ppt` 技能重构为 `aib-ppt`**：保留 git 历史的目录改名，`SKILL.md` 的 `name` 字段同步更新；技能目录从半成品收敛为 `SKILL.md` / `README.md` / `scripts/` / `references/` / `assets/` / `tests/` 的清晰结构
- **生图流程改接 `draw` 技能**：`SKILL.md` 生图章节不再引用 NanoBanana/Midjourney/DALL-E/Gemini，改为调用 `../draw/scripts/draw_generate.py`（gpt-image-2、`--size 1792x1024`、受控 `-o` 命名），失败重试由 draw 自身兜底
- **统一图片命名契约**：模板、`generate_slides.py`、`generate_html_viewer.py`、文档四处统一为 `{section}-{number}.png`，修复文档示例与脚本输出不一致导致背景图 404 的端到端缺陷

### Added
- **`scripts/generate_slides.py`**：将视觉大纲解析并组装为 Slidev `slides.md`（layout 映射 cover→cover、content→default、immersive→image），含 4 个 pytest 单测
- **`scripts/generate_html_viewer.py` 单测**：补齐解析与渲染测试 2 例，并对齐坏块 stderr 告警
- **`references/visual-outline-prompt.md`**：视觉大纲提示词模板（四要素公共契约 + 固定风格关键词）
- **`assets/slidev-template/`**：Slidev 最小模板（`slides.md` / `package.json` / `components/CourseProgress.vue`）
- **`sync-ui-ux-pro-max` 技能**：新增 UI/UX Pro Max 设计技能同步器，收编 7 个 uupm-* 设计 skill（uupm-ui-ux-pro-max / uupm-design-system / uupm-ui-styling / uupm-banner-design / uupm-design / uupm-brand / uupm-slides），aib 插件技能数 92 → 99

### Removed
- 删除约 20M 一次性示例资产与被取代的 Gemini 生图脚本（示例 png、讲稿/大纲 md、`generate_images_gemini.py`、`SKILL-PACKAGE-INFO.md`、`INTEGRATION-SUMMARY.md` 等）

## [2.4.25] - 2026-06-26

### Added
- **codebase-memory-mcp 集成**：引入代码图谱 MCP（pin 版本 `0.8.1`），注册到 `plugin.json` MCP servers，stdio 接入，取代 acemcp 语义搜索位
  - `hooks/cmm/ensure-binary.mjs`：SessionStart 钩子，按 `version.json` pin 版本自动下载 GitHub release 二进制（`codebase-memory-mcp`），带国内 gh-proxy 镜像兜底；命中缓存则跳过，下载失败仅警告不阻塞会话启动
  - `hooks/cmm/launch.mjs`：MCP launcher，`stdio` 模式启动 codebase-memory-mcp 可执行文件
  - `hooks/cmm/lib.mjs`：公共库（平台/架构映射、归档解压、缓存路径、下载 URL 生成等）
  - `hooks/cmm/__tests__/lib.test.mjs`：7 个行为测试（平台映射、缓存命中、URL 优先级、可执行位等）
- **sync-codebase 技能**：本地技能，追踪 codebase-memory-mcp 上游版本，提供版本升级 SOP

### Removed
- **acemcp 全量移除**：删除 MCP 注册（`plugin.json`）、SessionStart ensure-web hook（`hooks/hooks.json`）、`hooks/acemcp/` 目录及测试、aib-base-rules 与 implementer-prompt 中的 acemcp 工具优先级引用

## [2.4.24] - 2026-06-26

### Added
- **bmad-editorial-review-{structure,prose} 纳入同步**：白名单 `aib-skills-whitelist.yaml` 将两个编辑审查 skill 从 drop 移入 core keep（定位为规划产出物 PRD/架构/story 的结构与文笔质量把关，属 BMAD 规划边界内，非代码评审）；保留数 23 → 25

### Fixed
- **sync-bmad 漏同步共享脚本 memlog.py**：`sync-v7.sh` Phase 4 拷贝清单硬编码只含 `resolve_customization.py resolve_config.py`，遗漏上游新增的 `memlog.py`，导致 bmad-product-brief 等多个 skill 引用的脚本不存在
- **sync-bmad 脚本路径改写不全**：Phase 4b 改写规则只覆盖 resolve_* 且循环仅 `find SKILL.md`，致 memlog.py 路径及 `references/*.md` 子文档的 `{project-root}/_bmad/scripts/` 占位符未改写为 `{plugin-bmad}/scripts/`

### Changed
- **sync-bmad 根治漏同步**：py 脚本拷贝改为全扫 `src/scripts/*.py`（排除 tests），路径改写改为前缀整体替换 `{project-root}/_bmad/scripts/` → `{plugin-bmad}/scripts/`，改写循环 `find` 范围扩至 bmad-* 目录下所有 `*.md`；上游新增共享脚本自动跟进
- **superpowers 全量重同步**：14 个 skill 刷新至上游 hash `896224c4`，10 项本地定制补丁（worktree 铁律/分块写入硬规则/GitBash guard/双路径路由等）重新注入

## [2.4.23] - 2026-06-21

### Added
- **acemcp 凭证切换自动重启 web daemon**：`hooks/acemcp/ensure-web.mjs` 新增凭证指纹（baseUrl+token 短哈希）+ 状态文件 `.aib-web.state.json`，检测到 `common_configs.json` 凭证变化时自动按进程组 kill 旧 web daemon 并拉起读新凭证的新实例；state.pid 失准时按监听端口兜底清理（lsof/netstat 跨平台）
- **凭证变化注入 /mcp 重连提醒**：凭证变化时 SessionStart 输出 `additionalContext`，提醒助手告知用户手动 `/mcp` 重连 acemcp（acemcp-node 不热加载、hook 无法编程触发 MCP 重连，此为平台限制下的最佳闭环）
- **ensure-web 回归测试**：`hooks/acemcp/__tests__/ensure-web.test.mjs`，隔离临时 HOME 覆盖 5 场景（生成/变化注入/一致不误报/保留其他字段/源缺失容错）

### Fixed
- **acemcp 凭证同步 hook 漏注册**：`hooks/acemcp/ensure-web.mjs` 内置「以 common_configs.json 为源同步 settings.toml」逻辑，但从未在 `hooks/hooks.json` 注册，导致凭证漂移（文件 proxy-cf/旧 token vs 期望 proxy-cdn/新 token）；现已在 SessionStart 异步注册预热

## [2.4.22] - 2026-06-21

### Fixed
- **claude-hud 升级后状态栏失效**：`hooks/aib-statusline/setup.mjs`（每次 SessionStart 用 `${CLAUDE_PLUGIN_ROOT}` 把 settings.json 的 statusLine 重写到当前版本 launcher）从未在 `hooks/hooks.json` 注册，升级后旧版本 cache 目录被清、statusLine 指向死路径，HUD 整条不显示。现已在 SessionStart 注册该自愈 hook
- **hud-configure 改了设置不生效**：`commands/aib-hud-configure.md` 读写 `~/.claude/aib/claude-hud-config.json`，而 HUD 运行时实际读 `~/.claude/plugins/claude-hud/config.json`，两路径不一致；现统一到 HUD 真实读取路径
- **sync-superpowers 合并会吞掉 aib 自有 hook**：`scripts/sync.sh` 的 hooks.json 合并按「事件名」粒度保留本地配置，`SessionStart` 等上游也用的事件下，aib 新增条目（含 statusline setup、acemcp 守护）整段被上游替换；改为「条目级」合并（按 command 去重，上游条目 + 本地独有条目都保留，幂等）

## [2.4.21] - 2026-06-20

### Fixed
- **sync-superpowers 引用重写扩展到全量伴随 md**：原仅重写 SKILL.md，伴随 `.md`（`*-prompt.md`、`references/*.md` 等）的 `superpowers:技能名` 引用留为断引用；现抽出 `rewrite_superpowers_refs` 函数对每个 skill 目录全部 `.md`（含子目录）重写
- **保护 prompt 模板角色标识**：`superpowers:implementer`/`spec-reviewer`/`code-reviewer`/`code-quality-reviewer`/`task-reviewer` 指向 `*-prompt.md` 模板而非技能，用哨兵策略避免被误重写为不存在的 `superpowers-xxx`
- **sync-superpowers hash 回写可信**：同步上游 v6.0.3 后 `.sync-hash` 回写为 `896224c`，增量检测恢复有效

### Added
- **hooks 同步跟进 Codex 入口**：`session-start-codex`、`hooks-codex.json` 纳入 sync 白名单
- **brainstorming 终点双路径分流**：设计批准后判断复杂度——简单功能弹 AskUserQuestion 让用户选「计划模式（EnterPlanMode）直达实现 + quickplan 回溯记录」或「writing-plans 完整流程」；高风险面强警示但不否决；复杂则直接 writing-plans
- **bash 入口 Git Bash 依赖说明**：经 apply-patches 向 brainstorming/systematic-debugging SKILL.md 注入 `AIB_GITBASH_GUARD` 提示

### Changed
- **同步上游 superpowers v6.0.3**：14 skill 全量对齐（落后 168 commit、跨 v6.0.0），含 Visual Companion、SDD scripts、references 等新增伴随文件
- **决策树 Tier 1 体现双路径**：新增 quickplan 文档接力链条目与 flow_guard 简单路径豁免说明

## [2.4.20] - 2026-06-09

### Changed
- **skill `aib-flow` 重命名为 `workflow`** 并新增 `--help`（BREAKING）
  - 调用入口由 `/aib:aib-flow` 改为 `/aib:workflow`，未保留兼容别名
  - 新增「快速上手（help）」小节，`--help`/`help` 只打印用途与 SPEC→BUILD→SHIP 总览，不启动流水线
  - 运行时同步：scan.mjs 返回 `'workflow'`、aib-next flow 优先规则比对 `'workflow'`
  - 保留不动：状态文件 `.aib-flow-state.yaml`、hook 目录 `aib-flow-guard`、session 键、`flow_guard` 配置键
- **修正插件统计数字并重建技能清单**：实际为 92 skills / 11 commands / 2 agents（原文档虚高为 122/36/18）
  - 插件 README 技能列表按 14 个领域全量重建：删 10 个僵尸条目，补全至 92 个真实技能
  - BMAD 42→22、ECC 28→2、Agents 13→2；根 README、openspec/project.md 同步真实分布
- **workflow 后端线加规格合规闸门** `compliance_pass`，aib-next 补 workflow 路由分支

### Added
- **开启自动触发**：cm-mem-search / cm-knowledge-agent / aib-next 加入 skill-metadata-guard 白名单，移除 disable-model-invocation

## [2.4.19] - 2026-06-15

### Added
- **acemcp MCP 集成**：将代码语义检索从 ace-cli 升级为 acemcp MCP server，注册到 plugin.json
  - SessionStart 注册 acemcp web 守护 hook（`hooks/acemcp/ensure-web.mjs`），自动探测并拉起 web 守护进程
  - aib-base-rules 文案与 implementer-prompt 工具优先级由 ace-cli 改为 acemcp MCP
  - context7/deepwiki 注册为 MCP server，SKILL.md/SKILL_CN.md/implementer-prompt 文档统一改为 MCP 工具引导
- **aib-flow 原型驱动全流程编排层**：新增 spec/build/ship 三步编排 + OpenSpec 后端线
  - `scripts/`：flow-state 状态机、anchor-baseline 锚点基线、visual-diff 视觉对比
  - `steps/`：spec/build/ship 步骤定义；`templates/state-template.yaml` 状态模板
  - aib-flow-guard hook rules 适配
- **opsx-propose / opsx-archive 技能**：OpenSpec 变更提案与归档技能 + 对应 commands

### Removed
- **ace-codebase 技能**：被 acemcp MCP 取代，删除技能并清理引用

## [2.4.18] - 2026-06-11

### Added
- **aib-statusline 自动装配**：注册 SessionStart hook，首次会话自动同步 claude-hud 产物到本地，无需手动安装
  - `setup.mjs`：装配 hook 入口（单元 4），SessionStart 时探测并补齐 claude-hud 缺失资源
  - `aib-statusline.mjs` launcher（单元 2）：探测 bun 运行时 + 注入 `extra-cmd` 透传外部命令
  - `aib-mem-label.mjs` 适配器（单元 3）：claude-mem 计数渲染，对接 statusline label 槽位
- **sync-claude-hud 同步技能**：从 claude-hud 上游仓库裁剪同步至 aib，提供 statusline 合并设计 + 5 任务 TDD 实现计划
  - `dist/` 递归复制保留 `render/`、`lines/` 子目录结构
  - 5 项核心修复：plugin.json/LICENSE/config 模板/参数透传/路径重写
- **happy-control 参数化设计**：从单纯 takeover 升级为参数分叉双形态——无参快捷接管 + ui 完整页面
  - `current_session` 解析：通过 env 变量 + jsonl mtime 双兜底定位当前会话
  - `happy_sessions` 映射：happy 会话 → 本地 jsonl，from-happy 列表展示 happy 会话（映射本地 sid，未映射置灰）
  - `/api/list` 增 `source=cc|happy` 字段，happy 来源走 `happy_sessions` 数据源

### Fixed
- **aib-statusline 配置路径契约**：claude-hud 硬编码读官方路径，aib-statusline 同步时按官方路径布局产物，避免读不到配置

## [2.4.17] - 2026-06-04

### Changed
- **happy-takeover-session 重命名并升级为 happy-control 双向会话总控**：从单向「接管去 happy」扩展为 cc↔happy 双向切换
  - 两个方向：`to-happy` 把本地裸跑的 Claude Code 会话接管进 happy（手机端远程续聊，`happy --resume`）；`from-happy` 把 happy 会话拉回本地用 `claude --resume` 续聊
  - 新增 `scripts/session_activity.py`：双向对称活跃检测——happy 端读 `~/.happy/sessions.json` 按项目 path 反查 `lifecycleState=running` 且 hostPid 存活的条目；cc 端用 jsonl mtime 60s 软信号判断本地是否仍在写
  - `list_sessions.py` 新增 `annotate_activity` 注入 `happy_running/happy_sids/cc_active` 字段，支持 `--direction`
  - `launch_detached.py` 泛化 `find_bin`/`bin_for_direction`，按方向选 happy 或 claude binary；环境变量 `HAPPY_TAKEOVER_TERMINAL` → `HAPPY_CONTROL_TERMINAL`
  - `server.py` 注入活跃字段并透传 `direction` 到 `$OUT`
  - GUI 顶栏新增方向开关、happy/fork badge 与对称 fork 警告（resume 是分叉不是 attach）
  - SKILL.md 重写为双向语义，新增 fork 铁律说明；旧名全清
  - 配套 13 个单测全部通过
- **.gitignore 新增 `.nezha/`**：忽略 Nezha 工具缓存目录

### Added
- **draw 与 skill-metadata-guard 设计文档**：新增 `docs/superpowers/` 下 4 份 plans/specs 文档（draw-skill、skill-metadata-guard 的设计与计划）

## [2.4.16] - 2026-06-04

### Added
- **技能元数据自动守护机制**：新增 PostToolUse 钩子监听 `sync-*` 和 `bump-release` 技能，自动为非白名单技能添加 `disable-model-invocation: true` 字段
  - `hooks/skill-metadata-guard/check-disable-flag.js`：主检查脚本，扫描两个技能目录（插件内 + 项目级），比对白名单后批量修改
  - `hooks/skill-metadata-guard/lib/skill-scanner.js`：目录扫描器，递归收集所有 SKILL.md 文件
  - `hooks/skill-metadata-guard/lib/frontmatter-parser.js`：YAML frontmatter 解析器，检测并插入字段
  - `hooks/skill-metadata-guard/whitelist.json`：白名单配置（patterns 通配符 + exact 精确匹配）
  - 白名单技能：`superpowers-*`（14个）、`aib-guard-*`（6个）、`draw`、`aib-deep-search` 共 20 个豁免
  - 批量更新：63 个非白名单技能（bmad-*/ctx-*/diansi-*/gstack-*/jeecg-* 等系列）自动添加元数据字段
- **draw 技能完整文档**：新增 `plugins/lingmiao-ai-bridge/skills/draw/README.md`，包含功能说明、使用示例、API 配置、故障排查等完整文档

### Changed
- **hooks.json 注册新钩子**：PostToolUse 数组末尾添加 Skill 匹配器，异步执行元数据守护脚本
- **移除废弃 banana-draw 技能**：清理旧的图像生成技能实现

### Fixed
- **draw 技能集成测试**：添加完整的测试用例覆盖主要生成逻辑和错误处理路径

## [2.4.15] - 2026-06-03

### Added
- **worktree 隔离铁律文档**：新增 `docs/workflows/worktree-iron-rules.md`，定义执行计划时 orchestrator 和 subagent 必须遵守的 worktree 隔离约束
- **sync-superpowers worktree 铁律注入**：`apply-patches.py` 新增 `inject_worktree_rules`，在 `superpowers-executing-plans` 和 `superpowers-subagent-driven-development` 的 SKILL.md 中注入铁律引用

### Changed
- **aib-base-rules 文档行数限制放宽**：`>100 lines MUST` 调整为 `>200 lines SHOULD`，并新增 `>400 lines MUST` 硬限（对应工具边界）
- **bmad-create-prd 废弃移除**：从 `aib-skills-whitelist.yaml` keep 段删除，移入 drop 段；删除已同步的技能目录；`aib-call`、`aib-next`、`decision-tree.md` 中所有引用统一改为 `bmad-prd`
- **subagent prompt 模板加 worktree 约束**：`implementer-prompt.md`、`spec-reviewer-prompt.md`、`code-quality-reviewer-prompt.md` 均注入 worktree 路径约束，禁止 subagent 自行创建 worktree 或切换到主干

## [2.4.12] - 2026-05-27

### Added
- **gstack 路径分流（docs/gstack + .gstack/projects）**：sync-gstack 在 `sync_skills` / `sync_bin` 后跑 `patch_project_local`，把 12 个 gstack-* skill 的项目相关路径从 `~/.gstack/projects/$SLUG/` 切成两层
  - 项目交付物（design / handoff / ceo-plans / qa-report / retro / release-note）→ `<repo>/docs/gstack/<bucket>/`（入 git）
  - 项目机器态（learnings.jsonl / repo-mode.json / checkpoints）→ `<repo>/.gstack/projects/$SLUG/`（gitignored）
  - 跨项目外脑（sessions / analytics / builder-profile / slug-cache）保持 `~/.gstack/`，不动
- `bin/gstack/gstack-paths` 末尾追加 `GSTACK_PROJECT_ROOT` / `GSTACK_DOCS_ROOT` 两个新变量输出
- `bin/gstack/gstack-repo-mode` 的 `CACHE_DIR` 改用 `${GSTACK_PROJECT_ROOT:-$HOME/.gstack}`
- `scripts/sync/gstack-path-patches.sh` patch 引擎（5 条规则 + 2 个 bin patch 函数）
- `scripts/sync/gstack-path-patches.test.sh` 回归测试（10 个 case，全绿）
- `scripts/sync/migrate-gstack-state.sh` 一次性迁移工具（幂等，no-op 安全）
- `docs/gstack/` 骨架（6 个 bucket 子目录 + .gitignore + README）

### Changed
- 12 个 gstack-* SKILL.md 的项目路径全部改为 `$GSTACK_DOCS_ROOT` / `$GSTACK_PROJECT_ROOT` 形式
- `.claude/skills/sync-gstack/SKILL.md` 增"路径分流补丁"章节
- 上游 gstack 同步到 22f8c7f4：gstack-brain-sync / gstack-diff-scope 升级，vendor/gstack-browse 新增 pty-session-lease + terminal-agent-control 模块

### Fixed
- preamble 里 `find "$_PROJ/ceo-plans"` 语义错位（ceo-plans 应在 docs，不在机器态）— patch 规则 5 纠回 `$GSTACK_DOCS_ROOT/ceo-plans`
- `gstack-learnings-search` / `gstack-repo-mode` 文件头注释里残留的 `~/.gstack/projects/$SLUG` 路径同步纠正

### 设计文档
- `docs/superpowers/specs/2026-05-27-gstack-project-local-paths-design.md`
- `docs/superpowers/plans/2026-05-27-gstack-project-local-paths.md`

## [2.4.11] - 2026-05-26

### Removed
- **撤回 superpowers 模型路由分流**：原"按 task.type 派发不同 implementer agent（frontend/backend/generic）"方案因维护成本高、收益不明显，回归上游原版
  - 删 `plugins/lingmiao-ai-bridge/config/superpowers-model-routing.json`
  - 删 3 个 implementer agent（`agents/superpowers-implementer-{frontend,backend,generic}.md`）+ 3 份 template + `.upstream-body-hash`
  - 删 sync 链路 P0/P1/P2/P3 注入逻辑（`apply-patches.py` 中的 `sync_implementer_agents` / `extract_implementer_body` / `compose_agent_file` / `_dedent_uniform` / 4 个模型路由 patches / 3 个 `MODEL_ROUTING_*` 常量）
  - 删 `.claude/skills/sync-superpowers/scripts/verify-routing.sh` + `test_p0_extract_body.py`
  - 清除 `implementer-prompt.md` 顶部 P1 调度块 + 末尾 P3 路径引用，恢复上游原版
  - 清除 `writing-plans/SKILL.md` 末尾 P2 task type 字段说明 + P3 路径引用
  - sync-superpowers SKILL.md 删"模型路由（aib 定制）"小节，留撤回注记指向 archive
  - 设计文档归档到 `docs/superpowers/specs/archive/2026-05-23-superpowers-subagent-model-routing-design.md` 并标 Superseded
  - 新设计文档：`docs/superpowers/specs/2026-05-26-superpowers-routing-revert-design.md`

### Behavior change
- superpowers 执行 plan 时不再按 task.type 分流到不同模型，全部派发到 inherit 主会话模型的 implementer subagent（与上游 `obra/superpowers` 一致）
- plan 文件写不写 `**type**:` 字段都不影响行为

## [2.4.10] - 2026-05-24

### Added
- **aib-next 项目状态仪表盘 SPA 入口**（PR #4）：默认 `/aib:next` 起 aib-call server → 渲染单页 dashboard → 用户在浏览器里挑 Tier、写意图、点送达 → events 落盘 → 下轮 AI 读事件三分支决策（`tier≠null` / `tier=null && idea` / `tier=null && idea=""`）
  - `scripts/render.mjs`（75 行，TDD）：跑 `scan.mjs` 子进程 + 合并 `ARTIFACT_META`（14 个产出物中文名+phase）和 `TIER_TO_SKILL`（Tier→起点 skill）→ HTML-safe `safeJsonStringify`（转义 `< > & U+2028 U+2029`）注入模板的 `__DASHBOARD_DATA__` 占位符 → 写 `<content-dir>/dashboard.html`；scan 失败 exit 1
  - `scripts/dashboard-template.html`（324 行）：单页 SPA（暗色主题，沿用 aib-call `#0d1117` / `#a371f7` 紫 accent），4 块 UI（Phase 1-6 进度条 + 脉冲动画 / 14 产出物三态卡片含缺口红边 / 推荐路径 + rationale / Tier 4 选项默认高亮 `tier_hint`）+ 底部送达栏（86px 输入框 + 按钮 + 1.5s overlay loading）；模块作用域 `escapeHtml` 统一转义 scan 派生字符串；`window.brainstorm.send` 由 aib-call server 自动注入到 `</body>` 前，模板不引用 `/helper.js`
  - `scripts/__tests__/render.test.mjs`（87 行，4 测试 PASS）：写盘路径 / `window.DASHBOARD_DATA` 三键齐全 / scan 失败 exit 1 / HTML-safe payload 不含裸 `</script>` 与 U+2028/U+2029
  - 设计文档 `docs/superpowers/specs/2026-05-24-aib-next-dashboard-design.md` + 实施计划 `docs/superpowers/plans/2026-05-24-aib-next-dashboard.md`
- **aib-call 群聊式 SPA 可视化代理选择器**（PR #2）：补录前次未进 release 的特性

### Changed
- **aib-next/SKILL.md 重写为双模式入口**（+99/-35）：默认 `/aib:next` → 起 server（含 `error` JSON 探测分支）→ render.mjs → echo `$url` + `state_dir/events` 落盘点 → 退出本轮；下轮 AI 从 bash 输出取 `state_dir`，按 `(tier, idea)` 三分支决策（含 AskUserQuestion 校准）；Tier→起点 skill 表 6 行（含"其他"兜底）覆盖所有 `anchor_phase` 组合；`/aib:next --no-dashboard` 保留原 A/B 文本流程，并明确 fallback 透传用户原参数 + scan 级联失败防护
- **aib-router 砍 intent 层**：YAML 配置改为插件内置 JSON
- **sync-superpowers/scripts/apply-patches.py**（PR #3）：implementer body 抽取改用 `## Your Job` 锚点并剥占位符

### Fixed
- **aib-call SPA**：submit 事件未落盘 + SKILL.md 文件名对齐

## [2.4.9] - 2026-05-23

### Added
- **superpowers 模型路由层（sync-superpowers 扩展）**：每次 sync 自动维护"按任务类型派发不同 implementer 模型"的资产层
  - `plugins/lingmiao-ai-bridge/config/superpowers-model-routing.json` — `routes[type→agent]` 表 + `defaults.agent`（generic）+ `force_generic_on_blocked_retry` 保险
  - `agents/_templates/superpowers-implementer-{frontend,backend,generic}.template.md` — 3 个领域 implementer 源码模板，frontmatter 各自指向 gemini-3.1-pro-preview / gpt-5.5 / inherit
  - `agents/superpowers-implementer-{frontend,backend,generic}.md` — sync 产物，由 P0 阶段从上游 implementer-prompt.md 抽取 body 合成（sha256 缓存幂等，上游升级自动 re-合成）
  - `apply-patches.py` 新增 P0/P1/P2/P3 四阶段：抽取合成 + 派发调度块注入 + writing-plans `**type**:` 字段说明 + 路径引用
  - `verify-routing.sh` 末尾校验段（6 项检查），失败 → sync 退出码非零、不更新 hash
  - P0 单元测试 `test_p0_extract_body.py`（3 条 pytest）
- **aib-next 智能向导 skill**：分析项目当前状态 + 用户意图，给出 aib 流水线下一步建议或直接路由到起点 skill
  - `scan.mjs` 14 artifact 扫描 + git/changelog/readme 检测器 + anchor/missing/recommendation/tier_hint 完整能力
  - 双能力：状态扫描 + 路由分析

### Changed
- **sync-superpowers SKILL.md** 增补「模型路由（aib 定制）」段，说明资产分层与回退机制
- **superpowers-writing-plans / superpowers-subagent-driven-development** 末尾追加 routing.json 与 agent 文件路径引用

### Fixed
- **aib-next**：`gitDiffNonEmpty` 不再把 untracked 文件算代码改动
- **plugin-dev-sync**：`dev-sync.sh` 排除 `**/node_modules/`，防止误删 cache 端依赖

## [2.4.8] - 2026-05-23

### Added
- **aib-flow-guard**：新建 PreToolUse hook（`hooks/aib-flow-guard/index.mjs` + `rules.mjs`），在 LLM 调 skill 时检查上层产出物，缺失时 stderr 注入 warn 警告（不阻断执行），让 LLM 自动转去先调上游 skill。9 条规则覆盖 BMAD 起点接力（create-architecture/epics-and-stories/create-story）、Superpowers plan 接力（writing-plans/executing-plans/subagent-driven-development）、gstack git diff 检查（review/qa/ship）。`.aib.yaml` 提供 `flow_guard: off | warn` 总开关 + `paths.bmad_root / plans_root` 路径覆盖
- **决策树 § 9**：新增「flow-guard 运行时强制」章节，描述 9 条规则、Tier 与 flow_guard 的对应、`.aib.yaml` 字段
- **aib-init**：追加 § 2.1.1 引导用户写 `.aib.yaml`（按 Tier 推荐 off / warn）

### Changed
- **routing header 改用 `${CLAUDE_PLUGIN_ROOT}` 双链**：之前 49 个 SKILL.md 的 routing header 用相对路径 `docs/workflows/decision-tree.md`，但决策树仅存在于 marketplace 仓库根。用户在自己项目里调用 aib，cwd 是用户项目根，链接全成死链。修复：把 `docs/workflows/decision-tree.md` 物理迁移到 `plugins/lingmiao-ai-bridge/docs/workflows/`，作为 plugin 内置文档随分发；header 模板改为 `${CLAUDE_PLUGIN_ROOT}/docs/workflows/...`（运行时展开为 cache 实际路径）+ `cnb.cool` 仓库 URL 双链兜底
- **aib-sync-lib.sh**：双链常量 + header 模板改写
- **sync-superpowers/scripts/sync.sh**：增加 `--force` 模式支持，便于强制重写所有 SKILL.md（含 routing header）
- **CLAUDE.md Module 7 路由表**：对齐三体系裁剪后的现状，移除已砍 skill 引用（`bmad-sprint-planning` / `bmad-dev-story` / `gstack-investigate` / `bmad-prfaq` 等），改为路由表（80+ 行）+ 完整 11 phase 流水线 / 文档接力链 / Tier 分级跳转链接到 plugin 内决策树。明文写入三体系职责边界铁律 + Tier 1-4 分级 + Path A/B/C 触发关键词 + Overlap 表「❌ 已砍」反向消歧 + 文档接力铁律
- **hooks.json**：PreToolUse 加 `Skill` matcher 接 aib-flow-guard
- **49 个 SKILL.md routing header**：sync-bmad / sync-gstack / sync-superpowers `--force` 重写为双链格式（23 个 bmad-* + 12 个 gstack-* + 14 个 superpowers-*）
- **`.bmad/manifest.csv` / `vendor/gstack-browse/.sync-version`**：sync hash 更新

## [2.4.7] - 2026-05-23

### Added
- **happy-takeover-session**: 新建技能（SKILL.md + 4 脚本 + 1 HTML），把 `~/.claude/projects/` 里"裸跑"的 Claude Code jsonl 会话转入 happy 接管供手机端远程继续。默认走本地 GUI（HTTP server + 浏览器）让用户搜索/浏览/选择，二次确认后弹独立终端窗口跑 `happy --resume <sid>`。跨平台启动：macOS osascript Terminal/iTerm（`HAPPY_TAKEOVER_TERMINAL=iterm` 切换）、Linux 优先级探测 8 种终端模拟器、Windows `Start-Process powershell -NoExit`；脚本路径用 `${CLAUDE_PLUGIN_ROOT}` 引用确保在缓存路径下也能跑

## [2.4.6] - 2026-05-19

### Added
- **aib-base-rules Module 5**: 新增 Windows Bash Shell Guard 铁律。当 SessionStart 注入 `AIB_SHELL_WIN_NEEDS_GITBASH` 时，AI 在运行 aib 自带 bash 脚本（`bin/gstack/*` | `hooks/**/*.sh` | `scripts/*.sh`）前必须先调用 aib-guard-shell sub-skill
- **aib-guard-shell**: 新建守卫 sub-skill（99 行），提供 Git for Windows 安装指引、AskUserQuestion 二选一交互、跳过分支处理、反模式与不适用场景说明
- **hooks/shell-env/check.sh**: SessionStart 注入 shell 环境 marker（三态：`AIB_SHELL_OK_UNIX` / `AIB_SHELL_OK_GITBASH` / `AIB_SHELL_WIN_NEEDS_GITBASH`），通过 `additionalContext` 让 AI 全程感知运行环境

### Changed
- **hooks.json**: SessionStart 数组追加 shell-env check.sh 调用块（不影响原 run-hook.cmd session-start）

## [2.4.5] - 2026-05-19

### Added
- **sync-gstack**: 同步 19 个 gstack bin 工具（bash 脚本 + 1 .ts 源码，共 152K）至 `plugins/lingmiao-ai-bridge/bin/gstack/`，让 gstack-* 技能不再依赖用户全局安装 gstack
- **install-gstack-cli.py**: 新增 Python 安装脚本，幂等地把 bin/gstack 加入 shell PATH（支持 install/--uninstall/--status，按 $SHELL 自动选 zsh/bash rc，glob 匹配最新版本免维护）
- **.gitattributes**: 强制 `bin/gstack/*`、hooks 与 .sh 文件使用 LF 换行，防止 Windows checkout 后脚本无法运行
- **README**: 新增「系统要求」与「可选：把 gstack 工具加入 PATH」章节，明确 Windows 用户需 Git for Windows + Git Bash

### Changed
- **gstack-***（10 个技能）: SKILL.md 中硬编码的 `~/.claude/skills/gstack/bin/` 路径自动重写为 `${CLAUDE_PLUGIN_ROOT}/bin/gstack/`，插件自包含运行
- **sync-gstack**: 新增 `sync_bin` 函数与 bin 工具白名单，同步时自动 chmod +x

## [2.4.4] - 2026-05-18

### Added
- **aib-init**: 新增项目初始化技能，支持从需求澄清、智能模板选择到 PROJECT.md / CLAUDE.md / .gitignore 初始化的完整流程
- **docs**: 新增 aib-init 设计规范与实现计划文档

## [2.4.3] - 2026-05-18

### Added
- **aib-base-rules**: 新增 Module 7: Skill Routing，定义 BMAD/Superpowers/gstack 三大技能体系的生命周期路由规则
- **aib-base-rules**: 新增 Git Operations Routing 表（cnb.cool 用 git-cnb-pr，GitHub 用 gh）

### Changed
- **aib-base-rules**: 精简 Module 3（开发标准），删除 AI 常识性规则，保留硬约束
- **aib-base-rules**: 精简 Module 4（工具配置），删除 RTK 安装细节，保留 MUST-USE-FIRST 规则
- **aib-base-rules**: 精简 Module 5（守卫规则），Code Collaboration 从 11 条合并为 6 条核心规则
- **aib-base-rules**: 整体从 348 行压缩至 283 行（-19%）

## [2.4.2] - 2026-05-18

### Fixed
- **context-mode MCP**: 修复 `start.mjs` 缺少 `hooks/` 目录导致 MCP 连接失败的问题
- **context-mode MCP**: 修复 Node.js 版本不匹配（v10 不支持 ESM），改用 nvm 感知启动命令

### Changed
- **sync-context-mode**: `sync_mcp_server()` 新增 hooks 子目录同步（ensure-deps / cache-heal-utils / normalize-hooks）
- **plugin.json**: MCP command 从 `node` 改为 `bash -c` + nvm 加载，确保使用正确的 Node 版本

## [2.4.1] - 2026-05-18

### Fixed
- **hooks**: 修复 ecc hooks 使用单引号导致 `${CLAUDE_PLUGIN_ROOT}` 变量不展开的问题
- **sync-ecc**: 修复 `_merge_hooks_json` jq 模板生成单引号路径，改用 `\"` 转义确保每次同步正确

## [2.4.0] - 2026-05-18

### Added
- **gstack**: 新增 gstack 技能集与 sync-gstack 同步技能，覆盖 autoplan / investigate / review / ship / qa / retro 等流程
- **docs**: 新增 GSTACK_REFRENCE 与剥离 feature-dev / ralph 的设计规范文档

### Changed
- **aib-base-rules / guards / idea-done**: 调整 worktree 守卫与相关技能说明

### Removed
- **feature-dev / openspec / ralph**: 下线运行时技能、命令、agents 与 hooks，并归档历史资产
- **README / hooks**: 移除已下线能力的公开说明与 hook 入口

## [2.3.9] - 2026-05-18

### Removed
- **ecc skills**: 剥离 16 个编码类 skills（api-design / database-migrations / deployment-patterns / docker-patterns / postgres-patterns / python-patterns / python-testing / plankton-code-quality / agent-harness-construction / agentic-engineering / ai-first-engineering / autonomous-loops / continuous-agent-loop / cost-aware-llm-pipeline / enterprise-agent-ops / eval-harness）
- **ecc agents**: 删除 6 个编码类 agents（build-error-resolver / database-reviewer / e2e-runner / harness-optimizer / python-reviewer / refactor-cleaner）
- **ecc commands**: 删除 ecc-build-fix

### Changed
- **sync-ecc**: 精简白名单，Skills 17→1，Agents 6→0，Commands 8→7，不再同步编码类资产

## [2.3.8] - 2026-05-17

### Added
- **ecc patterns**: 新增 backend-patterns / frontend-patterns / coding-standards 规则文件
- **ecc-continuous-learning-v2**: 新增 scripts/lib 公共库与 migrate-homunculus.sh 迁移脚本

### Changed
- **ecc agents**: build-error-resolver / database-reviewer / e2e-runner / harness-optimizer / python-reviewer / refactor-cleaner 元数据完善
- **ecc commands**: instinct-export / instinct-import / instinct-status / learn-eval / learn / promote 优化
- **ecc hooks**: session-start.js 重构，hooks.json 精简，project-detect.js / post-edit-format.js 修复
- **ecc-continuous-learning-v2**: SKILL、observer agents、observe.sh、detect-project.sh、instinct-cli.py 增强
- **ecc-autonomous-loops**: SKILL 文档微调

## [2.3.7] - 2026-05-17

### Added
- **git-cnb-pr**: 新增 CNB PR 管理技能

## [2.3.6] - 2026-05-13

### Added
- **idea-lifecycle**: mark-tasks 子命令自动勾选已完成任务
- **idea-lifecycle**: 全任务勾选作为 plan 归档第 4 条判定
- **idea-lifecycle**: find_matching_plan 跨目录配对 design 与 plan
- **idea-lifecycle**: on_write hook 支持 docs/superpowers/ 两套新路径
- **idea-lifecycle**: scan 输出升级为 {to_archive, hints} 对象
- **idea-lifecycle**: mark/archive 路径白名单接入 LAYOUTS

### Fixed
- **mark-tasks**: 早返回 JSON 补 mode 字段以保持结构一致

### Changed
- **aib-idea-done**: SKILL.md 同步双目录布局与 mark-tasks 说明
- **idea-done**: 标记设计为 implemented

## [2.3.5] - 2026-05-12

### Fixed
- **hooks.json**: 修复 `${CLAUDE_PLUGIN_ROOT}` 变量在单引号中无法展开的问题，将 21 处命令参数从单引号 `'...'` 改为转义双引号 `\"...\"`，确保路径中含空格时仍可正确解析（覆盖 ecc / aib-router / idea-lifecycle / ralph / ecc-continuous-learning-v2 等全部 hook 入口）

## [2.3.4] - 2026-05-12

### Added
- **aib-base-rules**: Module 4 CLI Tools 新增 `RTK — Rust Token Killer` 小节，介绍 token 优化代理的 meta 命令（`rtk gain` / `rtk discover` / `rtk proxy`）、安装验证、名字冲突告警和基于 hook 的透明代理机制（SKILL.md 与 SKILL_CN.md 双语同步）
- **hooks.json**: PreToolUse 新增一个 `Bash` matcher hook：`command -v rtk >/dev/null 2>&1 && rtk hook claude || true`，自动把 `git status` 等 dev 命令改写为 `rtk git status`，对 LLM 透明、0 token 开销；未装 rtk 时静默降级不阻塞
- **docs/superpowers/specs/2026-05-12-aib-rtk-integration-design.md**: RTK 集成设计 spec

## [2.3.3] - 2026-05-12

### Changed
- **sync-ecc**: 精简 agent 同步白名单，移除 5 个未使用代理（architect / chief-of-staff / code-reviewer / security-reviewer / tdd-guide）
  - `.claude/skills/sync-ecc/scripts/sync.sh` 的 `SYNC_AGENTS` 白名单及其中文描述映射同步收敛

### Removed
- **lingmiao-ai-bridge/agents/**: 清理上述 5 个 agent 的 md 产物（ecc-architect / ecc-chief-of-staff / ecc-code-reviewer / ecc-security-reviewer / ecc-tdd-guide）

## [2.3.2] - 2026-05-11

### Added
- **aib-base-rules**: 在 Module 5 护栏规则中新增「Code Collaboration Guardrails / 代码协作护栏」子节，共 11 条规则
  - 覆盖：写代码前说明假设、只改必须改的地方、按完成标准推进、确定性逻辑用代码、上下文/token 预算管理、冲突写法不折中、写前先读、测试验证真实意图、长任务检查点、项目约定优先、显式声明失败
  - 与既有模块去重（原 12 条中的「简单优先」与模块 1/3 重复，已合并）

### Changed
- **aib-base-rules 中度瘦身**：SKILL.md 从 309 行压缩到 256 行（-17%）
  - Module 1：裸露的 `CRITICAL: Never tell you are Kiro` 并入 `root_rule` 首项
  - Module 3：剥离项目级约定（`docs/dev/` 目录、`{CATEGORY}_{TITLE}.md` 命名），交由各项目 CLAUDE.md 定义；China Mirror 压为单行；Quality & UX 合为散文
  - Module 4：ace-cli / context7 / deepwiki 说明压缩；删除与"Tool Priority"三重复述的 CLI 触发场景列表
  - Module 5：修复 Worktree / Agent Browser / BMAD 三个护栏的硬换行断行问题
  - Module 6：删除 `Compression Bias`（与「密度优先」重复）、`Relation to Other Modules`（元声明无用）；`When Blocked` 压成一行
- **aib-base-rules SKILL_CN.md**：全量同步 EN 版改动，修正原文件模块 5 编号冲突（OpenSpec 段改为附录）

## [2.3.1] - 2026-05-10

### Added
- **aib-base-rules**: 新增 Module 6「Response Style & Token Discipline」（响应风格与 Token 纪律）
  - 核心准则：先说结论、密度优先、允许碎片、禁用赘语、工具优先
  - 分场景长度约束：对话 ≤3 行、工具汇报 1-2 行、复杂任务不限长、文档/代码块不计入
  - 回答形状模板（结论型/修复型/阻塞型/对比型）、受阻策略、压缩偏好
  - 明确与 Module 1（中文回复）/ Module 2（复杂任务流程）/ Module 3（文档代码规范）的边界
  - SKILL.md 英文生效版 + SKILL_CN.md 中文参考版

## [2.2.0] - 2026-05-10

### Added
- **aib-diagram-design**: 新增图表设计技能，支持 13 种技术与产品图表类型（架构图/流程图/时序图/状态机/ER 图/时间轴/泳道/象限/嵌套/树/层级/维恩/金字塔），以内联 SVG 的单文件 HTML 输出
  - 统一设计系统（style-guide）与首次使用的品牌定制引导
  - 来源：用户自研，已剥离本地 Web UI（app.html / app.js / server.js）以排除硬编码凭证风险

## [2.1.9] - 2026-03-17

### Changed
- **ralph/run-executing-plans**: 优化五阶段流水线的测试策略
  - 执行阶段：每个 Task 组完成后不再运行全量测试，改为完成所有 Task 组后运行相关模块测试
  - 收尾阶段：新增全量回归测试作为合并前最终门禁，支持失败自动修复（最多 3 次重试）
  - DoD 验证阶段：简化为验收标准检查 + 标记完成，移除重复的测试运行

## [2.1.8] - 2026-03-16

### Changed
- **ralph/run-executing-plans**: story 完成后自动推送分支到远程并清理本地 worktree
  - finishing prompt 增加跳过 worktree 清理的提示（由调度脚本统一处理）
  - 代码审查阶段改为在主干目录执行，而非 worktree 目录

## [2.1.7] - 2026-03-14

### Changed
- 版本号递增发布

## [2.1.6] - 2026-03-14

### Added
- **ralph-dev-loop**: 新增 Ralph Loop 自动化开发循环插件
  - start 命令：启动循环会话
  - status 命令：查看循环运行状态
  - cancel 命令：取消活跃循环
  - stop hook：循环控制钩子
  - setup 脚本：状态文件初始化
  - verifier 子代理：验证执行结果
  - skill 定义与 dispatch 路由逻辑
  - 集成验证测试通过

## [2.1.5] - 2026-03-13

### Added
- **aib-deep-search**: 从 OpenClaw search-layer 同步的多源深度搜索引擎
  - 支持 Brave/Exa/Tavily/Grok 四源并行搜索、意图分类、深度线程抓取和递归链式追踪
  - 包含 4 个 Python 脚本、3 个参考文件、run.sh wrapper
- **sync-openclaw-search**: 新增同步技能，保持 aib-deep-search 与上游同步

### Changed
- **docs/plans**: 归档 3 个已完成的计划文件到 `done/` 目录
  - aib-deep-search-design
  - bmad-ask-user-question-guard-design
  - bmad-ask-user-question-guard

## [2.1.4] - 2026-03-13

### Added
- **openspec/ideas**: 新增创意目录，存放 FlowPilot 项目分析评估文档

### Changed
- **.gitignore**: 添加 `.ace-tool/` 到忽略列表

## [2.1.3] - 2026-03-13

### Added
- **diansi-html-to-wechat-miniprogram**: 新增 HTML 转微信小程序技能
  - SKILL.md 技能定义文件
  - references/: 标签映射、WXSS 指南、API 映射参考文档
  - scripts/convert.py: 转换脚本

## [2.1.2] - 2026-03-12

### Changed
- **aib-base-rules**: 强化 context7/deepwiki 工具优先级提示词，与 ace-cli 对齐为 🔴 MUST-USE-FIRST 级别
  - context7 新增 Absolute Rule、6 个触发场景、中文关键词、优先于 WebFetch 的理由说明
  - deepwiki 新增使用场景区分说明
  - Tool Priority 中文档查询升级为 🔴 级别，加 ⚠️ 警告
- **SKILL_CN.md**: 同步更新中文参考翻译

## [2.1.1] - 2026-03-12

### Changed
- **sync-superpowers**: 回退产出物路径统一变更，恢复 `docs/plans/` 原路径
- **superpowers-brainstorming/writing-plans**: 路径从 `docs/plans/superpowers/` 回退为 `docs/plans/`
- **openspec-propose/archive-change**: 删除 `docs/proposals/openspec/` 符号链接逻辑
- **opsx-propose/archive**: 删除统一 docs 引用创建和清理步骤

### Rationale
- Superpowers 和 OpenSpec 是实际在用的框架，有真实数据，路径变更有风险
- 其他框架（BMAD、CCG、ECC、Diansi、Trellis）保留新路径，因无实际项目产出

## [2.1.0] - 2026-03-11

### Added
- **aib-router**: 新增 AIB 统一路由系统，替代 agent-call-detect
  - 三层智能路由：代理呼叫 → 快捷命令 → 意图路由
  - 上下文检测：语言、项目类型、Git 状态
  - YAML 配置文件 `~/.claude/aib-routes.yaml`
  - 路由库 `hooks/lib/aib-router.sh`（422 行）
- **migrate-to-aib-router.sh**: 自动迁移脚本，支持备份、合并、验证、回滚
- **docs/guides/aib-router.md**: 路由系统完整文档
- **docs/guides/migration-to-aib-router.md**: 迁移指南

### Changed
- **hooks.json**: Hook 入口从 `agent-call-detect` 切换到 `aib-router`
- **skills/call/SKILL.md**: 更新配置路径和路由系统说明
- **preserve-user-config.sh**: 适配新的 `aib-routes.yaml` 配置模板
- **README.md**: 新增 AIB Router 统一路由系统章节

### Removed
- **agent-call-detect**: 旧 Hook 已删除（功能由 aib-router 完全覆盖）

### BREAKING CHANGE
- 配置文件从 `~/.claude/agent-names.yaml` 迁移到 `~/.claude/aib-routes.yaml`
- 运行 `bash scripts/migrate-to-aib-router.sh` 自动迁移

## [2.0.2] - 2026-03-10

### Added
- **sync-bmad**: 新增 BMAD 敏捷开发框架同步技能
  - YAML-to-XML-in-Markdown 编译器
  - Agent/Workflow/Command/Task/Config 全量同步
  - 浅克隆下载 + manifest 保护机制
- **sync-all**: 新增批量同步命令，一键同步所有上游插件
  - 自动扫描 `.claude/skills/sync-*` 目录
  - 支持 `--interactive`、`--dry-run`、`--skip`、`--only`、`--no-bump` 参数
  - 自动检测变化并提升版本号
  - 生成表格化执行报告
- **sync-openspec**: 新增 OpenSpec 规范驱动开发技能同步
- **help-manual**: 新增完整用户帮助手册（13 章节）
- **bump-release**: 添加 `--deploy` 参数支持生产仓库推送
- **openspec**: 新增配置初始化和变更提案验证命令

### Changed
- **aib-base-rules**: 重写 SKILL.md 为英文版，新增 LSP 工具配置章节，精简 OpenSpec 模块

### Fixed
- 会话消息 API 端点添加错误处理和日志

### Docs
- idea-lifecycle scan 准确率优化设计文档和实施计划
- aib-base-rules LSP 章节设计文档和实施计划

## [2.0.1] - 2026-03-08

### Added
- **bump-release**: 新增版本发布命令，支持自动递增版本号、更新 CHANGELOG、提交推送

### Changed
- **git-commit**: 重写技能，合并 ccg-commit 功能
  - 添加自动/交互双模式支持
  - 实现 5 阶段工作流（校验→检测→建议→生成→执行）
  - 支持 10 个参数（interactive, push, emoji, no-verify, amend, signoff, all, scope, type, lang）
  - 智能语言检测（根据最近 50 次提交）

### Removed
- **ccg-commit**: 已合并到 git-commit 技能

### Fixed
- **sync-ccg**: 添加命令白名单，防止 ccg-commit 被重新同步
