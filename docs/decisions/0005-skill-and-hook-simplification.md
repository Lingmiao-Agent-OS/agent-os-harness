# 0005：Skills、Hooks 和第三方框架瘦身

| 属性 | 内容 |
|---|---|
| 状态 | **目标架构已确定；核心底座、原生 Skills、CNB consolidated Skills、规则同步和运行目录治理已进入 main。宿主日志恢复已实现，部分 Provider 生命周期适配仍未实现；真实宿主和服务验收未完成，不能标为全部完成** |
| 最近复核 | 2026-11-22；实现、实现缺口和实机验收分别记录于本文末尾及[实施状态](../implementation-status.md) |
| 关联 | [0000](0000-harness-optimization-roadmap.md)、[0003](0003-adaptive-aib-rules-routing.md)、[0004](0004-flow-authority-and-reliability.md)、[0006](0006-aib-native-prototype-driven-workflow.md)、[0007](0007-event-driven-decision-layer.md)、[0008](0008-playwright-cli-browser-standard.md)、[0009](0009-runtime-storage-and-git-hygiene.md)、[0010](0010-thin-app-and-cloudcli-boundaries.md) |
| 目标 | 建立最少核心技能、AIB 原生研发流程、稳定平台底座和统一维护入口 |

## 一、最终决策

### D1：AIB 原生流程成为唯一研发流程权威

AIB 研发流程统一使用以下两条主线：

- 产品发现：`dev-discover → dev-prototype → dev-blueprint → dev-mvp`
- 功能交付：`dev-refine → dev-spec → dev-tasks → dev-build → dev-verify → dev-review → dev-ship`

BMAD、Superpowers、OpenSpec、gstack 不再作为流程接力链或默认入口。它们的可用能力已经归并到 AIB 原生技能和专业 Provider。

### D2：10 个主链 `dev-*` 与 3 个跨生命周期专项入口

| Skill | 职责 |
|---|---|
| `dev-discover` | 接收模糊想法、会议纪要、调研材料和既有项目 |
| `dev-prototype` | 生成或接入高保真原型，维护视觉与交互契约 |
| `dev-blueprint` | 形成产品简报、PRD、功能地图和总体架构 |
| `dev-mvp` | 完成后端架构选型、基础框架、接口契约、数据模型和首条联调闭环 |
| `dev-refine` | 深化 Feature 的业务边界、状态、权限和异常 |
| `dev-spec` | 生成唯一权威 Feature Spec 和验收标准 |
| `dev-tasks` | 生成唯一权威轻量 Task DAG |
| `dev-build` | 按风险选择直接开发、轻计划、严格计划、并行或 SDD |
| `dev-verify` | 执行测试、构建、浏览器 QA、视觉检查和证据归档 |
| `dev-ship` | 完成交付检查、发布、Smoke Test 和文档同步 |

10 个技能构成 Feature 和项目主链。另设三个跨生命周期专项入口：`dev-debug` 处理缺陷和回归，`dev-doc` 处理项目上下文、文档维护和文档发布，`dev-review` 处理仓库级 Review 和 Review Record。它们不拥有第二套任务状态，也不改变 Feature 主链。

### D3：保留 3 个独立通用产物技能

它们不属于 `dev-*` 生命周期，但可以被研发流程按需调用：

| Skill | 职责 |
|---|---|
| `artifact-draw` | 图片生成、编辑和创意素材 |
| `artifact-ppt` | 原生 PPTX、HTML Deck、PDF 和既有 PPTX 改造 |
| `artifact-diag` | 架构图、流程图、时序图、状态机和 ER 图 |

现有 `draw`、`aib-ppt`、`aib-diagram-design` 在迁移时归入这一层。`tas-output` 的完整输出纪律融合到原生输出协议和验证器，不保留独立入口。

### D4：保留平台入口和基础 Provider

| 类别 | 内容 |
|---|---|
| 路由入口 | `aib:go` |
| 诊断维护入口 | `/aib:doctor` |
| 代码平台 | CNB |
| 长期记忆 | Octop Memory |
| 浏览器运行时 | Playwright CLI / Playwright Test |
| 代码智能 | Codebase Memory |
| 状态与证据 | AIB 内部 checkpoint、contract validator、evidence index |
| 上下文 Provider | 首选 Context Mode，可选 RTK 或 Caveman，同一输出链只启用一个 |
| Review Provider | dev-review 编排 OCR、人工或宿主 Review，Doctor 按需管理 OCR，优先 delegation mode |

CNB 和 Octop Memory 属于核心底座。`aib:doctor` 负责它们以及可选组件的诊断、修复、升级和安装管理。

### D5：上游流程技能退出默认运行态

以下 54 个流程技能全部退出 AIB 默认分发和默认运行态：

| 来源 | 数量 | 处理 |
|---|---:|---|
| BMAD | 25 | 融合到 `dev-discover`、`dev-blueprint`、`dev-refine`、`dev-spec` |
| Superpowers | 15 | 融合到 `dev-refine`、`dev-tasks`、`dev-build`、`dev-verify` |
| gstack | 12 | 融合到 `dev-discover`、`dev-verify`、`dev-ship` 和 Playwright Provider |
| OpenSpec | 2 | 转为复杂变更的可选规格适配能力 |
| **合计** | **54** | **退出默认运行态** |

TAS、UUPM、Jeecg、Lark 等 45 个设计、领域和协同技能也退出灵妙 Agent Harness 默认分发，改由 `/aib:doctor` 使用官方方式按需安装和卸载。它们不再参与 AIB 核心路由。

因此，本轮默认运行态的外部技能退出目标为 **99 个**。

实施状态：所有旧 Skill 树和旧命令已从 main 删除。完整快照保存在 `archive/main-before-archive-removal-2026-11-21` 分支，活动 `skills/` 和 `commands/` 根目录只保留 AIB 原生入口。

### D6：上游只保留研究、同步和可选安装来源

上游项目保留以下用途：

- 研究新的方法和工具能力
- 记录版本、许可证和兼容性
- 为 Doctor 提供官方安装、升级和卸载来源
- 为 AIB 原生技能提供实现参考

上游同步器不再把新技能自动纳入默认分发。上游新增能力必须经过明确归类后，才可以进入 AIB 原生实现或 Doctor 的可选组件目录。

## 二、`/aib:doctor` 统一诊断和维护

`/aib:doctor` 纳入技能缩减范围，不另起插件，不注册常驻 Hook。

用户只输入：

~~~text
/aib:doctor
~~~

Doctor 默认执行诊断，并按 ADR-0009 自动维护当前项目 `.gitignore` 中明确的本机数据规则，报告实际修改；显式 `--read-only`、组件检查及迁移预览不执行这项维护。诊断后使用 `AskUserQuestion` 提供：

- 查看详情
- 升级插件
- 重置配置
- 恢复备份

重置配置继续区分：

- 仅重置 AIB 的 `settings.json` 配置项
- 仅重置 AIB Hooks

组件安装、卸载和升级归入 Doctor 的组件管理分支。除 ADR-0009 明确授权的默认忽略维护，以及本 ADR 已定义的自动规则同步和升级迁移外，写操作必须展示作用域、脱敏差异和保留项，再按动作确认。已跟踪文件不会因新增忽略规则自动退出 Git，Doctor 不自动修改索引或提交。

