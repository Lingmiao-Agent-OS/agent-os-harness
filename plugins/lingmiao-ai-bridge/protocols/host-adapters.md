# AIB 宿主适配与验收边界

核对日期：2026-11-22。此文件记录当前适配器的声明、可重复的本地契约测试和仍需宿主验收的部分。仓库中的宿主版本记录不代表这些版本已经逐一实机验证。

## 原生发现入口

| 宿主 | 插件入口 | Hook 配置 | MCP 配置 |
| --- | --- | --- | --- |
| Claude Code | `.claude-plugin/plugin.json` | `hooks/hooks.json` | 主 manifest 的 `mcpServers` |
| Codex | `.codex-plugin/plugin.json` | `hooks/hooks-codex.json` | `mcp/mcp-codex.json` |
| Cursor | `.cursor-plugin/plugin.json` | `hooks/hooks-cursor.json` | `mcp/mcp-cursor.json` |

Codex 使用官方仍支持的兼容 manifest 格式；本插件没有新增便携格式根 manifest，避免与原生 Hook 入口竞争。Cursor 使用支持 Hook、commands 的原生格式。三个入口共享 `skills/` 与 dispatcher，MCP 配置各自使用该宿主的字段和路径规则。

核心 Hook 由插件原生发现，不复制到用户 Hook 设置。Octop 是显式选择的 provider，独立安装器见 `../providers/octop-memory/README.md`，不会自动附加到六事件核心 Hook。

### 安装与本地加载

Codex 可用官方插件分发入口添加仓库：

```sh
codex plugin marketplace add Lingmiao-Agent-OS/agent-os-harness --ref main
codex plugin marketplace list
```

随后在宿主的插件目录选择这个 marketplace 并安装、启用 AIB。按当前官方说明，本地插件安装/测试入口包括 ChatGPT 桌面端的插件目录；本仓库不假设每个 Codex 表面具有相同的安装 UI。Hook 仍需用户在宿主的 Hook 审查界面信任；脚本不会写入信任记录。

Cursor 可从 Customize 安装 marketplace 中的插件；本地开发可将**完整插件目录**复制到 `~/.cursor/plugins/local/aib` 后重载窗口。在 Customize 确认 AIB 与三个 MCP 声明。已有同名安装或企业策略可能影响发现；外部源码目录的符号链接不是官方支持的本地加载方式。不要把仓库根目录误当作插件根目录。

