# lingmiao-ai-bridge

AIB 是面向 Claude Code、Codex 和 Cursor 的原生研发协作插件。当前默认架构由 ADR-0005、ADR-0006 和 `protocols/decision-tree.md` 定义。

## 默认入口

- `/aib:go` 统一路由和状态感知菜单
- `/aib:handoff [--recover]` 统一交接与恢复
- `/aib:doctor` 诊断、修复、升级、恢复和可选组件管理

研发入口包括 `dev-discover`、`dev-prototype`、`dev-blueprint`、`dev-mvp`、`dev-refine`、`dev-spec`、`dev-tasks`、`dev-build`、`dev-verify`、`dev-review`、`dev-ship`、`dev-debug`、`dev-doc`，以及 `artifact-draw`、`artifact-ppt`、`artifact-diag`。CNB 平台入口为 `cnb-migrate`、`cnb-pr`、`cnb-setup`，其中流水线和 NPC 由 `cnb-setup` 按模式提供。

员工使用自然语言即可进入 `/aib:go`，不需要记住内部 Skill 名称。旧流程和旧三体系入口不在默认菜单中，兼容别名仅用于迁移诊断。

## 安装包源码组织

- `skills/<skill>/scripts/`（或该技能已采用的 `runtime/`）：技能私有实现、私有 Schema、参考资料和资源。
- `contracts/<domain>/`：跨技能共享的正式契约、Schema 与校验器；`contracts/lib/` 只存无领域依赖的通用契约工具。
- `providers/<provider>/`：外部能力适配和 Provider 生命周期实现，由 Doctor 统一管理。
- `scripts/`：全局 Doctor、Handoff、浏览器 bootstrap、上游审计；`scripts/lib/`：宿主维护和共享基础工具，不堆放领域脚本。

活动路径以 `config/aib-routes.json`、`config/aib-contracts.json` 和 `config/upstream-capabilities.json` 为准。插件源码分层不改变用户项目的正式文档路径或 `.aib-runtime/`。旧内部路径对照见仓库 ADR-0020。

## 手动仓库维护

[`/aib:repo-sync --check`](skills/repo-sync/SKILL.md) 预览当前 Git 工作区的 GitHub / CNB `main` 和开放 PR。运行 `/aib:repo-sync` 可在分别确认后合并指定 GitHub PR、快进本地并同步到另一端；CNB PR 由用户手动合并。此入口不挂 Hook、不进入 `/aib:go` 默认路由或发版流程。

## 历史资产

旧 Skill、命令、Hook、第三方运行时、可选 Provider 副本、旧上游目录和同步维护材料已从 main 删除。完整快照保存在 `archive/main-before-archive-removal-2026-11-21` 分支，仅用于整体验收、来源核对和回滚，不属于插件发现入口或默认注册。

## Hook 底座

Claude Code 的插件注册固定为六个事件，每个事件只调用 `hooks/dispatch.mjs`。Codex 和 Cursor 使用宿主适配文件，共享同一分派逻辑。

当前活动 Hook 根目录只保留 `dispatch.mjs`、三份宿主注册文件、共享宿主适配库 `lib/`、Codebase Memory 的 `cmm` 启动器和只读维护工具 `skill-metadata-guard`。其余旧 Hook 已移出活动运行态。独立 metadata 白名单已移除，检查以原生路由注册表为准。

Hook 只做本地状态发现、P0 检查、机械 checkpoint 和交接提示，不覆盖用户规则、`CURRENT_STATE.md`、Feature Spec 或正式 Plane / Agent-OS 状态。

## 规则和状态

用户级 P0 规则由 AIB 在每次 SessionStart 自动以 marker 区块同步，检查实际正文 hash。唯一的 AIB 托管区块和空的规则载体会自动原子更新，写入使用私有区块备份、独占锁和原子替换，并保留区块外的内容。非空的非 AIB 规则、歧义标记和第三方内容仍由 Doctor 的确认流程处理。`--scope` 只用于恢复，误用会在写入前拒绝。

项目级 P1/P2 规则可按项目调整。AIB 只保存 checkpoint、Feature/Bug/项目上下文引用、Git commit 和验收 evidence。Plane / Agent-OS 管正式任务状态，Octop Memory 管长期经验。

## Provider 和可选组件

Octop Memory 适配器位于 `providers/octop-memory/`，由 AIB/operations 负责长期记忆，默认不注册为六事件 Hook。其 Codex 安装器只修改可确认归属的 AIB 条目，保留第三方 TOML 内容；不支持的布局、符号链接和并发变更在写入前阻断。