Doctor Skill 由当前宿主中的 Agent 结合实际环境完成发现、选择安装或修复方案、调用现有工具执行、验证结果，并根据报错调整方案，反馈实际成功、失败或阻断情况。已有 Node CLI、确定性脚本、版本校验和结构化结果继续复用，不为此新建独立 Agent 后台。默认只修改能够证明归 AIB 托管的内容，保留用户配置、权限、凭证和第三方 Hook。

Doctor 优先复用已有诊断和修复逻辑。本项不重构 Hook，不新增常驻 Hook，不建立第二套组件状态系统。

## 三、Hook 边界

### H1：每个宿主一份默认注册清单

Claude Code、Codex、Cursor 分别使用各自的宿主注册格式，共享内部 Node 逻辑。AIB 不复制同一份默认 Hook 到用户配置，也不移除用户或第三方自有 Hook。

### H2：运行时只做必须响应事件的工作

- 组件安装、升级、依赖修复和普通配置迁移交给 Doctor；宿主插件包的受控自动更新采用 H8.5 的单独边界
- `SessionStart` 自动同步能够确认归 AIB 托管的 P0 规则与提示词，失败或归属不明确时阻断当前会话
- Claude `SessionStart` 从宿主本地 marketplace catalog 确认 AIB 有更高版本时，可以调用宿主原生插件管理器；不覆盖正在运行的版本化缓存，成功、失败或超时都阻断当前会话，直到加载目标版本或完成维护
- Agent-OS 受管配置仍负责 AIB 插件包的首次安装和未加载新版实现时的 bootstrap；Codex、Cursor 不猜测尚未验证的自动更新命令
- `PreToolUse` 只保留确需实时判定的权限和策略检查
- `UserPromptSubmit` 不默认访问远端记忆
- `PostToolUse` 不做广泛监听
- `Stop` 和 `SessionEnd` 只保存必要的机械检查点和待发送记录
- Hook 不覆盖项目 `CLAUDE.md` / `AGENTS.md`、`CURRENT_STATE.md`、Feature Spec 或正式任务状态；用户级规则仅按 H8 的已识别 AIB 托管区块边界同步

### H3：Doctor 是插件与组件的唯一用户维护入口

所有插件诊断、修复、升级、恢复、组件安装和组件卸载都从 Doctor 进入。旧的分散诊断、修复和维护入口在 Doctor 覆盖后退役。

灵妙 App 保留 Claude Code/Codex 的安装与更新，为运行 Agent 提供最小基础；后续仍受支持的环境初始化与依赖维护由 Doctor 利用当前宿主 Agent 和工具完成，参数读取及 CloudCLI 会话职责按 [ADR-0010](0010-thin-app-and-cloudcli-boundaries.md) 执行。上述衔接和初始化闭环仍待实施验证；App 不覆盖宿主配置或登录态，现有 `/aib:handoff` 和 `--recover` 继续保留。

### H4：一次整体切换

新版 Hook 和 Doctor 以统一注册契约发布。旧流程 Hook、旧维护入口和旧工作流入口不与新入口长期并存。

## 四、统一 Hook 注册和 Node 分派

### H5：核心 Hook 注册固定为 6 个

AIB 核心插件只在插件自己的 `hooks/hooks.json` 中声明默认 Hook，不向用户 `settings.json` 写入默认 AIB Hook。

Claude Code 的目标配置固定为 6 个事件注册，每个事件只有 1 个注册对象，每个注册对象只调用同一个 Node 分派入口。迁移前版本的旧配置有 9 个事件键、35 个注册对象和 36 个嵌套命令，三者统计口径不同。新版本统一按事件注册对象和 Node 命令入口统计：各为 6 个。

| 序号 | 宿主事件 | matcher | 注册命令 | 运行职责 |
|---:|---|---|---|---|
| 1 | `SessionStart` | `startup|clear|compact` | `node ${CLAUDE_PLUGIN_ROOT}/hooks/dispatch.mjs` | 规则同步、本地恢复提示和 H8.5 的宿主更新检查 |
| 2 | `UserPromptSubmit` | 无 | 同上 | 本地路由和明确请求的任务接续 |
| 3 | `PreToolUse` | `Bash|Write|Edit|MultiEdit|NotebookEdit|Skill` | 同上 | P0 权限、托管文件和必要策略检查 |
| 4 | `PreCompact` | 无 | 同上 | 保存最小压缩恢复信息 |
| 5 | `Stop` | 无 | 同上 | 保存机械检查点和待发送记录 |
| 6 | `SessionEnd` | 无 | 同上 | 尽力完成会话结束记录 |

最终数量如下：

| 位置 | AIB 默认写入数量 |
|---|---:|
| 插件 `hooks/hooks.json` 的事件注册 | **6 个** |
| 插件 `hooks/hooks.json` 的 Node 命令入口 | **6 个，实际均指向 `dispatch.mjs`** |
| 用户 `settings.json` 的 AIB Hook 注册 | **0 个** |
| AIB 默认常驻 Hook 服务 | **0 个** |
| AIB 默认 MCP 注册总数 | **3 个（Context Mode、Codebase Memory、image-mcp）** |

`dispatch.mjs` 读取宿主标准输入，识别宿主、事件和 matcher，调用同一进程内的独立模块。模块包括 payload 规范化、路由、P0 策略、托管文件保护、checkpoint 和证据记录。分派器不再依次启动旧 Hook 脚本，不在事件期间安装可选组件或广泛修复用户配置；自动写入限于已定义的 AIB 规则同步、机械运行记录，以及 H8.5 经本地 catalog 确认后调用 Claude 原生更新命令的例外。更新联网行为属于宿主插件管理器，不由 AIB 下载或覆盖运行缓存。

MCP 总数包含默认代码智能 Provider Codebase Memory；“Context Mode 和 image-mcp 两个常驻 Provider”只是在讨论上下文与图像两类能力，不能用作 manifest 总数。

### H6：事件和模块分离

事件注册数量不随内部功能数量增加。新增 AIB 模块时，先挂入 `dispatch.mjs` 的事件分派表，只有宿主事件语义或同步权限确实不同，才增加注册入口。

以下能力不进入 AIB 默认 6 个注册：

- Context Mode 的高频输出处理，虽然 Context Mode 作为常驻 MCP Provider 注册
- image-mcp 的图像操作，虽然 image-mcp 作为常驻 MCP Provider 注册
- Claude HUD 的状态栏渲染。发行包内置 HUD，只有交互式 Claude Code 经原生 `statusLine` 调用。Doctor 先预览并确认首次绑定或旧版迁移，不恢复开机装配 Hook，不覆盖第三方状态栏。
- RTK 自动改写
- Caveman 的输入压缩或代理链
- CMM 或其他外部索引
- Graphify 或 Codebase Memory 的额外 Hook
- Lark、TAS、UUPM、Jeecg 等可选组件 Hook
- 通知卡片和休息提醒
- 外部 CLI 安装和升级

Context Mode 和 image-mcp 的 MCP 注册由插件 manifest 提供。Doctor 负责诊断、凭证、升级、修复和可用性状态。RTK、Caveman、Graphify、Context7、DeepWiki 及其他可选组件由 Doctor 按需安装和管理。外部组件如果必须维护自己的宿主注册，Doctor 记录其归属、位置和版本，不把它伪装成 AIB 核心 Hook。

### H7：宿主适配器共享逻辑，注册数量分别验收