官方安装与 manifest 依据：[OpenAI 插件打包](https://developers.openai.com/plugins/build/plugins)、[Cursor 插件](https://cursor.com/docs/plugins)、[Cursor manifest 参考](https://cursor.com/docs/reference/plugins)。这次只执行本地 fixture；安装 UI、宿主审查、真实插件发现均为 **NOT_RUN**。


## Doctor 交互与 Harness 更新

`/aib:doctor` 默认诊断并自动维护项目本机数据的 `.gitignore` 托管区；显式 `--read-only` 完全只读，组件 `--check` 与迁移预览不触发默认维护。发现组件缺失、依赖损坏或宿主报告有新版本时，交互层使用 `AskUserQuestion` 提供已支持的安装、修复、升级、查看详情和跳过选项，不把尚未实现的适配显示为可执行成功。

组件安装和修复由插件内 Doctor CLI 执行。Harness 自身升级由宿主插件管理器执行。Doctor 只负责展示当前版本、可用版本、变更摘要、更新来源和重启要求，不能覆盖正在运行的插件缓存目录。

宿主适配器可以提供以下更新状态：

```json
{
  "status": "available",
  "currentVersion": "3.0.0",
  "availableVersion": "3.0.1",
  "source": "claude-marketplace",
  "summary": "…",
  "restartRequired": true,
  "upgradeCommand": "宿主原生升级入口"
}
```

`current` 表示已是最新版本，`NOT_RUN` 表示宿主没有提供更新元数据或网络检查失败。Marketplace 插件不能在自身的 `marketplace.json` 中打开宿主后台更新。Agent-OS 的安装器或企业 managed settings 必须为 Claude 配置 `extraKnownMarketplaces.lingmiaoai.autoUpdate=true`，让宿主在会话启动前获取新版本。Codex 和 Cursor 的自动更新入口仍需各自宿主验收。

AIB 在已加载的插件中自动同步自身的 P0 规则和提示词。Claude 的 `SessionStart` 完成 P0 同步后，如果本地 marketplace catalog 报告更高版本，会调用宿主原生 `claude plugin update <pluginId>`，不直接覆盖正在运行的缓存。命令无 shell、固定参数、30 秒超时、静默输出；成功、缺失、失败或超时均暂停旧会话，必须由宿主 reload 或新会话加载目标版本或更高版本。结果写入当前项目/worktree 的 `.aib-runtime/host-update.json`；成功后等待重载，不在每个 prompt 中重复更新，失败可在下一次 SessionStart 重试。加载目标版本或更高版本后清除 marker，仍运行旧缓存的会话继续依据本地 catalog 阻断。

此更新 marker 只约束 Claude；Codex 和 Cursor 不执行猜测的更新命令，也不消费 Claude marker。P0 1.2 明确这一受限例外，核心 Hook 仍不安装可选组件、不调用远端记忆或模型服务。无法完成规则同步时，AIB 阻断后续 prompt 和工具调用并返回维护原因。Agent-OS 受管配置仍负责首次 bootstrap，Claude 应配置 `extraKnownMarketplaces.lingmiaoai.autoUpdate=true`。

独立 Node CLI 保持非交互语义，脚本和 CI 不等待交互输入。默认 Git 忽略维护不需要 `--confirm`；其余需要确认的维护动作在没有 `--confirm` 时只返回计划。

## 事件与输出

`hooks/lib/host-adapters.mjs` 先把原生 payload 归一化，再由宿主 serializer 生成输出。未知事件没有运行时写入；损坏 JSON 返回非零状态且不给出貌似有效的响应。

| 内部事件 | Claude / Codex 原生事件 | Cursor 原生事件 | 当前行为 |
| --- | --- | --- | --- |
| SessionStart | `SessionStart` | `sessionStart` | 自动同步可确认归属的 P0 与上下文注入；Claude 可触发受限的宿主更新 |
| UserPromptSubmit | `UserPromptSubmit` | `beforeSubmitPrompt` | 正常时注入上下文；规则同步未完成时三宿主均阻断，Claude 宿主更新未完成时也阻断 |
| PreToolUse | `PreToolUse` | `preToolUse` | 对原生编辑工具明确给出的受保护路径返回拒绝 |
| PreCompact | `PreCompact` | `preCompact` | 保存机械快照；Cursor 无响应正文 |
| Stop | `Stop` | `stop` | 保存机械快照；Cursor 不生成自动后续回合 |
| SessionEnd | `SessionEnd` | `sessionEnd` | 保存机械快照，无响应正文 |

Claude / Codex 的起始、prompt 和工具上下文通过 `hookSpecificOutput` 输出。拒绝工具使用相应原生 `permissionDecision`。Claude PreCompact 输出纯文本；Codex PreCompact 和两者的 Stop 只用公共 `systemMessage`。Cursor 起始事件只用 `additional_context`，工具事件用 `permission` / `user_message` / `agent_message`，prompt 只用 `continue`。

契约依据：[Claude Hooks](https://code.claude.com/docs/en/hooks)、[Codex Hooks](https://developers.openai.com/codex/hooks)、[Cursor Hooks](https://cursor.com/docs/hooks)。各宿主字段不能互换；测试会拒绝 Cursor 响应中混入 Claude 字段或 `followup_message`。

### 项目与规则边界

插件根目录由脚本自身位置确定。Hook 命令使用宿主提供的绝对插件根变量：Codex 的 `PLUGIN_ROOT`、Cursor 的 `CURSOR_PLUGIN_ROOT`，路径有空格时也保持为单个参数。运行时项目通过共享 `scripts/lib/project-storage.mjs` 解析：显式 `AIB_PROJECT_ROOT` 优先，否则从 payload 的 `cwd` 或唯一 Cursor `workspace_roots` 定位当前 Git worktree 根；非 Git 才回退工作目录，多根且没有明确目录时拒绝猜测。`.aib-runtime` 只写到这个项目目录。事件原始 cwd 单独保留，用于解释相对工具编辑路径。完整存储/Git 边界见 [runtime-storage.md](runtime-storage.md)。

基线检查共享 Doctor 的实际正文 hash 和 ownership 校验。每次 SessionStart 自动同步唯一的 AIB 托管区块或空规则载体，写回使用共享的锁、备份、原子事务。非空的非 AIB 内容、歧义标记和无法确认归属的旧内容不会被覆盖，当前 prompt 和工具调用会被阻断并转交 Doctor。自称 `aib_doctor_authorization: true` 的 payload 不是授权。

Cursor 的 `~/.cursor/aib/user-p0.md` 是 AIB 管理的数据文件，**不声称是 Cursor 原生全局规则载体**。其 P0 每个 sessionStart 都通过原生上下文注入，即使数据文件当前有效。Cursor manifest 明确 `rules: []`，避免将 `rules/` 下的项目模板或基线源自动当作原生规则。Cursor 的 prompt 事件不承担新的上下文注入，但在规则同步未完成时通过原生 `continue: false` 阻断当前 prompt。用户应在维护完成后重启会话。不会借 stop 自动生成下一回合。当前 Cursor Cloud 的 sessionStart 能力与本地不等价，不能据此宣称云端同等保障。

保护范围是原生编辑工具中明确列出的路径：包含 Codex `apply_patch` 的 Add / Update / Delete / Move 目标，以及原生文件编辑字段；现存父目录的符号链接会先解析。它不解析任意 shell 程序、脚本或第三方 MCP 写文件语义，因此属于协作护栏，不替代宿主沙箱或文件权限。

Codex 兼容 manifest 的自定义 commands 发现未作为已验证能力声明；缺少对应 UI 命令时，可从项目目录运行已安装包内的 CLI：

```sh
node "<installed-plugin-root>/scripts/doctor.mjs" --host=codex --diagnose --json
node "<installed-plugin-root>/scripts/handoff.mjs" --recover
```

`<installed-plugin-root>` 须替换为实际安装路径。需要纯诊断时附加 `--read-only`；默认 Git 忽略维护之外的写入由 Doctor 的明确动作与确认参数控制。

## 常驻 MCP 与环境变量

三个宿主均保留 `context-mode`、`codebase-memory`、`image-mcp` 声明。Context Mode 入口仍是 `mcp/context-mode/start.mjs`，平台提示分别是 `codex`、`cursor`；嵌入启动不注册用户 Hook。

Codex 兼容 MCP loader 把相对 `cwd` 解析到插件根。这里显式 `cwd: "."` 启动 `hooks/lib/codex-mcp.mjs`，并把真实 provider 入口作为参数；helper 先从自己的安装位置解析绝对入口，再切换到启动项目目录运行。配置通过官方 `env_vars` 转发 `AIB_PROJECT_ROOT` 与 `PWD`：优先使用显式项目根，否则使用宿主启动环境里的绝对、现存 `PWD`。两者缺失、无效或指向安装插件内部时，helper 明确失败，不把插件目录当项目。

可在项目目录显式启动：

```sh
AIB_PROJECT_ROOT="$PWD" codex
```

这表示 **Codex 启动项目**；一个宿主进程中途切换工作区或管理多个项目时，不能依赖一个环境变量自动跟随。GUI 启动环境没有有效目录时需明确配置项目环境并重启宿主。真实宿主的环境传递和多根语义仍需验收，当前 fixture 已实际证明入口路径含空格时，provider 在项目目录执行且不会退回插件目录。

Cursor MCP 参数使用该宿主支持的 `CURSOR_PLUGIN_ROOT` 插值，保留宿主默认工作目录。HTTP image-mcp 的密钥分别通过 Codex `bearer_token_env_var: "IMAGE_MCP_KEY"` 与 Cursor `headers.Authorization` 的 `${env:IMAGE_MCP_KEY}` 取得。配置不含密钥值；未配置密钥不等于服务可用。默认 URL 与 provider 是明确的静态值；更换它们应通过相应原生配置，不使用未核实的 `${VAR:-default}` 语法。

依据：[Codex MCP](https://developers.openai.com/codex/mcp)、[Cursor MCP](https://cursor.com/docs/mcp)、[Cursor 插件 MCP 路径规则](https://cursor.com/docs/reference/plugins#mcp-servers)。另核对了 OpenAI `codex-rs/codex-mcp/src/plugin_config.rs` 的 loader，读取时 Git blob 为 `15ab0af28dc901aa0c267d9ee7d831524952ff54`（[源码路径](https://github.com/openai/codex/blob/main/codex-rs/codex-mcp/src/plugin_config.rs)）。后续宿主升级应重新验证这层行为。

## 验收记录与待实机项

可重复命令：

```sh
node --test tests/aib-core/host-adapters.test.mjs tests/aib-core/octop-installer.test.mjs
```

fixture 覆盖安装目录含空格、启动 cwd 与项目目录分离、三宿主输出、实际 hash 漂移、Cursor 当前基线注入、native patch/move、symlink 父目录和不可伪造授权，也实际执行 Codex MCP helper 检查启动项目传递与缺项目时拒绝运行。安装/输出测试直接执行命令，未经过真实宿主进程。

发布前记录固定宿主版本，分别验证原生插件与 MCP 发现、六事件真实 payload、输出被宿主采纳、拒绝动作实际未执行、多根工作区行为、禁用与卸载没有重复注册、MCP 初始化及项目目录传播。Windows 原生 shell、Cursor Cloud 和远程 image-mcp 凭证握手均单列；未执行时写 **NOT_RUN**，不以静态字段检查替代实机验收。
