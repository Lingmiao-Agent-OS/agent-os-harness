# 文档入口与状态

> 最近复核：2026-11-22。当前架构以 ADR-0005、ADR-0006 和 `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` 为准。ADR 的代码实现、尚缺实现和实机验收分别记录，完整状态见 [决策索引](decisions/README.md) 与 [实施状态](implementation-status.md)。

## 命名约定

| 类别 | 约定 |
|---|---|
| 对外产品名称 | 灵妙 Agent Harness |
| 内部代号 | 彩虹桥 |
| 技术缩写与插件命名空间 | AIB / `aib` |
| Git 仓库名称 | `lingmiao-marketplace`，作为仓库标识保留 |


## 阅读顺序

1. [当前运行协议](../plugins/lingmiao-ai-bridge/protocols/decision-tree.md)
2. [ADR-0005：Skills、Hooks 和第三方框架瘦身](decisions/0005-skill-and-hook-simplification.md)
3. [ADR-0006：AIB 原生、原型驱动的研发工作流](decisions/0006-aib-native-prototype-driven-workflow.md)
4. [总路线图](decisions/0000-harness-optimization-roadmap.md)
5. [实施状态](implementation-status.md)
6. [过程文件存储协议](../plugins/lingmiao-ai-bridge/protocols/runtime-storage.md) 与 [ADR-0009](decisions/0009-runtime-storage-and-git-hygiene.md)

## 活动文档

| 路径 | 用途 | 权威级别 |
|---|---|---|
| `docs/decisions/` | 决策、边界、取舍和验收前提 | 设计权威 |
| `docs/implementation-status.md` | 当前 main 的实现事实、证据和未完成验收 | 实施记录 |
| `docs/reviews/` | 独立代码审查和范围化验证记录 | 审查记录，不替代 CI 或真实宿主验收 |
| `docs/memory/` | Octop Memory 客户端契约和历史导入操作说明 | 运行支持材料 |
| `docs/ideas/` | 尚未进入决策或实施的提案 | 提案，不是架构依据 |

决策文件不能把“已批准”写成“已部署”，实施记录不能替代 ADR。代码、CI、真实宿主、Provider 和部署证据分别记录。

## 最新专项审计

[全部 dev-* 上游能力与运行闭环审计](reviews/dev-upstream-capability-audit-2026-11-22.md)：13 个 Skill、106 条能力、173 份固定版本来源，区分 Agent 工作流、运行脚本、Provider 缺口和真实宿主验收。

## 当前边界

- 产品发现主线为 `dev-discover → dev-prototype → dev-blueprint → dev-mvp`。
- 功能交付主线为 `dev-refine → dev-spec → dev-tasks → dev-build → dev-verify → dev-review → dev-ship`。
- `dev-debug` 和 `dev-doc` 是跨生命周期专项入口，`artifact-draw`、`artifact-ppt`、`artifact-diag` 是产物入口。
- Plane / Agent-OS 管正式 Feature、Bug 和任务状态。AIB 保存本地 checkpoint、上下文引用和 evidence。Octop Memory 保存长期经验。
- 项目过程文件统一放在当前 worktree 根的 `.aib-runtime/`，与 App 的 `.lingmiao/` 一起由 Doctor 自动维护 Git 忽略；正式设计和交付依据继续版本化，见 ADR-0009。
- Context Mode 和 image-mcp 是常驻 MCP Provider。Codebase Memory 的 `hooks/cmm` 启动器也是 Provider-owned 运行时。其他可选 Provider 由 Doctor 按需管理，Provider 自有 Hook 不计入 AIB 六个核心 Hook。

## 归档文档

旧手册、旧实施计划、旧流程分析和未采用的 Windows Shell 提案已从 main 移除。插件和仓库级历史资产完整保存在 `archive/main-before-archive-removal-2026-11-21` 分支，仅用于来源核对和回滚。该分支不参与默认 Skill、命令、Hook、路由或 Provider 发现。

## 文档变更规则

- 新的架构决定进入 `docs/decisions/`，并同步索引。
- 当前实现事实和验收结果更新 `docs/implementation-status.md`。
- 尚未批准的方向放在 `docs/ideas/`，不能写成当前能力。
- 完成的实施计划保留在归档分支，不进入活动文档树。
- 文档中的活动路径必须指向活动目录，不能以归档文件作为运行前置。