Claude Code 使用插件 `hooks/hooks.json`。Codex 和 Cursor 使用各自支持的注册文件和事件集合，共享 `dispatch.mjs` 内部逻辑，不假设三种宿主的事件、输出、超时和信任语义相同。

当前仓库的 Claude Code、Codex、Cursor 配置分别声明 6 个原生事件，均共享 dispatcher。Cursor 使用自身的小写事件名和响应字段。声明数量和 Node fixture 不等于真实宿主已采纳这些事件；宿主发现、信任、超时、输出和拒绝行为仍按版本分别验收，未支持的事件不得通过伪造配置补齐。

### H8：用户级不可覆盖，项目级可调整

AIB 基础规则拆成两层：

| 层级 | 内容 | 是否允许项目覆盖 |
|---|---|---|
| 用户级 P0 基线 | 安全、事实真实性、凭证保护、用户改动保护、确认边界、Hook 和路由不变量 | **不允许** |
| 项目级 P1/P2 | 项目技术栈、测试命令、编码偏好、流程默认值和工具建议 | **允许** |

宿主规则文件仍然是规则的常态承载位置：

| 宿主 | 用户级文件 | 项目级文件 |
|---|---|---|
| Claude Code | `~/.claude/CLAUDE.md` 的 AIB 托管区块 | 项目 `./CLAUDE.md` |
| Codex | `~/.codex/AGENTS.md` 的 AIB 托管区块 | 项目 `./AGENTS.md` |
| 其他宿主 | 宿主支持的用户级规则文件 | 宿主支持的项目规则文件 |

### H8.1 用户级 P0 基线

- Doctor 或安装器在用户明确确认后首次写入用户级托管区块
- 规则区块带版本、hash、marker、来源和上一个版本指纹
- `SessionStart` 检查版本和 hash。对唯一的 AIB 托管区块或空规则载体自动同步新 P0 基线，并通过锁、备份和原子替换写回
- 自动同步失败、规则归属不明确或发现非 AIB 内容时，当前会话的 `UserPromptSubmit` 和 `PreToolUse` 返回阻断结果，交由 Doctor 或宿主维护流程处理
- `UserPromptSubmit` 再次检查用户级基线，确保清屏、压缩和恢复后仍然有效
- `PreToolUse` 拒绝 Agent 对用户级 AIB 托管区块的直接写入；Doctor 的受控操作通过独立 CLI 事务完成，不接受 Hook payload 自称授权
- AIB 不修改用户文件中的其他内容，也不覆盖项目或第三方区块
- **AIB 版本升级是强制迁移例外。** 安装器或 Doctor 检测到新版本后，必须比较旧版本指纹和当前托管区块
- 升级发现旧版本托管区块被修改、缺失或版本不匹配时，直接使用新版本规则替换 AIB 自己持有的区块，不等待普通修复确认
- 强制迁移前生成带时间、旧版本和旧 hash 的私有备份，迁移后重新计算新 hash 并记录结果
- 强制迁移只作用于已识别的 AIB marker、旧版 AIB anchor 或已登记的历史托管区块。无法确认归属时停止并交给 Doctor 诊断，不覆盖普通用户内容
- 项目级 `CLAUDE.md` / `AGENTS.md` 不参与版本升级覆盖
- 如果升级期间用户级文件无法写入，通过宿主支持的结构化上下文注入新版本最小 P0 基线，并把文件修复标记为待 Doctor 处理

### H8.2 项目级 P1/P2 规则

- `/aib:doctor --init-project-rules` 预览当前项目 P1/P2 初始化，确认后创建 AIB 托管区块；旧 `aib:init` 不再是活动入口
- 项目负责人可以修改项目级 P1/P2 内容
- 项目文件不改变用户级 P0 的运行约束
- 项目级规则不触发全局文件同步
- 项目级 marker、版本和 hash 只用于项目诊断

### H8.3 真实不可变边界

普通 `CLAUDE.md`、`AGENTS.md` 文件由当前操作系统用户拥有，插件无法在所有个人机器上保证物理不可修改。

本设计保证用户级 P0 在 Agent 运行时持续有效，并在 AIB 升级时强制恢复 AIB 托管区块。如果要求用户本人也不能修改文件本身，需要使用操作系统所有权和 ACL、企业受管配置或宿主提供的组织级策略。

### H8.4 组件职责

- Doctor 和安装器：首次创建、版本升级、备份、歧义内容修复和恢复用户级 P0 区块
- `SessionStart`：自动同步唯一的 AIB 托管区块或空规则载体，并在异常时阻断当前会话
- `UserPromptSubmit`：复核用户级 P0，规则同步未完成时阻断当前 prompt
- `PreToolUse`：规则同步未完成时阻断工具调用，同时继续保护用户级 AIB 托管区块
- `PreToolUse`：阻止 Agent 直接修改用户级 AIB 区块，执行必要的 P0 保护
- `rules/aib-user-p0.md` 与 `rules/project-p1-p2.template.md`：分别提供用户级 P0 规则源和项目模板，旧 `aib-base-rules` Skill 已退役
- 项目 `CLAUDE.md` / `AGENTS.md`：承载项目级 P1/P2
- 升级迁移器：在 AIB 版本升级时强制替换已识别的旧版本 AIB 托管区块


### H8.5 自动同步与宿主更新边界

规则和提示词的自动同步属于已加载 AIB 插件的运行时职责。Claude `SessionStart` 读取宿主的已安装插件记录和本地 marketplace catalog；catalog 中的 AIB 版本高于当前实际加载版本时，调用 `claude plugin update <pluginId>`。这里的证据是本地 catalog，不表示已经有可直接加载的新版本缓存，也不是一次远端最新版本查询。命令使用固定参数、无 shell、有限超时和静默输出。宿主负责写入新的版本化缓存，AIB 不覆盖自身正在执行的目录。

更新尝试和目标版本写入共享项目根下 `.aib-runtime/` 的宿主更新 marker，作为 AIB 专用状态绑定宿主和目标版本。更新成功后仍阻断旧会话；宿主命令缺失、失败或超时同样阻断。后续 prompt 和工具检查持续保留该状态，只有加载符合目标的新版本后才清除本宿主的阻断记录，不因重开一个仍加载旧版本的会话或切换其他宿主而误清除。必须由宿主 reload 或新会话切换到新版本。

Marketplace manifest 不能开启宿主后台更新。Agent-OS 安装器或企业 managed settings 仍负责首次 bootstrap，例如 Claude 的 `extraKnownMarketplaces.lingmiaoai.autoUpdate=true`。Codex 和 Cursor 的自动更新命令尚未验证，记录为 `NOT_RUN`，不使用 Claude 命令替代。三宿主的 P0 同步失败都必须阻断；Claude 更新阻断只作用于其自身已确认的更新记录。真实宿主升级与重载仍需分别验收。

旧 `aib-base-rules-sync` 的职责已由 dispatcher 与 `scripts/lib/managed-rules.mjs` 承接，不再保留同名活动 Skill 或独立 Hook 脚本；宿主更新适配独立位于 `scripts/lib/host-update.mjs`。


### H9：规则版本、插件版本和升级迁移记录分离

规则内容版本和插件发布版本分别记录。Doctor、安装器和 SessionStart 使用同一份基线清单，至少包含：

- rulesetVersion
- pluginVersion
- blockHash
- host
- path
- migrationId
- previousVersion
- previousHash
- backupPath
- status

