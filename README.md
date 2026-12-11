# 灵妙 Agent Harness

灵妙 Agent Harness（内部代号为彩虹桥，技术缩写为 AIB）提供 AIB 原生研发协作插件和智能体工程能力。当前运行态以 ADR-0005、ADR-0006 和 `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` 为准。AIB 负责研发协作底座、路由、上下文证据和 Provider 边界，Plane / Agent-OS 负责正式任务状态。

## 命名约定

| 类别 | 约定 |
|---|---|
| 对外产品名称 | 灵妙 Agent Harness |
| 内部代号 | 彩虹桥 |
| 技术缩写与插件命名空间 | AIB / `aib` |
| Git 仓库名称 | `agent-os-harness` |


## 快速开始

### 安装灵妙 Agent Harness
插件市场已公开，可通过 HTTPS 匿名获取。

**Claude Code**

在 Claude Code 会话中依次运行以下命令。

```bash
/plugin marketplace add https://github.com/Lingmiao-Agent-OS/agent-os-harness.git
/plugin install aib@lingmiaoai
```

**Codex**

在终端中运行以下命令。

```bash
codex plugin marketplace add https://github.com/Lingmiao-Agent-OS/agent-os-harness.git
codex plugin add aib@lingmiaoai
```

### 使用统一入口

```text
/aib:go
/aib:handoff
/aib:handoff --recover
/aib:doctor
```

`aib:go` 根据当前项目、Feature、Bug、MVP、文档和会话状态给出下一步菜单。交接、恢复、诊断、修复、升级和可选组件管理分别由对应入口处理。

规则与提示词由 AIB 在每次 `SessionStart` 自动同步。自动同步只更新可确认归 AIB 托管的 P0 区块或空规则载体，保留区块外内容并生成备份。规则归属不明确、发现第三方内容或同步失败时，当前会话会阻断 prompt 和工具调用并返回修复入口，避免继续使用旧规则。宿主插件包的自动更新仍由宿主或 Agent-OS 受管配置负责，Claude 的受管环境应设置 `extraKnownMarketplaces.lingmiaoai.autoUpdate=true`。

## 过程文件与 Git

项目本机过程文件统一进入当前 Git worktree 根的 `.aib-runtime/`：包括 checkpoint、交接、快照、临时视觉页和原始验收/Review 输出。可选本机摘要使用 `.aib-runtime/state/CURRENT_STATE.md`；Hook 不覆盖该摘要或项目自定义状态。显式 `AIB_PROJECT_ROOT` 可指定子项目，普通子目录启动不会另建一份运行目录。

`/aib:doctor` 默认自动维护项目 `.gitignore`，保护 `.aib-runtime/`、灵妙 App 的 `.lingmiao/` 及本地 Octop 配置；纯诊断可使用 `--read-only`。已被 Git 跟踪的文件会单独列出，Doctor 不自动取消跟踪或提交。旧 Superpowers 状态可通过 Doctor 迁移，保留来源、冲突不覆盖。

Feature Spec、任务 DAG、Bug Record、原型和正式交付结论继续按项目约定保存。完整目录与迁移规则见 [过程文件存储协议](plugins/lingmiao-ai-bridge/protocols/runtime-storage.md)。

## 默认能力

AIB 随插件提供 21 个原生 Skill。仓库维护技能仅手动调用，不进入默认研发路由。

- 研发主链：`dev-discover`、`dev-prototype`、`dev-blueprint`、`dev-mvp`、`dev-refine`、`dev-spec`、`dev-tasks`、`dev-build`、`dev-verify`、`dev-ship`
- `dev-discover` 提供 `brainstorm` 模式。概念问题通过宿主 `AskUserQuestion` 弹出 2–4 个选项、推荐项和 `Other` 自由输入，视觉问题按需打开 AIB visual companion，再把批准的视觉方向交给 `dev-prototype`。
- 跨生命周期：`dev-debug`、`dev-doc`、`dev-review`
- 产物能力：`artifact-draw`、`artifact-ppt`、`artifact-diag`
- CNB 平台能力：`cnb-migrate`、`cnb-pr`、`cnb-setup`。流水线和 NPC 作为 `cnb-setup` 的内部模式。

交付链固定为 `dev-build → dev-verify → dev-review → dev-ship`。Build 和 Verify 提供实现与客观验证证据，不重复完整仓库 Review。Review Record 记录范围、Provider、发现、处置和复审关系。Review 结果为 PASS 或带原因、审批人、时间和范围的显式 WAIVED 时才可进入 Ship。

## Provider 边界

- Codebase Memory 是默认代码智能 Provider，保留 `hooks/cmm` 的 Provider-owned 启动器，不计入 AIB 六个核心 Hook。
- Context Mode 是常驻首选上下文 MCP Provider。
- image-mcp 是 `artifact-draw` 的常驻图像 MCP Provider。
- RTK、Caveman、Graphify、Context7、DeepWiki、TAS、UUPM、Jeecg、Lark 和 OCR Review Provider 由 Doctor 按需管理。
- TokenEconomizer 只吸收机制，不作为核心 Hook 或默认安装项。
- Octop Memory 适配器位于 `providers/octop-memory/`，按显式 Provider 归属运行，不计入 AIB 六个核心 Hook。

## 归档边界

旧 Skill、命令、Hook、第三方运行时、可选 Provider 副本、旧同步维护脚本和旧流程文档均已从 main 移除。完整快照保存在 `archive/main-before-archive-removal-2026-11-21` 分支，仅用于来源核对和回滚。

## 仓库维护

- [`/aib:repo-sync`](plugins/lingmiao-ai-bridge/skills/repo-sync/SKILL.md) 从当前 Git 工作区识别 GitHub 和 CNB 远端，清点两端开放 PR，并在确认后双向快进 `main`。用 `/aib:repo-sync --check` 只看 PR 和同步计划。GitHub PR 可在绑定审批 SHA 后代为合并；CNB PR 仅清点和核验，由用户手动合并。候选不唯一时用 `--github <别名>` 或 `--cnb <别名>` 指定；生产别名 `deploy`、`prod`、`production` 默认排除。

## 文档与验证

文档入口见 [docs/README.md](docs/README.md)。决策索引见 [docs/decisions/README.md](docs/decisions/README.md)。当前实现事实见 [docs/implementation-status.md](docs/implementation-status.md)。

```bash
node scripts/validate-aib-core.mjs
node --test tests/aib-core/core.test.mjs
node scripts/doctor.mjs --json
node scripts/handoff.mjs --recover
```

## 仓库信息

- 仓库地址：https://github.com/Lingmiao-Agent-OS/agent-os-harness.git
- 维护者：陈鸿斌 (chb@yundingyun.com)
- 版本：3.0.4

## 许可证

MIT
