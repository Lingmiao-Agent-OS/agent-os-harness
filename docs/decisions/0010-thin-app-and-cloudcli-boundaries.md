# 0010：灵妙 APP 薄层化与 Harness / CloudCLI 职责边界

| 属性 | 内容 |
|---|---|
| 状态 | **已采纳；本次仅记录决策，APP 与 CloudCLI 的业务改造尚未实施，参数读取契约待设计与验证** |
| 决策日期 | 2026-11-22（Asia/Shanghai） |
| 同日职责澄清 | APP 保留 Claude Code / Codex 的安装与更新；Harness 借运行中的宿主 Agent 结合实际环境完成后续初始化和依赖维护 |
| 适用仓库 | `lingmiao`、`lingmiao-marketplace`、`cloud-cli`；本次不改仓库名称 |
| 总体原则 | 各组件在自身职责内高内聚，通过明确的界面与契约协作，减少重复状态和跨进程私有耦合 |
| 文档权威 | 本文记录跨仓职责与迁移原则；各仓本地 ADR 记录自身改造清单和来源证据，不另建相互冲突的总体决策 |
| 相关决策 | [ADR-0001](0001-centralized-project-memory.md)、[ADR-0005](0005-skill-and-hook-simplification.md)、[ADR-0008](0008-playwright-cli-browser-standard.md)、[ADR-0009](0009-runtime-storage-and-git-hygiene.md) |

## 一、背景与已核对的事实

灵妙 APP 曾同时承担桌面入口、工具与插件初始化、Claude Code / Codex 配置写入、本地 Agent 进程与会话维护，以及同 CloudCLI 的双向联动。Harness 已逐步接管原生研发流程与 Doctor 组件管理，继续保留上述多套管理链路会增加迁移成本和状态冲突。

本次来源核对固定以下版本；它们是决策时的证据快照，不是后续实施必须回退的版本：