基线清单存放在宿主的 AIB 数据目录，不进入项目仓库。规则内容变化必须产生新的 rulesetVersion，即使插件版本没有变化。

### H10：用户级升级迁移的时序和失败状态

正常升级由安装器或 Doctor 在新版本生效前完成基线迁移。宿主自动更新导致旧会话已经启动时，SessionStart 执行同一迁移检查。

迁移步骤固定为：

1. 读取新规则版本和旧基线清单
2. 识别 AIB marker、历史 anchor 或已登记的旧版本指纹
3. 对 AIB 自己的区块生成私有备份
4. 使用锁和临时文件原子替换
5. 重读文件并校验新 hash
6. 写入迁移结果和备份位置

文件无法写入时，当前会话注入新版本最小 P0 基线，状态标为 upgrade_pending。下一次 Doctor 运行前不能把升级报告为完成。

### H11：旧 Hook 到统一分派器的清理映射

| 旧入口类别 | 新处理 |
|---|---|
| aib-base-rules-sync | dispatch 的 baseline 保护和升级迁移模块 |
| aib-router | UserPromptSubmit 的本地路由模块 |
| aib-flow-guard | PreToolUse 的 P0 和显式流程保护模块 |
| state-inject | checkpoint 模块 |
| Octop capture / recall | 明确启用的记忆模块 |
| Context Mode / image-mcp 的 Provider 能力 | 保留为常驻 MCP 注册，不进入核心 6 个注册 |
| RTK / Caveman / CMM 高频 Hook | 移出核心 6 个注册，由 Doctor 按需安装或诊断 |
| opsx、zentao、CLI ensure | 移出 SessionStart，由 Doctor 管理 |
| statusline、通知、提醒、自动演进 | 移出核心 Hook，使用宿主或显式命令 |

迁移后的活动配置通过 `hooks/dispatch.mjs` 统一分派六个 Claude Code 事件，Codex 和 Cursor 适配器共享该分派逻辑。旧 hooks.json 多入口配置、旧脚本链和重复 matcher 已从 main 移出；`hooks/dispatch.mjs` 与六事件注册现在是活动实现，Doctor 和 validator 负责检查其完整性。

### H12：Base Rules 源文件和规则优先级

迁移前的 `aib-base-rules/SKILL.md` 混合了 P0、P1、P2、旧上游流程路由和旧 Skill 名称。当前已经拆分为：

- `rules/aib-user-p0.md` 只承载用户级 P0 基线
- `rules/project-p1-p2.template.md` 承载项目可调整默认值
- 按需技能承载 P2 工具建议和研发流程细节
- 路由注册表承载 dev-* 和 artifact-* 入口

规则优先级固定为：

1. 宿主和运行时安全边界
2. AIB 用户级 P0 运行约束
3. 用户当前请求中的产品和任务决定
4. 项目级 P1/P2 规则
5. 按需技能和工具建议

用户请求可以覆盖 P1/P2，也可以决定产品取舍。用户请求、项目文件和普通 Skill 不能关闭 P0 运行时保护。

旧 `aib-base-rules`、`agent-personas.json` 和旧路由来源已经退出活动目录；当前路由由 `config/aib-routes.json` 维护。README 与 manifest 必须继续保持原生入口，不能把已清理的旧框架描述重新作为当前权威。

### H13：核心 Hook 和第三方 Hook 的归属

AIB 核心默认配置固定为：

- Claude Code 插件 hooks.json：6 个事件注册
- 用户 settings.json：0 个 AIB 默认 Hook
- Codex 和 Cursor：使用宿主适配器，不向用户配置复制 Claude Hook

可选组件可以维护自己的 Hook。Doctor 记录组件名称、来源、Hook 文件位置、事件、matcher、版本、启用状态和卸载方式。第三方 Hook 数量不计入 AIB 核心 6 个，也不能被 AIB 清理逻辑误删。

仓库中的 `hooks-codex.json` 声明 SessionStart、SessionEnd、UserPromptSubmit、PreToolUse、PreCompact、Stop 共 6 个事件；`hooks-cursor.json` 声明对应的 6 个 Cursor 原生事件。真实宿主版本对这些声明的支持和执行结果见宿主验收记录，当前不据静态数量宣称验收完成。

### H14：代码智能和 Context Budget Provider 的默认边界

- **Codebase Memory 是默认代码智能 Provider。** 代码检索、结构查询和影响分析属于高频开发能力，AIB 保留一个默认 Provider，避免多个索引系统同时争夺上下文和维护入口。
- **Context Mode 是常驻的首选上下文 MCP Provider。** 它通过活动插件内的完整 Node 运行时、MCP、SQLite/FTS5 和可恢复检索处理大段工具输出。它不进入 AIB 六个核心 Hook。Doctor 负责它的诊断、升级、修复和禁用状态，AIB 维护的 Provider 包保留官方 LICENSE、README 和来源记录，不增加 Docker 依赖。
- **RTK 是 Shell 输出的可选替代。** 它只在团队需要确定性命令输出压缩，或 Context Mode 不适合当前宿主时启用。它不注册 AIB 核心 Hook。
- **Caveman 是 Provider 层的可选替代或研究对象。** 它不进入默认插件，不与 Context Mode 或 RTK 自动叠加。其 Skill、Engine、Proxy 和 MCP 等组件按实际许可证分别审查。
- 同一会话或同一工具输出链最多启用一个主上下文压缩 Provider。Doctor 必须检测冲突，并记录组件来源、版本、依赖、许可证、Hook 归属、启用状态和卸载方式。
- **TokenEconomizer 不作为 AIB 核心插件安装。** AIB 只吸收其仓库事实、工具裁剪提案、失败循环提示和成本账本思路。长期跨项目知识仍由 Octop Memory 管理，短期仓库事实由 AIB 项目状态保存。
- **image-mcp 是 `artifact-draw` 的常驻图像 MCP Provider。** 插件 manifest 注册其 HTTP endpoint 和环境变量 Header。Doctor 负责 endpoint、凭证、升级和修复，Skill 只负责图像操作和证据。
- **Playwright 保持默认浏览器 Provider。** 浏览器交互、视觉回归和真实联调由 Playwright CLI / Playwright Test 承担。

### H15：能力计数口径和默认保留范围

本 ADR 的技能数量按公开入口、平台 Provider 和可选组件分别统计：

- **10 个 `dev-*`** 是 Feature 和项目主链入口，另有 `dev-debug`、`dev-doc` 和 `dev-review` 三个跨生命周期专项入口。
- **3 个 `artifact-*`** 是通用产物入口。
- `aib:go`、`/aib:doctor` 和 `/aib:handoff` 是路由、维护与交接入口，不计入 10 个主链加 3 个专项 `dev-*` 技能。
- CNB、Octop Memory、Playwright、Codebase Memory 是平台 Provider 或运行时能力，其内部适配命令只保留 Provider 职责，不重新建立流程权威。
- Context Mode 和 image-mcp 属于 AIB 默认常驻 MCP Provider 注册。Graphify、Context7、DeepWiki、TAS、UUPM、Jeecg、Lark 和禅道相关组件属于 Doctor 按需管理范围。RTK 和 Caveman 作为 Context Mode 的互斥替代 Provider 由 Doctor 显式管理。

本 ADR 中的 **99 个外部技能** 只表示：

- BMAD 25、Superpowers 15、gstack 12、OpenSpec 2，共 54 个流程技能
- TAS 12、UUPM 7、Jeecg 17、Lark 9，共 45 个设计、领域和协同技能