Context Mode 是常驻首选上下文 MCP Provider，以嵌入模式启动，不注册独立插件、不改用户 settings、不在启动时安装依赖。依赖版本和完整 lockfile 固定，由 Doctor 明确安装或修复。OCR 是按需 Review Provider，Doctor 安装固定官方 release，核对 SHA-256 并实际验证 delegation 后才激活私有可执行文件。image-mcp 是 `artifact-draw` 的常驻图像 MCP Provider，可显式检查认证握手而不生成图片。

**Claude HUD 0.15.0** 内置于 AIB 发行包，无需安装独立 Claude HUD 插件。Claude Code CLI 原生 `statusLine` 调用它来显示模型、上下文用量和会话信息；Codex 和 Cursor 不注册状态栏。首次启用或从 AIB 2.x 迁移时，使用 `/aib:doctor` 预览并确认绑定。需要 Node.js **22.18+**；这项要求只针对 HUD，不提高 AIB 核心的 Node 版本。现有第三方状态栏和已保存的 HUD 偏好保持不变，之后 HUD 跟随 AIB 升级。[启用、回滚与上游来源](components/claude-hud/README.md)。

RTK、Caveman 和其他候选组件仍保留登记。尚未实现的安装、切换、移除或健康适配保留内部 operation status，但对外 verificationStatus 只使用 `PASS`、`FAIL`、`SKIPPED`、`NOT_RUN`、`BLOCKED`，不以计划台账宣称可用。JSON 配置互斥检查会处理显式禁用和覆盖；未解析的 Codex TOML、宿主启用状态和真实服务状态单列 `NOT_RUN`。TokenEconomizer 只吸收机制，不作为 AIB 核心 Hook。

## 安装包内的运行入口

Doctor、handoff 和 Review 校验器均随插件发布，可从项目目录运行：

```sh
node "<installed-plugin-root>/scripts/doctor.mjs" --diagnose --json
node "<installed-plugin-root>/scripts/doctor.mjs" --component=context-mode --install --confirm --json
node "<installed-plugin-root>/scripts/doctor.mjs" --component=ocr --install --confirm --json
node "<installed-plugin-root>/scripts/doctor.mjs" --component=cnb-cli --check --probe --json
node "<installed-plugin-root>/scripts/doctor.mjs" --component=cnb-cli --install --confirm --json
node "<installed-plugin-root>/scripts/bootstrap-browser.mjs" --confirm --json
node "<installed-plugin-root>/scripts/handoff.mjs" --recover
```

将 `<installed-plugin-root>` 替换为宿主提供的实际安装目录。Context Mode 要求 Node **22.5.0 或以上**和可用的 npm/native SQLite 构建环境；OCR delegation 安装探针要求 Git **2.41 或以上**。Doctor 默认诊断会维护项目的本机运行文件忽略规则；严格只读诊断使用 `--diagnose --read-only`。没有 `--confirm` 的普通安装命令只返回计划。

宿主原生 manifest、MCP 字段、Cursor 会话规则和 Codex 启动项目目录的具体行为见 [宿主适配说明](protocols/host-adapters.md)。Context Mode 的固定依赖、源码补丁和安装恢复边界见 [嵌入分发说明](mcp/context-mode/AIB-EMBEDDED.md)。

## 验证

```bash
node scripts/validate-aib-core.mjs
node --test tests/aib-core/*.test.mjs
node scripts/doctor.mjs --json
node scripts/handoff.mjs --recover
```

Context Mode 依赖安装后可执行 `AIB_CONTEXT_MODE_INTEGRATION=1 node --test tests/aib-core/context-mode.test.mjs`，验证真实 MCP 调用。宿主安装、升级、混合版本和真实 Claude Code/Codex/Cursor 行为仍需在目标机器完成验收。当前证据见 [实施状态](../../docs/implementation-status.md)。


## Review gate

Feature delivery uses dev-build → dev-verify → dev-review → dev-ship. Build and Verify provide local and objective evidence without repeating a full repository Review. dev-review records fixed scope, Provider, findings, disposition and evidence in a Review Record. OCR is a Doctor-managed optional Provider with delegation mode preferred. Manual and host Review are valid fallbacks. Results are PASS or explicit WAIVED for shipping, with incremental re-review linked to the previous record and limited to the new diff.

`contracts/review/validate-review.mjs` checks the bundled schema, exact candidate SHA,
coverage, disposition, waiver expiry and the incremental record chain. Incremental
reviews cover the complete range since the previous reviewed revision. Previous
findings must be carried into the current record or explicitly resolved with
verification evidence for the new revision; an omitted finding is not resolved.
