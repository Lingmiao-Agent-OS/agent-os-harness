# 0002：整体退出 ECC 集成，收敛开发 Harness 的默认能力

| 项目 | 内容 |
|---|---|
| 决策日期 | 2026-11-20 |
| 最近复核 | 2026-11-22（Asia/Shanghai） |
| 仓库 | `ripotala2024/lingmiao-marketplace` |
| 状态 | **[PR #5](https://github.com/ripotala2024/lingmiao-marketplace/pull/5) 已合并 main，运行态清退已落地；安装升级、Claude Code/Codex 实机回归及旧数据备份未完成验收** |
| 涉及范围 | Everything Claude Code（ECC）技能、命令、规则、Agent、Hook、持续学习、同步与打包链路 |
| 实施界限 | 本 ADR 包含已经合并的 ECC 运行态清理记录；**不代表已完成本机旧数据备份、实机安装升级或跨宿主验证** |
| 相关决策 | [0001：记忆系统集中化、claude-mem 退出与历史导入](0001-centralized-project-memory.md) |

## 实施追踪（2026-11-22 复核）

[Marketplace PR #1](https://github.com/ripotala2024/lingmiao-marketplace/pull/1) 合并原始决策，[PR #5](https://github.com/ripotala2024/lingmiao-marketplace/pull/5) 合并运行态清退、Hook 注册清理、文档和防回归测试。当前 main 的 `hooks.json` 只注册六个核心事件并统一调用 `hooks/dispatch.mjs`，不再注册 ECC observer / 质量检查 / 会话 Hooks；`.claude/skills/` 无 `sync-ecc`。

后续 ADR-0005 清理已删除旧 `tests/ecc-retirement/check-files.test.mjs`、`state-inject` 和旧 guard；该测试路径只属于 PR #5 的历史证据，不能再作为当前执行命令。当前运行态边界由 `scripts/validate-aib-core.mjs`、`tests/aib-core/core.test.mjs` 和 `tests/aib-core/maintenance.test.mjs` 验证，代码验证结果集中记录在 [实施状态](../implementation-status.md)。历史内容位于 `archive/main-before-archive-removal-2026-11-21` 分支。

| 范围 | 当前结论 |
|---|---|
| ECC 运行态、同步器与默认入口退出 | 已实现并合并；当前活动目录与六事件注册可核对 |
| 项目验证责任与中央记忆归属 | 已由原生 Verify/Review/Ship 和可选 Octop Provider 承接；中央服务接入进度另见 ADR-0001 |
| 真正安装/升级后的旧缓存清退 | 尚待 Claude Code、Codex、Cursor 目标宿主验收；本地打包和缓存 fixture 不能代替实际加载结果 |
| 旧 observations / instinct / 数据库 | 未见可恢复备份、真实历史导入和回退演练的完整验收记录；不自动删除 |
| 正确率、人工介入、延迟与成本对比 | 未完成代表性任务实测，不能用文件清理或 CI 通过推断改善幅度 |

**运行态清退已完成不等于本 ADR 的迁移与实机验收全部完成。**

## 1. 背景

lingmiao-marketplace 是以 Claude Code 为主、兼容 Codex 的开发 Harness。早期引入 Everything Claude Code（ECC），用于补充通用编码知识、质量检查 Hook、会话总结、持续学习和技能同步。随着模型能力以及宿主原生工具链发展，ECC 的通用规则、逐次编辑后的自动化与学习系统已经和其他组件存在重叠，带来更多维护、执行和兼容成本。

用户于 2026-11-20 明确确认：**ECC 整体退出比继续围绕 ECC 做局部修补更实际。** 这是一项产品和架构方向的决定，实际删除仍需经过清点、迁移和验证。

此前有 ECC 同步与精简方案（历史路径 `docs/plans/done/2026-03-07-sync-ecc-*.md`、`docs/superpowers/specs/2026-05-17-sync-ecc-slim-design.md` 等）。这些材料通过 Git 历史和归档分支保留，不再作为新版本继续扩展 ECC 的依据。

## 2. 决策

1. **完全退出 ECC 作为第三方能力包的集成与分发**，而不只是关闭数个 Hook。清除其专用技能、命令、Agent、规则、Hook、运行依赖、同步器、配置项、文档入口与构建清单中的集成引用。
2. **不以 ECC 作为核心开发流程、质量管理或记忆系统的依赖**。能力必须依据职责移交给宿主原生能力、项目工具链、中央记忆或明确归属的 aib 自有机制。
3. **退出 ECC 通用开发知识默认注入**。模型已具备的大多数通用编码规则、设计模式与语言教程不再反复通过全局提示词提供；项目特有的约束、可执行专业能力及可验证的质量标准可在非 ECC 组件下独立保留。
4. **取消每次编辑后由 ECC 触发的 Format、Lint/Quality Gate、Typecheck**。改由项目本身配置的 Formatter、Linter、Typechecker、Tests、Build 与 CI，在合适任务阶段统一执行；安全/质量要求不得因移除 Hook 而降级。
5. **退出 ECC Continuous Learning V1/V2、Observer、Instinct、Evolve/Promote、ECC Session Start/End/Evaluator**。长期知识与经验按 ADR-0001 接入中央 Octop Memory；当前任务状态与交接由统一任务状态机制负责。中央服务接管及历史迁移未验收前，先备份相关数据，不删除本地历史。
6. **不是全面禁用 Hooks**。保留和强化与 ECC 无关且确有价值的确定性安全检查（如授权边界、敏感操作保护）、必要状态交接和宿主事件适配。不得将所有自动化都归类为 ECC 一并删除。
7. **Claude Code 与 Codex 使用共用的工程验证契约，但分别适配宿主事件**；不以某一宿主 Hook 的存在作为另一宿主兼容的证明。

该决策意味着**目标版本不再以 ECC 为产品能力来源**。如果后续确实需要某项 ECC 实现，应基于实际收益和许可约束另立独立方案，而不是恢复整体 ECC 插件。

## 3. 能力归属与退役清单

| ECC 当前能力 | 目标状态 | 替代/保留责任 |
|---|---|---|
| 通用编码规范、语言与架构 Patterns | 退出默认注入；ECC 原件退出分发 | 模型原生能力；项目级 `CLAUDE.md` / `AGENTS.md` 仅声明项目特有约束 |
| ECC 专业 Skills / Commands / Agents | 整体退出 ECC 分发 | 真正稀缺的专用能力经独立评审后，在其他自有技能中重新实现，不机械搬运 |
| `quality-gate.js` | 退出 ECC Hook | 项目脚本 + 统一验证入口 + CI |
| `post-edit-format.js` | 退出逐编辑 Hook | 统一格式化阶段、IDE 或提交前检查 |
| `post-edit-typecheck.js` | 退出逐编辑 Hook | 项目级/增量类型检查，在修改完成的检查阶段执行 |
| ECC `session-start.js` / `session-end.js` / `evaluate-session.js` | 退出 | 独立任务状态、交接和中央记忆 |
| ECC Continuous Learning V1/V2、Observer、Instinct | 数据保护、迁移验证后退出 | ADR-0001 中央记忆与人工审核的知识晋升机制 |
| ECC Upstream Sync、patches、锁定配置 | 退出活跃构建与同步 | 不再同步 ECC；历史设计/提交可供追溯 |

### 3.1 历史移除路径（用于防回归扫描）

下列是历史集成的清理范围，**不能当成最新 main 中仍然存在的路径**；已合并的代码清退通过文件清单和 Hook 注册检查，未来升级时仍需扫描防止恢复：

- `plugins/lingmiao-ai-bridge/hooks/hooks.json`：ECC `PostToolUse`、`SessionStart`、`Stop` 及 V2 `PreToolUse/PostToolUse` 注册。
- `plugins/lingmiao-ai-bridge/hooks/ecc/`：Quality Gate、自动格式化、类型检查、会话及评估脚本、flag wrapper 和工具库。
- `plugins/lingmiao-ai-bridge/skills/ecc-*/`、`plugins/lingmiao-ai-bridge/commands/ecc-*`、ECC 专属 agents / rules / contexts。
- `plugins/lingmiao-ai-bridge/rules/ecc/` 及基础规则中对该目录的引用。
- `.claude/skills/sync-ecc/` 与相关 sync 脚本、白名单、上游版本、补丁、测试和打包配置。
- 根及插件 README、`docs/readme/10-ecc.md`、能力导航、路由映射、安装与升级脚本。

扫描时按来源和职责逐项判断，避免仅按 `ecc` 字符串批量误删其他独立能力；历史 ADR、已完成的设计记录、Git 历史可保留作追溯。

### 3.2 与 ADR-0001 的边界

- **ECC Continuous Learning 与 claude-mem 是不同的旧子系统**：均计划退出，但清理路径分别核对。
- **中央 Octop Memory 的远程采集/召回 Hook 不是 ECC Hook**，不能被这次批量删除；需要遵守 ADR-0001 的双端联调、历史导入和切换条件。
- Codebase Memory、Context Mode、LSP、RTK 等独立能力不会因为 ECC 退役而自动退役。Superpowers、OpenSpec 与旧 Flow Guard 的后续退出另由 ADR-0005/0006 决定，当前已不作为默认运行入口；不要将这项后续决策混同于本 ADR 的 ECC 清退范围。
- lingmiao App 退出 claude-mem 的工作仍按 ADR-0001 执行。本 ADR 不授权额外删除 App 功能。

## 4. 旧实现风险（历史证据，已由运行态退出处理）

在本次审查的 `hooks.json` 中，以下六个 ECC 注册将 `run-with-flags.js` 后面的第一个参数传成脚本路径，而该包装器要求 `<hookId> <scriptRelativePath>`：

- Quality Gate、Post-edit Format、Post-edit Typecheck；
- Session Start、Session End、Session Evaluator。

参数不完整时包装器透传输入并正常退出，不调用目标脚本。因此，**不能把这些 Hook 注册存在、进程退出码为 0 当成质量与学习机制已经实际工作的证据**。

`ecc-continuous-learning-v2/hooks/observe.sh` 是独立直接注册的观察路径，需单独禁用及清理，不受上述包装器问题直接影响。

此外，编辑后自动格式化与类型检查可能引入并行写入、重复全项目扫描、错误静默跳过和 Agent 所见工作区与实际工作区不同步。目标实现应在项目验证阶段集中执行，并以真实命令退出状态与结果为准。

## 5. 实施顺序

### P0：盘点与保护

1. 从最新 main 与未合并 PR 盘点 ECC 来源、文件和所有引用，识别独立 aib 能力与第三方 ECC 内容。
2. 保存当前配置与质量验证基线；导出 V1/V2 Instinct、observations、learned skills 等历史数据，确认备份可以读取。
3. 列出项目现有 Formatter/Lint/Typecheck/Test/Build 命令，不因撤出 Hook 取消必要检查。

### P1：移除运行态与依赖

1. 从注册层撤掉 ECC 独占 Hook、Observer、会话钩子及其配置入口。
2. 清理 ECC Skills/Commands/Agents/Rules/Contexts 的分发入口、模型路由与自动注入。
3. 从构建、安装、升级、同步机制中停止引入 ECC；删除仅供 ECC 使用的依赖及补丁。
4. 所有删除均检查相对路径、映射引用、插件打包、已安装缓存及升级后的残留。

### P2：能力接管与验证

1. 提供宿主无关的项目验证入口，优先复用 `package.json`、Makefile、项目既有脚本与 CI，不强制引入新工具链。
2. 验证完成状态明确区分 **通过、失败、未执行、不适用**；不能把未运行或退出码 0 的包装器当成测试通过。
3. 验证 Claude Code 和 Codex 的常见任务、跨会话恢复、正常/失败构建与安全边界。
4. 按 ADR-0001 验证中央记忆能覆盖需要保留的 ECC 经验；确认数据迁移与回退措施后清理本地旧产物。

### P3：发布清退

1. 更新 README、技能与 Hook 目录统计、安装说明、变更日志及已安装插件升级/缓存清理说明。
2. 添加自动化检查，禁止活跃分发内容再次引用 ECC 同步器、观察 Hook、Instinct 路径与旧命令。
3. PR 中分别报告已删除、已迁移、暂留用于过渡和已验证事项，不将计划写成完成事实。

## 6. 验收条件

- 正常安装和升级后，不再安装、加载、调用或重新同步 ECC 技能、命令、规则、Agent、Hook 及专用依赖。
- 仓库运行态与打包产物不包含 ECC 独占入口；历史决策文档、Git 历史不作为残留错误。
- 编辑后不再由 ECC 异步修改代码或重复执行全项目类型检查。
- 修改后的正常任务仍能执行项目规定的格式化、静态检查、类型检查、测试和构建；失败能向 Agent 与用户明确报告。
- 保留必要的权限/安全检查，证明 ECC 清理没有误删非 ECC 的安全防护与中央记忆客户端。
- Claude Code 与 Codex 适配有各自实际验收记录，而非只完成文本映射。
- ECC 学习数据有可恢复备份；历史迁移与中央记忆替代能力有单独验证。未通过前保留安全备份，不用删除数据作为退出前提。
- 对比相同代码起点的代表性任务，观察正确率、人工介入、延迟、返工与成本；若某项能力缺失，按独立组件补齐，不回滚到完整 ECC 集成。

## 7. 风险与回退

| 风险 | 处理 |
|---|---|
| 项目质量检测随 ECC 一并消失 | 先登记项目检查命令，再移除 Hook，并补统一验证与 CI 验收 |
| ECC 学习历史丢失 | 只删除插件运行态，不自动删除用户数据；备份、导入、验证分开 |
| 自动生成/同步机制恢复 ECC | 同时清理同步器、锁定配置、构建和缓存升级路径，并设置防回归测试 |
| Claude Code / Codex 差异导致工作流中断 | 分宿主进行端到端测试，并保留独立于 ECC 的基础验证接口 |
| 中央记忆尚未准备好 | 保留历史只读备份和任务状态，按 ADR-0001 的切换门槛实施，不宣称全面迁移 |

## 8. 明确不做

- 不因删除 ECC 就删除全部第三方技能或所有 Hooks。
- 不把格式化、Lint、类型检查、测试等工程责任交给模型“自行感觉已通过”。
- 不在本 ADR 中修改 Octop Memory 的选型、契约或 lingmiao App 的 claude-mem 退出范围。
- 不以修复 ECC 六个失效 Hook 作为执行本 ADR 的前置依赖；直接规划退出路径即可。
- 不将历史观察自动转成全局规则；跨项目经验应经过来源、适用性和冲突审查。

## 9. PR #5 实施结果（历史记录）

[PR #5](https://github.com/ripotala2024/lingmiao-marketplace/pull/5) 已合并以下运行态变更：

- 移除 ECC skills、commands、rules、contexts、hooks 及 `sync-ecc`。
- 移除 `hooks.json` 中 ECC observer、质量检查与会话钩子。
- PR #5 当时的 `state-inject` 仅保留项目状态和已知失败注入；该旧 Hook 后由 ADR-0005 退役，当前使用六事件 dispatcher 和统一 handoff。
- 保留 Octop Memory、Context Mode、安全守卫和项目自身验证责任。
- 更新插件描述、安装文档、教程和能力索引。
- 增加运行态残留防回归测试。

仍需：以**实际安装/升级后的插件缓存**验证 ECC 不会复活；分别在 Claude Code 与 Codex 验证代码检查与会话接力；备份旧 observations/instinct/数据库并演练恢复。当前未找到这些项目的完整验收证据，因此**不能标记 ADR-0002 全部完成**。

---

**决策摘要：**`lingmiao-marketplace` 将**整体去除 ECC 集成**，而非长期维持精简版 ECC；模型负责推理和编码，项目工具链负责确定性验证，中央记忆负责长期经验，aib 自身只维护必要的宿主适配、能力路由、任务交接和安全边界。