| 证据对象 | 固定版本 |
|---|---|
| 灵妙 APP 当前实现 | [`lingmiao@bead5974`](https://github.com/ripotala2024/lingmiao/commit/bead5974ddc26297f9712bc6031f4012f0f414f2) |
| Harness 当前实现 | [`lingmiao-marketplace@2fdf1618`](https://github.com/ripotala2024/lingmiao-marketplace/commit/2fdf161844ecaf41dd09abf94e49f7028fa97f81) |
| 灵妙 CloudCLI 当前实现 | [`cloud-cli@d7cae343`](https://github.com/ripotala2024/cloud-cli/commit/d7cae343e00f192952ddf3ecb5d0027b14e755e7) |
| CloudCLI 最后实际合入的官方基线 | [`siteboon/claudecodeui@4e20c29c`](https://github.com/siteboon/claudecodeui/commit/4e20c29c313071baef2d973051e8ac272afb6b4a) |
| 本次检查的官方最新 main | [`siteboon/claudecodeui@b6959148`](https://github.com/siteboon/claudecodeui/commit/b6959148ec006f258d737e72bb630ff2e5e84672) |

CloudCLI 本地合并提交 [`a6f4a201`](https://github.com/ripotala2024/cloud-cli/commit/a6f4a2019a313818264be4a11c55e15ed0d5b965) 的第二父提交为上述官方基线。来源判断同时依据父提交、实际 diff 和官方现存代码，不能仅依据提交作者、文件名或“handoff”等关键字。

## 二、组件职责与数据权威

| 组件 | 负责 | 不再由它承担的职责 |
|---|---|---|
| 灵妙 APP | Claude Code / Codex 的最小检测、安装、更新与结果验证；轻量桌面操作入口、CloudCLI 页面与连接入口、参数保存、项目与真正的用户资料、快捷模板和桌面偏好 | 扩展为通用环境安装器或 AI 修复器；维护其余插件/项目依赖初始化；覆盖宿主配置；镜像 CloudCLI 会话并双向调和状态；维持 APP 专属接管协议 |
| Harness / Doctor | 借已运行的宿主 Agent 与模型，结合环境完成项目初始化、受支持依赖/插件的诊断、安装、修复、升级和验证；研发 Skill / Hook；按 ADR-0009 管理运行目录与 Git 忽略 | 把启动宿主 CLI 的前置安装全部压给尚不可运行的 Doctor；复活已淘汰组件；读取 APP 私有任务结构来判断会话归属 |
| CloudCLI | Agent 会话的应用层管理与操作界面、官方 Chat / Shell 与 Provider 运行能力、官方会话索引和恢复 | 为已经退出的 APP 镜像状态继续维护本地定制交接链路 |
| Claude Code / Codex | 各自原生会话标识、会话文件和宿主运行行为 | 被 APP 再复制一套完整会话历史作为第二权威 |
| Agent-OS Core / Plane | 正式工作目标、业务任务和对应运行引用 | 被 APP 或 CloudCLI 的进程状态替代业务完成判定 |

“以 CloudCLI 为准”指 APP 与 CloudCLI 之间的会话管理权威。CloudCLI 自身数据库、缓存、索引及原生 Agent 会话文件继续遵循其官方架构；不以“只保存一套”为由删除它们，也不改变 Core / Plane 对正式业务状态的权威。

## 三、已采纳的决策

### D1. APP 保留宿主 CLI 安装更新，其余初始化交给 Harness

APP 保留 Claude Code / Codex 的最小检测、安装、更新和结果验证，让宿主 Agent 能先运行起来。检测只需覆盖是否安装、可执行路径、版本及安装/更新结果，优先采用经核验的官方安装与更新方式；不在 APP 实现通用环境诊断或模型驱动的修复引擎。

若某一受支持安装方式确实需要前置条件，APP 只处理这两个宿主 CLI 安装直接必需的最小部分，并明确呈现结果。不能借此恢复 Node/Bun、插件、浏览器及项目依赖的一整套安装编排。各平台安装路径与必要前置仍需在实施时验证。

除上述最小宿主入口外，APP 为插件、开发依赖和项目环境执行的初始化、检测、安装、升级、修复及其自动触发退出。Playwright、浏览器内核、CNB CLI、MCP/插件和 CloudCLI 服务的环境准备等仍需能力，由 Harness 按现行批准清单管理。

**Doctor 的目标是由运行中的 Claude Code / Codex Agent 使用其模型与工具完成环境维护。** 技能给出职责、受支持方式和验证要求；Agent 结合实际环境及操作结果选择并调整步骤：

1. 发现实际系统、架构、路径、现有版本、网络和权限条件，确定当前项目或目标环境。
2. 判断哪些组件确实缺失或不兼容，选择受支持的最小处理方案，复用可用的脚本、CLI 和安装器。
3. 调用工具执行，并根据输出验证可执行性、版本及组件实际能力；不能只凭退出码或模型陈述宣布成功。
4. 遇到错误时分析原因、在既有授权范围内调整方案并重新验证；不能重复执行同一失败命令并假定成功。
5. 完成后报告实际状态与改动；仍无法完成时说明已尝试步骤、明确阻塞和下一步，保留必要证据。

AI 负责判断与编排，可复用的脚本负责确定性执行和校验。既有适配器继续有价值，也不要求把每一种环境差异都固化为 APP 分支或专用安装器；在受支持来源和既有权限范围内，Agent 可以用宿主工具完成针对性处理。无需在 APP 内另建 AI 安装器，也不引入独立常驻的 AI 安装服务。

某次 Agent 成功完成安装/修复，与通用组件适配器已经实现是两种证据。尚未实现的结构化接口仍如实返回未实现；Agent 另用宿主工具处理时记录实际执行路径和验证结果，不伪造该接口已经可用。

- 沿用各组件已有的授权与风险边界；AI 参与不意味着跳过必要确认或验证。
- claude-mem、agent-browser 以及仅为旧流程服务的依赖按既有 ADR 退出，不搬进 Doctor 重新实现。
- 尚未验证的适配和智能处理链路继续记录为实现/验收缺口；不能把“交给 AI”写成已经保证成功。
- APP 自己的偏好读取、数据格式迁移、页面建立和连接信息处理仍属于正常启动职责。APP 产品自身更新与发布不因清理 Agent 环境初始化而删除。

启动顺序是：APP 安装/更新所选宿主 CLI 并验证可执行 → 通过官方登录或后续确认的参数生效方式使 Agent 可调用模型 → 通过受支持的插件/技能入口加载 Harness → 由 Agent 执行 Doctor 完成剩余环境初始化。CLI 已安装、模型可用、Harness 已加载分别验证，不把它们合成一个成功状态。Harness 的首次加载入口仍需核验，不能假设尚未加载的 Doctor 已可调用，也不能用 APP 覆写宿主配置补齐启动缺口。

首次安装路径不能以 CloudCLI 已可访问为前提；初次宿主登录与 Harness 加载应能通过宿主自身入口完成，具体引导方式在实施时核验。

### D2. 保留参数保存，暂不覆盖宿主配置

APP 继续保存 Claude Code、Codex 和灵妙相关参数。参数保存与参数生效分开：本阶段仅保存 APP 自身参数，不通过保存、应用、切换、启动等 APP 参数同步入口写入或覆盖宿主 `settings.json`、`config.toml`、认证文件及其他全局配置；保存失败或生效方式未支持时应如实说明。宿主和 CloudCLI 官方自身的登录、配置能力不属于这项 APP 同步清退。

Harness 直接读取 APP 参数是待验证方向。下一阶段需要明确最小读取契约、位置、版本、优先级、项目作用域以及本地/远端适用方式；不直接依赖 APP 的私有任务文件、内部数据库或 UI 状态。

Provider 地址、模型和凭证可能在 Agent 启动前就需要。不能把“技能在会话中能读到参数”视为已经解决启动问题。启动前的受控参数传递或宿主支持的读取方式必须先验证；不得用静默写回原生配置作为兜底。任何密钥内容不得写入 ADR、Git、日志或通用状态事件。

本决策没有定版参数文件格式、传输接口或凭证存储实现，也没有宣布该读取功能已存在。

### D3. APP 主会话区域承载 CloudCLI

目标是把 APP 中直接运行 Claude Code / Codex 原生界面的主要区域调整为承载 CloudCLI Web 页面。保留两种交互模式切换是允许评估的产品方案；模式切换不重新引入 APP 与 CloudCLI 的双向会话镜像或专有控制权协议。

原生终端体验优先使用 CloudCLI 官方 Shell / PTY 能力。是否保留旧 APP 原生执行器作为过渡、使用何种页面嵌入方式、登录与导航如何适配，属于后续实现方案；没有在本次把旧执行器定为必须长期保留的第二运行时。

APP 与 CloudCLI 通过公开、明确的 UI / API 契约连接；不读取 CloudCLI 私有 SQLite 表，不依赖它为 APP 导入专属任务结构。需要的本地连接、项目入口和快捷模板继续由 APP 提供。

### D4. APP 退出双向会话同步

取消 APP 为 CloudCLI 维护的镜像会话、名称/状态双向回写、会话自动反向发现和控制权协调。APP 可以保存连接地址、导航引用和必要的短期显示状态，但不能据此建立另一份会话权威。

保留真正属于用户的项目资料、待办、提示词、附件、偏好和 Git / Worktree 信息。实施时按字段与来源拆分用户数据和派生状态，不能整删 `tasks.json`、`.lingmiao/` 或原生 Agent 会话文件。旧用户数据先保留可恢复副本，再停止旧联动写入并迁移必要引用。

### D5. CloudCLI 按来源处理交接能力

**官方提供的交接、恢复、会话映射和终端能力保留。只有核实属于 10 月 24—25 日为外部终端 / 灵妙 APP 联动增加的定制部分，才进入隐藏、下线或清退清单。**

已确认的定制链路包括 `session-handoff.service.ts`、`SessionHandoffBanner`、`useSessionHandoff`、`handed_off_at` / `handedOffAt` 和以下五个接口：

```text
GET  /api/providers/sessions/handoff-candidates
GET  /api/providers/sessions/:id/handoff-eligibility
POST /api/providers/sessions/:id/handoff
POST /api/providers/sessions/:id/force-handoff
POST /api/providers/sessions/:id/handback
```

截至上述官方 main 未发现这一具体实现被上游吸收。详细新增提交、共享文件中的增量和官方保留证据见 [CloudCLI 本地决策](https://github.com/ripotala2024/cloud-cli/blob/main/docs/decisions/0001-retire-lingmiao-handoff-customization.md)。未来上游升级后需要重新核对来源；不能凭当前结论删除未来官方实现。

以下内容明确保护：官方 Chat / Shell、PTY 生命周期、会话恢复与 fork、运行状态检测、原生 ID 映射、watcher / synchronizer、WebSocket 正常事件以及官方 `docs/architecture/03-conversation-handoff.md`。该文档中的 app session ID 是 CloudCLI 自己的 ID，不是灵妙 APP task ID。

同名机制也必须分辨来源：Shell 的 `cloudcli-shell` 标记是本地接管配套增量；Claude Runtime 的 `claudecodeui` 标记来自官方。只评估前者，保留后者。混合文件仅移除已核实的定制部分；11 月自动命名、OSS 发布/更新和其他独立功能不因同属本地改动而清退。

### D6. 不扩大本轮重构范围

撤回将“统一 Chat 与 Shell 通用运行准入/互斥服务”列为这次清退前置条件的建议。官方运行架构继续保留；独立发现的问题单独论证。

本决策不删除 Harness 的 `/aib:handoff`、`--recover`、checkpoint 和恢复能力，不删除 Agent-OS 的业务交接记录，也不调整正式任务权威。只退出 APP 关联的具体定制协议，不根据 `handoff`、`sync`、`session` 等名字批量清理。

## 四、迁移顺序与验收依据

以下是实施顺序与验收要求，尚不是完成记录：

| 阶段 | 要交付的结果 | 完成判据 |
|---|---|---|
| 1. 建立清单 | 区分 APP 保留的两个宿主 CLI 安装/更新与退出的初始化/配置写入/镜像状态；CloudCLI 定制与官方来源清单 | 每项标明保留、退出或待验证；没有因整文件回退覆盖后续更新 |
| 2. 验证启动与薄层入口 | APP 宿主 CLI 安装/更新；模型可用与 Harness 加载；Doctor 的 AI 判断、执行和验证路径；CloudCLI 页面及参数边界 | 分别确认宿主可执行、模型可用和技能可调用；保存参数不改宿主配置；页面/模式选择不依赖第二套会话权威 |
| 3. APP 退出旧联动 | 保留最小宿主安装/更新，停止定制协议、双向镜像和其余环境初始化；保护用户资料 | APP 不再触发已交给 Harness 的维护动作；Doctor 能按实际环境处理并验证，失败如实呈现；旧用户资料可恢复 |
| 4. CloudCLI 退出定开增量 | 依据兼容窗口选择先隐藏、下线或删除；更新依赖旧端点的发布探针 | APP 已退出对应调用；被声明下线的轮询和后台动作确实停止；官方能力回归通过 |
| 5. 分仓验收 | 更新实现、CI、真实宿主与版本兼容证据 | 分别记录文档批准、代码合并和实机结果，未验收项保持待办 |

旧 APP 在资格查询/交回失败后仍可能走本地 `resume_task`；因此退役接口返回 410/409 不构成执行锁。不能仅删除服务端端点就声称完成兼容迁移。需先让 APP 新版本退出该调用链，并明确旧版本的过渡策略；不借此改写官方运行架构。[APP 审计基线](https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/src/App.tsx)

停止使用 `handed_off_at` 后，旧数据库中的物理列和值可以暂存；不为移除该标记清空会话或伪造一次 handback。新库和代码是否移除字段在本仓迁移中处理。官方广播仍保留，只清退定制字段。发布探针对旧定制端点的依赖应换成保留的官方受保护只读接口，继续验证鉴权。

实施中的重点回归是：APP 能安装/更新 Claude Code 与 Codex，参数保存不写宿主文件，其余环境初始化不再由 APP 执行；Doctor 能结合实际情况完成操作、验证或如实报告阻塞；真正用户资料与旧客户端迁移路径有保障，CloudCLI 官方 Chat / Shell / 恢复 / ID 映射 / 运行状态不受影响。本次纯文档记录没有执行上述运行时验收。

## 五、状态、相关记录与后续未定事项

- 本文状态为“已采纳、待实施”；已有 Doctor 能力按其原有 ADR 和实现证据记录，不能据此把本轮跨仓改造写成完成。
- 旧 APP claude-mem 清退 [PR #20](https://github.com/ripotala2024/lingmiao/pull/20) 已关闭且未合并，旧分支已删除。它不再是本轮实施分支；后续从最新 main 建立符合本决策的新变更。
- APP 本仓边界与旧计划取代关系见 [APP ADR-0001](https://github.com/ripotala2024/lingmiao/blob/a18bb2da4447fc890bace9c11aae9a4892ab6037/docs/decisions/0001-thin-client-and-cloudcli.md)。
- CloudCLI 的来源证据、官方保护清单和退役粒度见 [CloudCLI ADR-0001](https://github.com/ripotala2024/cloud-cli/blob/main/docs/decisions/0001-retire-lingmiao-handoff-customization.md)。
- Harness 实现进度统一在 [实施状态](../implementation-status.md) 跟踪；既有 [运行目录协议](../../plugins/lingmiao-ai-bridge/protocols/runtime-storage.md) 和 [决策路由](../../plugins/lingmiao-ai-bridge/protocols/decision-tree.md) 继续有效。
- 两个宿主 CLI 的平台安装/更新路径与必要前置、Harness 首次加载入口、Doctor 自适应处理的验证方式、参数读取/生效契约、嵌入模式、旧 APP 兼容窗口，以及定制链路分阶段隐藏还是直接清退，尚待具体实施设计。不得在未验证时写成已有接口或既定部署结果。

本决策保留 APP 的 Claude Code / Codex 安装与更新，取代旧计划中要求 APP 承担其余环境/插件/项目依赖初始化、覆盖宿主配置、双向会话镜像和专属交接的目标。同日早先“全部安装退出 APP”的表述以本次职责澄清为准。历史设计、发布记录与来源证据继续保留；其他产品能力不因本次边界调整自动取消。