`zentao-cli`、`zentao-fix` 另外 2 个属于旧禅道集成，按 Plane 替代禅道的方向单独退役，不并入上述 99 个统计。Context Mode 当前的 6 个 `ctx-*` 入口也不并入 99 个统计，作为常驻 Provider 的内部 CLI 能力，不作为 AIB 默认 Skill 或命令入口。

### H16：旧入口映射和单轨切换

| 当前入口 | 目标归属 | 默认分发处理 |
|---|---|---|
| `prototype` | `dev-prototype` | 迁移后只保留新入口 |
| `aib-biz-research`、`aib-deep-search` | `dev-discover` | 融合后移除旧入口 |
| `draw`、`aib-ppt`、`aib-diagram-design` | `artifact-draw`、`artifact-ppt`、`artifact-diag` | 保留能力，统一命名 |
| `aib-guard-*`、`aib-base-rules` | `dispatch.mjs`、用户级 P0、项目级 P1/P2 | 转为内部模块和规则源，不作为重复流程入口 |
| `workflow`、`opsx-*` | `dev-*` 和按需规格适配 | 旧流程入口退役 |
| `zentao-*` | Doctor 可选组件记录 | 不进入默认分发 |
| `ctx-*` | Context Mode 内部 CLI 能力 | 不作为 AIB Skill 或命令暴露，Provider 由 manifest 常驻注册 |
| `dev-debug` | Bug Record、根因诊断和回归证据 | 新增 AIB 原生专项入口 |
| `dev-doc` | 项目上下文、文档维护和文档发布 | 新增 AIB 原生专项入口 |

迁移完成后，默认 Skill 清单、命令清单和路由注册表不得再暴露 BMAD、Superpowers、gstack、OpenSpec、旧 `workflow`、旧 `prototype` 或旧 `aib-*` 流程别名。新旧入口不保留默认兼容别名。可选组件只有在 Doctor 明确安装并启用后，才出现在当前宿主的组件清单中。

### H17：上游同步、许可证和漂移控制

上游同步器只保存研究和安装元数据，至少记录来源仓库、固定版本或提交、许可证、兼容宿主、能力摘要、最后审查时间和维护责任人。同步器不得自动把上游新 Skill 注入 AIB 默认运行态。

Doctor 安装可选组件时使用官方安装方式，展示来源、版本、许可证、依赖、Hook 归属和卸载方式，并保存可回滚的版本记录。需要二次开发的内容先通过许可证兼容检查，再进入 AIB 原生实现；保留上游 NOTICE、许可证文本和来源记录。

默认组件升级采用显式升级和可回滚策略。AIB 用户级 P0 的强制迁移只适用于已识别的 AIB 托管区块，不改变可选组件的升级规则。

### H18：迁移完成的确定性验收

迁移完成必须同时满足以下检查：

1. 默认 Skill 和命令清单只有 10 个主链 `dev-*`、`dev-review`、`dev-debug`、`dev-doc`、3 个 `artifact-*`、`aib:go` 和 `/aib:doctor` 等已登记的 Provider 操作。
2. Claude Code 插件 `hooks/hooks.json` 有 6 个事件注册和 6 个 Node 命令入口，用户 `settings.json` 没有 AIB 默认 Hook。
3. Claude Code 和 Codex 的用户级 AIB P0 规则能够识别版本和 hash，升级能强制替换已识别旧区块并生成备份；项目级规则和第三方区块保持原样。
4. Doctor 默认诊断按 ADR-0009 自动维护本机数据的 Git 忽略规则，准确报告修改；`--read-only`、组件检查和迁移预览不维护忽略规则。其余写操作遵守本 ADR 已定义的动作范围、预览和确认规则，不静默修改 Git 索引。
5. 常驻 Context Mode 和 image-mcp 的注册、启动、凭证诊断和升级能够展示来源、版本、许可证、Provider 归属和结果；RTK、Caveman、Graphify 等可选组件的安装、升级、卸载和恢复能够展示来源、版本、许可证、Hook 归属和结果；AIB 清理逻辑不能删除第三方 Hook。
6. Playwright 真实浏览器验收、CI 检查和发布 Smoke Test 的结果都进入 AIB evidence index。

这些是迁移门槛，不要求维护新旧两套流程，也不要求额外的 A/B 统计实验。


### H19：Bug 专项入口契约

`dev-debug` 的输入可以来自 Plane / Agent-OS Issue、CI 失败、浏览器验收失败、用户反馈、线上异常或性能回归。它至少记录 `bugRef`、症状、环境和版本、影响范围、复现证据、最小复现、假设、根因、修复提交、回归证据和剩余风险。

`dev-debug` 根据风险选择快速、标准或严格模式。简单编译和测试错误可以直接修复，但必须记录跳过诊断阶段的理由。间歇性、线上、安全和数据问题必须保留观测证据，必要时先做最小缓解。

Bug 的正式状态仍由 Plane / Agent-OS 管理。AIB 只保存 Bug Record、执行 checkpoint 和验收证据，不创建第二套缺陷状态机。

### H20：上下文节约和 Provider 迁移边界

Context Mode、image-mcp、RTK、Caveman 和 TokenEconomizer 不进入 AIB 核心 6 个 Hook。Context Mode 和 image-mcp 由插件 manifest 常驻注册，Doctor 记录其归属、可用性、凭证和升级状态。RTK 和 Caveman 仍是互斥替代 Provider，Doctor 必须防止同一输出链发生双重压缩。

Context Mode 的官方运行不要求 Docker。AIB 保留其完整 MCP 运行包和许可证来源于活动的 `mcp/context-mode/`，但不把其内部维护 hooks/scripts 加入 AIB 六事件注册。Doctor 管理可用性、升级、修复和恢复状态，失败输出应保留可恢复原文或原文句柄。

TokenEconomizer 的工具裁剪只能先形成只读提案。不得静默修改用户级 P0、用户 settings、凭证、代码读写能力、Playwright、CNB、Octop Memory 或 Doctor。


### H21：原生技能的上游吸收和来源追溯

每个新建、重命名或重写的 AIB 原生 Skill，在实现前必须读取所认可上游的实际 Skill 文件、脚本、配置、文档和版本记录。不能只把目标职责转述给实现代理，再由代理自行编造流程。

每个 Skill 必须保存一份来源清单，至少记录上游仓库、具体路径、版本或 commit、许可证、读取日期、提取的能力、AIB 的适配方式、明确退役的内容和未采用的原因。

实现说明必须区分三类内容：

- `absorbed`：直接吸收的上游方法、检查点、启发式、边界和工具用法
- `adapted`：为 AIB 原生路由、Hook、状态、宿主和用户工作方式而调整的部分
- `retired`：与 AIB 目标冲突、重复、依赖过重或不再需要的部分

被认可上游中的关键流程门槛、异常分支、反例、工具依赖和验收要求不得在融合时丢失。AIB 可以统一入口和状态模型，但不能用简化目标替代上游已经验证过的专业内容。

上游同步器只更新来源和差异资料，不自动覆盖 AIB 原生 Skill。上游版本变化时，维护任务必须重新读取变更内容，更新来源清单和能力对照表，再决定是否调整 AIB Skill。

迁移验收至少检查：来源文件确实被读取、关键能力有对应实现或明确退役理由、许可证和 NOTICE 已保存、原生 Skill 没有重新引入上游流程权威。
### H22：每个原生 Skill 使用独立创作子代理

