# AIB 内置 Claude HUD

Claude HUD 随 `aib` 发行，在交互式 Claude Code CLI 显示模型、上下文用量和会话信息。即使从其他 runtime 打开同一 Claude Code CLI，也由 Claude Code 自身渲染。Codex、Cursor 和没有交互界面的调用不使用这条状态栏。无需额外 marketplace、npm 安装或构建，也不注册 AIB Hook。

## 首次绑定或从 2.x 恢复

用 Claude Code **2.1.260+** 和 Node.js **22.18+**，从用户级安装的 AIB 运行 `/aib:doctor`；先预览「启用/迁移内置 Claude HUD」，确认后重新进入交互式会话。使用 CLI 时，从插件实际安装目录运行：

```sh
node "<installed-plugin-root>/scripts/doctor.mjs" --host=claude --component=claude-hud --check --json
node "<installed-plugin-root>/scripts/doctor.mjs" --host=claude --component=claude-hud --install --confirm --json
```

从 AIB 2.x 迁移时，计划会建议使用 `--repair --confirm`。确认后只调整用户设置的 `statusLine`，并写入固定路径的 AIB 启动器，不改 Hook、权限或凭证。没有 HUD 偏好时才初始化中文紧凑预设。已有 `plugins/claude-hud/config.json` 和 `claude-hud.json` 继续生效（相对于 `$CLAUDE_CONFIG_DIR`，默认 `~/.claude`）；现有第三方状态栏保持原样，不会自动替换。项目、组织和信任策略的优先级仍由 Claude Code 决定。

启动器从宿主登记的同一个用户级 AIB 安装加载 HUD，不扫描版本化缓存。更新 AIB 即更新 HUD；无需在每次会话改写 `statusLine`。如果移除了配置使用的 Node 版本，换用符合要求的 Node 重新运行 Doctor。单次会话可设置 `CLAUDE_HUD_DISABLE=1`。要回滚，仅删除本次新增的 `statusLine`，或从 Doctor 报告的私有备份中恢复该字段；不要把整份设置覆盖回旧版。

## 来源与维护范围

| 来源 | 版本与许可证 | 处理 |
|---|---|---|
| [jarrodwatts/claude-hud](https://github.com/jarrodwatts/claude-hud/releases/tag/v0.15.0) | `v0.15.0` / [`b86e1c3e5255880578de4b7cc87dc383228c2a18`](https://github.com/jarrodwatts/claude-hud/tree/b86e1c3e5255880578de4b7cc87dc383228c2a18)，[MIT](upstream/LICENSE)，读取于 2026-11-22 | `upstream/` 原样内置 `hud.mjs`、`collector.mjs`、`fence.mjs`、`src/`、`package.json` 和许可证；导入时按官方 Git 文件对象校验。未导入独立插件清单、安装器、Skill 或构建产物。 |
| AIB 归档 `archive/main-before-archive-removal-2026-11-21` (`6dc3fa4f`) | 原 HUD `0.7.0` 的 `vendor/claude-hud/aib-default-config.json` | 原样恢复简体中文紧凑预设；旧 `SessionStart` 配置写入、旧同步 Skill、claude-mem 标签、更新探测和任意命令扩展不恢复。 |

维护时用已发布的上游 tag 和对应提交替换运行文件，保留 MIT 许可证。用支持的 Node 运行渲染测试，再同步此表、README 和 CHANGELOG。AIB 启动器只调用上游渲染入口；上游提示中的 `/hud` 在内置版对应 AIB 的 `/aib:doctor`。
