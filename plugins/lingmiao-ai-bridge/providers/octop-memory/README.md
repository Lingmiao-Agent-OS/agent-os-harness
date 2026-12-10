# Octop Memory hooks

这是灵妙 Agent Harness 侧轻量客户端，不是服务端。`client.mjs` 对接中央记忆的 MCP transport、增量水位和失败重试；`transcript.mjs` 分别适配 Claude Code / Codex 的日志。

- `recall.mjs`：UserPromptSubmit 召回。
- `capture.mjs`：Stop 增量上传。
- `save.mjs`：显式保存决定。
- `status.mjs`：诊断配置、项目和失败队列。
- `import.html`：浏览器历史导入页面。
- `codex-hooks.json`：Codex 原生事件配置参考。

所有客户端脚本在缺少中央配置时无操作返回，不启动旧 Worker。当前 Agent-OS 测试环境使用 REST 宿主，设置 `OCTOP_MEMORY_PROTOCOL=rest`、`OCTOP_MEMORY_API_URL=https://memory.agent-os.lingmiaoai.com` 和运行时 token。服务端契约和运行时配置见仓库 `docs/memory/octop-memory-client.md`。

REST 使用 `OCTOP_MEMORY_API_TOKEN`，兼容当前选定协议的通用 `OCTOP_MEMORY_TOKEN`；不会复用 MCP 专用 token。REST capture 只有收到完整的持久入队/重复确认才推进失败队列，上传成功不代表 LLM 提炼完成。`import.html` 仍是 MCP/mock 页面，REST 网页历史导入和真实 token 的跨端验收需单独完成。

## Codex 显式安装与卸载

Octop 是可选 provider，不在 AIB 六事件核心 Hook 中重复注册。只有用户选择使用该 provider 时才运行安装器；缺少中央服务配置不会让安装器自动配置密钥或服务端。

从仓库运行以下命令，或将脚本路径替换为**已安装插件内**的绝对路径：

```sh
node plugins/lingmiao-ai-bridge/providers/octop-memory/install-codex.mjs --dry-run
node plugins/lingmiao-ai-bridge/providers/octop-memory/install-codex.mjs
node plugins/lingmiao-ai-bridge/providers/octop-memory/install-codex.mjs --uninstall
```

可用 `--config /absolute/path/config.toml` 明确指定配置。默认按 `CODEX_CONFIG`、`CODEX_HOME/config.toml`、`~/.codex/config.toml` 顺序定位。`--dry-run` 只输出计划，不创建配置、锁或备份。安装器输出事务摘要，不输出配置正文或密钥。

写入使用 Codex 原生 `[[hooks.UserPromptSubmit]]`、`[[hooks.Stop]]` 及其子 hooks 数组表；recall 同步，capture 异步。脚本和 Node 使用已安装位置的绝对路径，支持 POSIX 路径中的空格与单引号。`codex-hooks.json` 的插件变量仅供插件上下文参考，不应原样复制成用户配置。

协议依据：[Codex Hooks 官方文档](https://developers.openai.com/codex/hooks)，核对日期 2026-11-21。宿主对这些钩子的批准、异步生命周期和真实日志兼容性仍需固定版本实机验证。

## 归属与保真

新配置以版本化的 `AIB_OCTOP_MEMORY_BEGIN` / `END` 注释标识 AIB 的范围。升级更换安装路径时，归属不依赖旧绝对路径；没有 marker 的历史配置仅识别 AIB 的仓库目录或命名插件缓存路径及准确的 Node 脚本参数。其他插件中同名 `providers/octop-memory` 路径不会被认领。

安装器按 TOML 语法跨度移除自身 parent / child entries；共享组中的第三方 child 保留。非 Hook 表、第三方 Hook、注释、空白和文件结尾保持原样。自有 entry 的行内注释保留为独立注释。不会从自有 command 一直删除到下一个 Hook 而吞掉中间的 MCP 表。重复安装不会累加空 parent；卸载只移除可证明属于自己的条目。

这不是通用 TOML 重写器。内联/点式根 hooks、模糊 marker、包含未知字段或嵌套配置的自有 Hook，以及无法安全确认归属的历史命令，会明确失败并保留配置。需要先按现有内容做人工迁移，再重新执行；安装器不会猜测或规范化整份配置。

每次实际覆盖先获得独占锁，确认配置未被替换或修改，保存备份，再同目录写临时文件、fsync、原子替换并回读。配置的符号链接（包括悬空链接）和非普通文件不替换。备份在配置目录下的 `aib/backups/octop-memory/`，目录权限 0700、备份 0600；这几个受管备份目录不跟随符号链接。安装已有配置时保留原文件权限。幂等执行不再产生备份，卸载也会先备份当前内容。

现有锁使操作只读失败；不要在另一安装器仍运行时删除锁。备份含完整旧配置，应按宿主配置同等保护；需要恢复时先关闭相关写入进程，核对备份内容后再明确恢复。

专项回归：`tests/aib-core/octop-installer.test.mjs`。它覆盖第三方表/共享组保留、旧缓存升级、同名外部 provider、伪表头、多行字符串、quoted keys、CRLF、末尾无换行、真正执行带空格/单引号的命令、锁、备份、dry-run、symlink 与 CLI 定位，并用可用的 Python `tomllib` 独立解析生成结果。Windows 原生宿主验证、中央服务召回与上传为 **NOT_RUN**。