每个新建、重命名或重写的 AIB 原生 Skill，必须由独立的 Skill 创作子代理完成，避免把多个上游 Skill、旧实现和目标架构同时打包进主代理上下文。

主代理负责：

- 冻结目标 Skill 的职责、输入、输出、契约和宿主边界
- 指定必须读取的上游仓库、具体文件、版本或 commit
- 提供已有 AIB 状态、路由和验收约束
- 审查子代理提交的来源提取记录、实现差异和验证证据
- 负责跨 Skill 的接口整合和最终迁移

Skill 创作子代理负责：

- 在自己的干净上下文中读取来源清单指定的上游 Skill、脚本、配置和文档
- 形成能力提取表，标记 `absorbed`、`adapted` 和 `retired`
- 编写单个目标 Skill，不同时改写其他 Skill 的权威内容
- 运行该 Skill 的格式、引用、路由和契约检查
- 提交 Skill 文件、来源记录、能力对照表和验证结果

每个子代理接收一份轻量 Source Pack，不接收主代理的完整对话历史。Source Pack 只包含目标契约、上游路径和固定版本、需要保留的能力、AIB 约束、输出文件和验收命令。子代理必须自行读取上游内容，主代理不能用摘要代替来源文件。

多个 Skill 可以并行创作，但共享契约、路由注册表、Hook 注册和全局索引必须由整合阶段统一修改。创作子代理不得递归派遣其他子代理，也不得直接修改正式任务状态、用户级规则或第三方组件配置。

高风险或跨宿主 Skill 需要单独的审查子代理。审查结果与创作结果分开保存，主代理在来源完整、契约通过和验证证据齐全后才整合到主干。

该流程是 Skill 实现和维护协议，不新增一个常驻 Hook，也不新增一个面向用户的流程权威。
### H23：长任务交接、会话耗尽恢复和跨会话接力

旧版 `/aib:handoff` 曾写入 `.superpowers/handoff/` 并依赖旧 `CURRENT_STATE.md`。当前入口已改用 `.aib-runtime/handoff/`；ADR-0009 进一步统一当前 worktree 根解析、旧状态迁移和 Git 忽略。`/aib:handoff` 保留为 AIB 核心操作入口，不计入 `dev-*` 或 `artifact-*` 技能数量。

`/aib:handoff` 用于用户主动要求换会话、上下文接近上限、任务跨天执行或需要交给另一个 Agent 的场景。它生成面向接手者的可读交接文档，并让 AIB checkpoint 的下一步指针指向该文档。

交接文档至少记录：

- handoffId、生成时间、项目、worktree、分支和 commit
- Feature、Bug 或 Task 引用及当前执行模式
- 已完成结果和未完成任务
- 已修改文件和相关产出物路径
- 测试、CI、浏览器验收和其他 evidence 引用
- 已知问题、未决决策、阻塞和风险
- 精确的下一步动作及建议进入的 AIB 入口
- 原型、Feature Spec、Bug Record、Task 和契约版本

交接文档引用已有产出物，不复制完整代码、规格或会话历史。敏感信息只记录名称和状态，不记录凭证值。

如果旧会话已经把上下文打满，来不及执行 `/aib:handoff`，新会话可以通过 `/aib:handoff --recover` 或 `aib:go` 的“继续上次任务”路径恢复：

1. 根据项目、worktree、宿主和最近活动时间枚举候选会话
2. 读取宿主会话日志并提取用户目标、工具调用、工具结果、文件变更、commit、测试、错误和最后未完成动作
3. 结合 AIB checkpoint、Git 状态和实际产出物校验提取结果
4. 生成带来源会话 ID、时间范围和 `confirmed`、`inferred`、`unknown` 标记的恢复交接
5. 先展示恢复摘要和不确定项，再继续进入 `dev-build`、`dev-debug` 或 `dev-verify`

恢复机制不得把完整会话日志直接注入新上下文，也不能仅凭推断自动执行不可逆操作。没有可确认的会话、项目或下一步时，应生成诊断结果并要求用户指定恢复目标。

交接文档是执行检查点的可读投影，不是第二套任务状态。Feature、Bug 和正式任务仍由对应契约、Plane / Agent-OS 和 AIB checkpoint 管理。

新会话启动时只注入最近交接的短指针和状态摘要。接手者按需加载完整交接文档，避免把整份历史自动塞进上下文。

旧 `.superpowers/handoff/` 文档按 ADR-0009 保留源并复制到 `.aib-runtime/handoff/legacy/`，新交接统一进入 `.aib-runtime/handoff/`。旧索引不覆盖新索引。`happy-control` 的会话 resume 属于宿主会话分叉，不替代项目任务交接。


### H24：统一交接入口和自动发现边界

`/aib:handoff` 是唯一用户交接入口和统一内部管理器，不拆分成写入技能、恢复技能或新的 `dev-*` 技能。它至少支持两种模式：

- 默认模式，生成当前会话的交接草稿
- `--recover` 模式，从候选旧会话日志、AIB checkpoint 和 Git 状态恢复交接

Hook 只做轻量发现，不直接写交接文档，也不直接读取整段旧会话：

- `PreCompact` 发现当前存在未完成任务且即将压缩时，注入结构化的交接建议
- `SessionStart` 发现同一项目存在未完成 checkpoint 或候选旧会话时，注入恢复建议
- Hook 输出建议原因、候选范围和可用入口，不调用 `AskUserQuestion`，不启动模型摘要，不修改交接或正式业务文件；已定义的机械快照与规则同步另按各自边界执行

Skill 或 `aib:go` 读取 Hook 信号后，使用 `AskUserQuestion` 向用户提供：

- 生成当前交接文档
- 识别旧会话并生成恢复交接
- 只查看摘要
- 忽略本次建议

默认策略是先询问再写入或读取旧会话。用户选择继续当前任务时不创建交接，用户选择恢复时才由宿主适配器解析候选会话并生成带来源和不确定性标记的恢复交接。

底层 P0 规则只规定三点：检测到长任务接近上下文边界时必须提示交接选项、交接和旧会话恢复不能静默进行、交接内容必须脱敏并引用已有产物。具体字段、解析器和恢复流程由本协议和 `/aib:handoff` 实现负责。

2026-11-22 的实现补齐了这一恢复边界。`scripts/lib/session-recovery.mjs` 根据宿主、显式环境路径和默认用户目录发现 JSONL/等价日志候选，按日志项目/worktree 元数据筛选，支持 `--session` 与 `--log` 选择，流式解析长日志和坏行，并在交接中记录来源、时间范围及 `confirmed`、`inferred`、`unknown` 事实。恢复报告和索引只写 `.aib-runtime/handoff/`，下一步指针通过原子合并写入 `.aib-runtime/checkpoint.json`，不复制或覆盖用户摘要、正式任务状态和原始日志。本地行为测试已加入；CI、真实 Claude Code/Codex/Cursor 日志格式和宿主验收仍分别记录。


### H25：文档技能和文档影响边界

`dev-doc` 是跨生命周期的 AIB 原生 Skill，统一提供三种模式：

- `context`：识别 greenfield、brownfield 或 hybrid，生成项目理解包
- `maintain`：根据代码、配置、契约和用户可见变化维护 README、CHANGELOG、ADR、API 和运维文档
- `publish`：检查文档一致性、版本记录和发布前文档完整性

