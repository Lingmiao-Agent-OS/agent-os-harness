# 宿主验收记录（2026-11-21）

本记录只记录本次实际执行的宿主命令和证据。Node 测试、插件 manifest 检查和本地 fixture 不等同于真实宿主端到端验收。

## 环境探测

| 宿主 | 结果 | 证据 |
| --- | --- | --- |
| Codex CLI | PASS | `codex --version` 输出 `codex-cli 0.172.0-alpha.2` |
| Claude Code CLI | NOT_RUN | 当前宿主没有 `claude` 可执行文件 |
| Cursor CLI/桌面宿主 | NOT_RUN | 当前宿主没有 `cursor` 可执行文件，桌面插件加载未执行 |

`codex doctor` 在本机完成，运行时、安装一致性、认证和 Git 检查为 PASS。该命令同时报告 CODEX_HOME 可用空间约 4.9 GiB、网络探测和一个未识别配置项告警。这些告警不改变插件安装结果，但目标环境发布前应处理。

## Codex 本地插件分发生命周期

测试使用临时 `CODEX_HOME`，不会修改用户现有 Codex 配置。仓库路径为当前 checkout。

| 动作 | 结果 | 实际证据 |
| --- | --- | --- |
| marketplace add | PASS | `codex plugin marketplace add <checkout> --json` 返回 marketplace `lingmiaoai` |
| marketplace list | PASS | 列出 `lingmiaoai` 及 checkout 根目录 |
| plugin discovery | PASS | `codex plugin list` 发现 `aib@lingmiaoai`，source 为 `plugins/lingmiao-ai-bridge` |
| plugin install/enable | PASS | `codex plugin add aib@lingmiaoai --json` 返回 version `3.0.0`、`authPolicy: ON_INSTALL`、缓存安装路径 |
| plugin remove | PASS | `codex plugin remove aib@lingmiaoai --json` 返回 pluginId，随后状态为 `not installed` |
| plugin restore/reinstall | PASS | 再次 `codex plugin add aib@lingmiaoai --json` 后状态为 `installed, enabled` |
| installed handoff recovery fixture | PASS | 临时独立安装目录执行 `node scripts/handoff.mjs` 与 `node scripts/handoff.mjs --recover`，均返回 `status: PASS` 并写入 `.aib-runtime/handoff/index.json`；这是脚本 fixture，不是 Codex 会话恢复验收 |
| plugin upgrade | NOT_RUN | Codex CLI 没有独立 `plugin upgrade` 子命令；`marketplace upgrade` 仅支持 Git marketplace，本次本地路径执行返回 `marketplace lingmiaoai is not configured as a Git marketplace`，未伪造升级结果 |
| native hook trust / event adoption | NOT_RUN | 需要真实 Codex 会话确认 Hook 信任、六事件 payload 和宿主采纳输出 |
| MCP startup / project propagation | NOT_RUN | 仅仓库 fixture 覆盖 helper，未在已安装 Codex 会话中启动三个 MCP |
| route discovery and delivery chain | NOT_RUN | 需要真实宿主识别 `/aib:go`、执行 `dev-build → dev-verify → dev-review → dev-ship` 并保存交付证据 |

## Claude Code

| 验收项 | 结果 | 依据 |
| --- | --- | --- |
| 安装与插件发现 | NOT_RUN | `claude` CLI 不存在 |
| 升级 | NOT_RUN | 无可用 Claude Code 宿主 |
| 恢复 | NOT_RUN | 无可用 Claude Code 宿主 |
| Hook 信任与六事件 | NOT_RUN | 无可用 Claude Code 宿主 |
| 路由与交付链 | NOT_RUN | 无可用 Claude Code 宿主 |

## Cursor

| 验收项 | 结果 | 依据 |
| --- | --- | --- |
| 安装与插件发现 | NOT_RUN | `cursor` CLI/桌面宿主不可用 |
| 升级 | NOT_RUN | 无可用 Cursor 宿主 |
| 恢复 | NOT_RUN | 无可用 Cursor 宿主 |
| Hook 信任与六事件 | NOT_RUN | 无可用 Cursor 宿主 |
| 路由与交付链 | NOT_RUN | 无可用 Cursor 宿主 |
| Cursor Cloud 等价能力 | NOT_RUN | 未连接 Cursor Cloud 环境 |

## 证据边界

`tests/aib-core/host-adapters.test.mjs`、`installed-package.test.mjs` 和 `validate-aib-core.mjs` 的 PASS 仅代表本地 fixture、已安装包结构和静态契约通过。它们不能替代上述宿主的安装、升级、恢复、Hook 信任、MCP 初始化、路由执行或交付链实机验收。
