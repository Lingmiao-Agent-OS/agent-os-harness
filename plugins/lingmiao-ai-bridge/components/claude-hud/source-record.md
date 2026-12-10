# Claude HUD 来源记录

| 字段 | 记录 |
|---|---|
| upstream | `https://github.com/jarrodwatts/claude-hud` |
| fixed version | `v0.15.0` / commit `b86e1c3e5255880578de4b7cc87dc383228c2a18` |
| license | MIT；原文随包保存在 `upstream/LICENSE` |
| read date | 2026-11-22 |
| source paths | `hud.mjs`、`collector.mjs`、`fence.mjs`、`src/`、`package.json` |
| verification | 从官方 tarball 解包；每个导入文件与 Git tree 的 blob SHA-1、大小和普通文件模式逐一核对 |
| maintainer | AIB/operations |

## 能力对照

| 状态 | 能力 |
|---|---|
| absorbed | 从 Claude Code statusLine stdin 显示模型、上下文用量、速率限制、项目、Git/JJ、工具/agent/todo、会话令牌和配置计数；上游 Node permission cage、import fence、输出清洗和失败提示；HUD 配置校验与状态保存。 |
| adapted | AIB 将 HUD 作为发行包内的 Claude-only 组件；Doctor 负责首次绑定、2.x 旧命令迁移、并发锁、原子设置写入、最小字段备份、Node 22.18+ 检查和版本随 AIB 更新；固定启动器只加载宿主登记的同一个用户级 AIB 安装。HUD 由 Claude Code 原生 `statusLine` 调用，不接入 AIB 六事件派发器。 |
| retired | 上游独立 marketplace 安装、独立 `/hud` Skill、`install.mjs` 对 settings 的直接写入、每次 SessionStart 强制装配、旧 AIB `--extra-cmd` 记忆标签和更新探测；这些内容与 AIB 的 Doctor、Hook 边界和记忆架构冲突或重复。 |

## 维护验收

- 更新上游时重新读取固定 tag 的文件和许可证，更新本文件、`components/claude-hud/README.md` 与 CHANGELOG。
- 不把上游新 Skill 或 Hook 自动纳入 AIB 默认运行态。
- 运行 `node scripts/validate-aib-core.mjs`、`node --test tests/aib-core/claude-hud.test.mjs` 和隔离的真实 Claude Code 交互 smoke test。