`dev-doc context` 的 brownfield 产物至少包括项目画像、源码和模块边界、构建/测试/部署矩阵、数据和集成边界、领域术语、已知问题、文档覆盖情况、源 commit、图谱引用和最后验证时间。greenfield 只生成最小项目档案和已确认约束，不虚构未决定的架构。

Codebase Memory 负责日常代码结构查询。Graphify 只在大型、复杂、祖传项目或需要全图/可视化时由 `dev-doc context` 通过 Doctor 按需调用，生成可追溯的图谱产物。它不成为第二套默认代码记忆，也不自动注册 AIB 核心 Hook。

Feature 和 Task 必须带文档影响声明，至少区分 `none`、`readme`、`changelog`、`adr`、`api`、`ops` 和 `security`，并记录理由、更新路径和验证结果。`dev-build` 识别影响，`dev-verify` 检查声明与代码、配置和测试是否一致，`dev-ship` 完成发布前同步。

基础规则只保留一条最小约束：用户可见行为、API、部署、安全、运行方式或关键架构发生变化时，必须检查文档影响，不能虚构文档内容。具体文档格式由项目级规则和 `dev-doc` 决定。

BMAD 的 `bmad-project-context`、brownfield 文档和项目上下文维护能力作为来源吸收。旧 `bmad-document-project` 不保留独立入口，作为兼容参考或迁移来源。

### H26：员工友好的统一入口和触发策略

`aib:go` 是所有员工的统一前门。用户可以使用自然语言或无参数 `/aib:go`，不需要记住 `dev-*` 或 `artifact-*` 名称。

路由器按清晰度和风险渐进交互：

- 清晰、低风险请求直接路由
- 两个入口都合理时只问一个澄清问题
- 用户不知道下一步时显示状态感知菜单
- 高风险、不可逆、产品取舍和发布操作使用 `AskUserQuestion` 确认

Hook 只提供发现信号。`SessionStart`、`PreCompact`、`Stop` 和 `SessionEnd` 可以提示未完成任务、项目上下文缺失、旧会话候选、文档影响或交接建议，但不直接调用 `AskUserQuestion`、不启动完整路由、不静默生成交接或修改正式业务文件。机械快照、规则同步和 H8.5 的宿主更新 marker 按各自明确边界执行。

`aib:go` 和目标 Skill 收到信号后再提供用户菜单。菜单使用“继续当前任务、修复问题、了解项目、修改功能、测试发布、恢复会话”等自然语言选项，内部 Skill 名称只保留在路由注册表和诊断信息中。

底层 P0 规则只要求：员工无需记忆 Skill 名称、模糊任务需要有限追问、高风险动作需要确认、Hook 不得越过已定义的规则同步、机械记录和宿主更新边界执行写操作。详细路由元数据和菜单放在 `aib-routes.json`、决策协议和 Skill 描述中。


### H27：实现、验证、Review 和交付分离

ADR-0006 的交付链固定为：

~~~text
dev-build → dev-verify → dev-review → dev-ship
~~~

- dev-build 负责实现、格式化、类型检查、测试、构建和局部自检，不默认执行完整仓库级 Code Review。
- dev-verify 负责客观测试、浏览器、联调、CI 和验收证据，不重复完整仓库级 Review。
- dev-review 固定 base、head 或 commit，编排 OCR、人工或宿主 Review Provider，并输出 Review Record 与证据。
- Review Record 至少记录 reviewId、范围、base/head/commit、Provider、ruleset 版本、文件覆盖、findings、严重度和分类、证据、处置、后续修复 commit、复审关系、耗时和成本。
- 结果为 PASS、WAIVED、FAIL、BLOCKED 或 NOT_RUN。交付只能消费 PASS 或带原因、审批人、时间和范围的显式 WAIVED。
- 首次 Review 使用 initial 关系。修复后使用 incremental 关系，引用前次 Review Record、baseReviewId 和 changedSince，只复审新增差异。
- OCR 是 Doctor 按需安装的可选 Review Provider，优先 delegation mode，使用宿主 Agent 配额，不自行持有凭据。人工和宿主 Review 是可用回退。Provider 不注册 AIB 六个核心 Hook，也不自动修改代码，明确修复回到 dev-build。
- 低风险任务可跳过 Review，标准任务执行一次，高风险、安全、跨模块和并行任务可增加局部 Review。

## 五、状态和事实来源

- Plane / Agent-OS 管正式项目任务
- Octop Memory 管长期经验
- AIB 管本地执行检查点、契约版本和验收证据
- 用户手写规则、原型基线、Feature Spec 和批准记录由用户或业务层维护
- AIB 不再创建第二套可覆盖正式任务状态的工作流状态机

## 六、实施状态

本 ADR 的核心代码实施已经进入 main。PR #9 已完成 AIB 原生路由、`dev-*` 与 `artifact-*` 入口、Doctor、统一分派器、六事件注册、Provider 归属、Review 链和迁移映射。随后归档清理已完成，旧 Skills、旧 workflow、旧同步器、旧 Hook 和旧维护材料已从 main 移除，完整快照保存在归档分支。

当前剩余工作分为两类：宿主日志恢复、部分 Provider 生命周期和跨格式互斥切换尚缺实现；已经实现的核心入口、Provider 适配和宿主更新则仍需真实宿主、凭证及业务场景验收。具体范围见下方 2026-11-22 全量复核，不能把所有缺口归为“只差验收”。



### 历史资产边界

PR #9 同时从 main 删除了未被当前 manifest、六事件注册或 Doctor 实现引用的旧 Hook、可选 Provider 副本、BMAD/gstack 上游运行目录、旧依赖修复脚本和会把旧内容写回活动目录的同步维护材料。活动目录保留六事件分派器、最小 Codebase Memory 启动器和版本 pin、`providers/octop-memory/` 明确启用的长期记忆适配器、当前 Doctor/交接/验证入口和仓库维护所需的最小文件。CMM 高频 auto-index 已退出当前仓库运行态。完整旧资产快照保存在归档分支。

归档分支保留原始来源、版本和回滚线索，供宿主安装、升级、恢复和路由验收使用。它不参与宿主发现、默认注册或同步写回。旧依赖测试不再作为当前默认运行态回归入口，活动验证只覆盖 ADR-0005/0006 定义的原生契约。
### 2026-11-21 实施记录

PR #9 已将统一原生路由、状态菜单、交接恢复、Doctor 诊断和维护、六个核心 Hook 注册、单一 Node 分派器、P0 版本与指纹迁移、项目 P1/P2 模板、可选 Provider 归属和迁移映射合并到 main。10 个主链入口、`dev-review`、`dev-debug`、`dev-doc` 和 3 个 artifact 入口均已进入活动目录，旧 workflow、旧三体系和外部流程入口已从默认注册和菜单退出。归档清理后的 Node 20/22 CI run [44906899013](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44906899013) 通过，真实宿主和 Provider 验收仍待执行。


### 常驻 Provider 修正（2026-11-21）

根据实施验收中的依赖边界确认，Context Mode 和 image-mcp 定义为常驻 MCP Provider。这里的“常驻”表示插件 manifest 默认注册、宿主可发现并按 MCP 生命周期启动，不表示把它们并入 AIB 六个核心事件 Hook，也不表示 image-mcp endpoint 或凭证必然可用。Doctor 继续负责诊断、修复、升级、凭证和恢复。RTK、Caveman、Graphify、Context7 和 DeepWiki 仍按需管理。


### 2026-11-22 全量复核

本次逐项对照活动代码、Skill、契约与测试，并纳入 [PR #25](https://github.com/ripotala2024/lingmiao-marketplace/pull/25) 的 Claude 宿主更新边界。合并提交和该提交的验证结果统一见[当前实施状态](../implementation-status.md)，旧 CI 记录只证明其对应的历史版本。

| 范围 | 已实现事实 | 尚未完成 |
|---|---|---|
| 原生分发与 Hook | 13 个 `dev-*`、3 个 `artifact-*`、`go`、3 个 CNB Skill，共 20 个 Skill 文件；16 个原生研发/产物 route；go/doctor/handoff 3 个命令；三宿主配置各声明 6 个 Hook | 真实宿主发现、信任、禁用、卸载和交付链验收 |
| 规则与宿主更新 | P0 来源、正文 hash、备份与原子迁移，prompt/tool 阻断；Claude 本地 catalog 驱动的原生更新适配和运行 marker | Claude 真实旧版本 → 更新 → reload 闭环；Codex/Cursor 自动更新命令与生命周期适配 |
| 存储与 Git 边界 | ADR-0009 共享根解析、`.aib-runtime`、Doctor 忽略维护和旧资料保留源迁移 | macOS/Windows 与真实宿主升级验证；不代表用户电脑已自动升级 |
| 交接与恢复 | CLI 可发现并筛选宿主 JSONL/等价日志，流式解析长/坏日志，记录来源、时间范围和 `confirmed/inferred/unknown`，生成 `.aib-runtime/handoff/` 报告并写回 checkpoint 下一步指针；项目/worktree 过滤和显式候选选择有行为测试 | 真实 Claude Code、Codex、Cursor 日志目录和版本格式、宿主交互选择与跨平台回归仍须验收；SessionStart 仍只提供发现提示，不直接读取完整旧会话 |
| 上游吸收 | 原生 Skill 和独立 `source-record.md`、许可证与能力映射已在活动包中；brainstorm 的结构化问答和视觉伴侣已恢复 | 来源记录与静态契约不等于所有上游行为已验收；真实弹窗、视觉交棒、Feature/Bug/MVP 代表性任务链仍须验证 |

Provider 的“已登记”“已有实际适配”和“已实机可用”分别记录：

| Provider / 操作 | 当前代码事实 | 未实现或未验收边界 |
|---|---|---|
| Context Mode | 随包固定运行时；依赖 setup/repair；SQLite/FTS5 与 MCP 冷启动有集成证据 | Doctor `upgrade` 当前仅重装随包锁定依赖，不拉取上游新版本；真实宿主 MCP 生命周期与跨格式互斥仍需验收 |
| Playwright、CNB CLI | 实际安装适配、版本/依赖诊断、缺失时阻断 | 已记录环境缺依赖为 `BLOCKED`；真实浏览器业务场景、CNB 认证/remote/写操作闭环未验收；通用卸载适配未实现 |
| OCR | 固定官方资产安装、校验、repair/upgrade 与 delegation 探测 | 通用 remove 尚未实现；用户真实项目 Review 仍需验收 |
| image-mcp | 默认注册、凭据配置检查、显式 MCP initialize 探测 | Doctor 安装/修复/升级适配未实现；生产凭据握手与实际图像任务未验收 |
| Octop Memory | 独立客户端与宿主安装器存在，REST/MCP 连接边界见 ADR-0001 | Doctor 的统一 component check/lifecycle 尚未实现；真实项目 token 端到端联调未完成 |
| RTK、Caveman | 有效 JSON 注册与互斥检查，明确拒绝伪造切换成功 | 宿主配置切换适配未实现，返回 `CONTEXT_PROVIDER_SWITCH_NOT_IMPLEMENTED`；Codex TOML 和原生插件启用态不由 JSON 检查证明 |
| Graphify、Context7、DeepWiki、TAS、UUPM、Jeecg、Lark | 目标归属和可选组件名单已登记 | 健康检查、安装、升级、卸载适配仍为 `not_implemented`，不能写成“只待现场安装” |

代码证据：`scripts/lib/components.mjs`、`scripts/lib/managed-rules.mjs`、`scripts/lib/host-update.mjs`、`scripts/handoff.mjs`、三宿主 manifest 与 Hook 配置。行为证据入口为 `tests/aib-core/{core,doctor,host-update,host-adapters,project-storage,runtime-hygiene,review-record,context-mode}.test.mjs`。这些路径在仓库中分别位于插件根与测试根；真实宿主和生产服务结果继续独立记录。

## 2026-11-22 dev-* 上游运行能力专项复核

本轮保持本 ADR 已批准的权威和存储边界，补齐可执行能力而不恢复旧流程入口。13 个 dev-* 逐项对照 173 份固定上游实现，形成 106 行能力矩阵；`adopted` 对应历史 `absorbed`，新增 `replaced / not-applicable / missing` 明确区分替代、不适用与实现缺口。来源、处置、代码与测试证据见[专项审计](../reviews/dev-upstream-capability-audit-2026-11-22.md)。

研究证据与视觉恢复、Feature/Blueprint/Task/Bug/Evidence/Review/Delivery 机器契约已补齐关键阻断与正负测试；研究数据位于当前 worktree 的 `.aib-runtime/discovery/`，视觉过程仍在 `.aib-runtime/brainstorm/`，正式合同与交付依据留在既有项目路径。只读 frontier 和校验器不接管正式任务状态。

核心/来源/安装包/路由与本地行为测试分别记录；来源 registry 的结构 PASS 不证明执行，所有真实三宿主验收维持 `NOT_RUN`。6 条 P2 能力缺口仍是缺实现，不归并为验收待办。当前不能宣称完整无人值守闭环或全部上游行为已等价吸收；精确验证结果见[实施状态](../implementation-status.md)及专项审计。

## 2026-11-26 approved dev-review follow-up

用户确认：风险自适应 Review；保留 OCR delegation 并新增可选 native；
宿主与 CNB 风险自适应组合；统一私有 CNB Review Runner Pipeline。
OCR 仍由 Doctor 管理安装维护。CNB 仅为执行环境，统一 Runner 是可信
pipeline/镜像/轻量适配，不是常驻服务、独立引擎、第二套任务状态或 Hook。
远程模型和源码访问必须获得项目级授权；原生模式不可继承任意宿主凭据。
Provider 输出只作为待核实证据，主 Agent 裁定唯一 Review Record，
正式状态仍归 Plane / Agent-OS，发布归 dev-ship。实际远程能力验收单列。

### 2026-11-26 用户批准：Review Runner 首次部署纳入 Doctor

新增可选 review-runner 组件。Doctor 只读发现私有配置、当前源仓库、
CNB CLI、受信 Runner 版本，显式 probe 可只读检查远程私有仓库与 main
SHA；输出可操作的 Agent 引导计划。实际创建仓库、构建镜像、授权、
注入密钥和验收由宿主 Agent 复用 cnb-setup 与官方 CLI、按具体范围确认，
不建设另一个部署引擎，不把普通诊断或“全部修复”变成远程写操作。
默认使用 CNB 平台临时计算资源，不要求自购机器；若隔离/网络出口
不能满足则阻断，另行决策。只保留非密钥私有 host policy，真实 smoke、
费用及权限验收单列；不以计划或配置替代实际运行证据。
