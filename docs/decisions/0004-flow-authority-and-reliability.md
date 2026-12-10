# 0004：AIB 自有流程权威与 Hooks 可靠性底座（最终实施方向）

| 属性 | 内容 |
|---|---|
| 决策日期 | 2026-11-21 |
| 最近复核 | 2026-11-22（Asia/Shanghai） |
| 状态 | **可靠性底座已合并，并已由 ADR-0005 的六事件 dispatcher、共享规则事务及 ADR-0009 存储边界承接**；历史 PR #7 与后续契约 CI 分别记录；**真实宿主、安装升级与混合版本兼容尚未验收** |
| 权威 | **本 ADR + AIB 自有代码/测试**，不依赖 OpenSpec、BMAD、Superpowers 或 gstack 的项目流程 |
| 关联 | [0003 风险与门禁](0003-adaptive-aib-rules-routing.md)、[0005 瘦身](0005-skill-and-hook-simplification.md)、[0006 原型优先工作流](0006-aib-native-prototype-driven-workflow.md)、[0007 JEV 实验](0007-event-driven-decision-layer.md) |
| 实施记录 | [当前实施状态](../implementation-status.md) |

## 2026-11-22 复核结论

- **已实现：**六事件统一 dispatcher、Claude/Codex/Cursor payload 与输出适配、用户内容保护、P0 托管区同步与失败阻断、会话隔离快照及统一项目根。当前实现位于 `plugins/lingmiao-ai-bridge/hooks/dispatch.mjs`、`hooks/lib/host-adapters.mjs`、`scripts/lib/managed-rules.mjs` 和 `scripts/lib/project-storage.mjs`。
- **已替代：**PR #7 时的 Flow Guard、`aib-base-rules-sync`、旧 workflow `SPEC` 局部流程和独立可靠性测试目录已退出活动树。其历史结果保留；现在不要求再为已退役 workflow 完成上线验收，也不将旧路径列作当前可执行命令。
- **证据：**当前核心、宿主、Doctor 和存储行为由 `tests/aib-core/` 的对应套件检查；最新合并与 CI 结果见 [实施状态](../implementation-status.md)。规则同步后续以 PR #23/#24、宿主更新以 PR #25 的实施记录为准，过程文件以 ADR-0009 为准。
- **未验收：**真实 Claude Code、Codex、Cursor 插件发现、事件采纳、安装升级、恢复和混合版本运行；Windows/macOS 及宿主安全策略仍需各自证据。Linux fixture、Node CI 和 `path.win32` 测试不代表这些宿主已通过验收。

## 一、为什么改

之前混合多个上游框架，通过 `decision-tree.md` 的 11 Phase、`aib-flow-guard` 的 Skill 调用链以及多份会话状态强行接力；这样既限制了模型的判断力，也制造了“文档写着必须，Hook 实际只在 stderr 报警”“某个旧 plan 存在即认定已准备好”的伪权威。

**最终结论：ADR-0004 不设计新研发方法论，也不替 AIB 规划每一个 Feature 的下一步；它只承担安全、事件、状态、验收证据和可验证 Hook 的技术底座。**

- **0003 决定风险治理：** P0 不变量与用户/仓库内容保护优先；P1/P2 是非阻断式默认建议；明确小任务可直做。
- **0006 决定业务工作流：** 先产品发现/原型/蓝图，再按 Feature 渐进 Refine、Spec、Tasks、Build、Verify、Review、Ship。原生流程已按 ADR-0005 和 ADR-0006 合并 main，旧 Skills 仅通过 Git 历史和 `archive/main-before-archive-removal-2026-11-21` 分支保留，不在活动安装包内。
- **0007 决定智能辅助：** JEV 只在少数关键事件做实验性结构化判断；不能替代权限、用户批准、CI 和测试证据。
- **0004 决定可靠运行：** 不依赖上游框架，也不负责创建与之竞争的业务流程状态机。

## 二、正式决策

### D1：流程无统一强制 11 Phase，不要求调用特定上游 Skill

- 不把 `BMAD → OpenSpec → Superpowers → gstack` 变成合格交付的强制调用链。
- 不默认将缺 `PRD.md`、`plan.md`、某个 Skill 调用记录升为阻断。
- PR #7 曾保留旧 `workflow` 显式 `SPEC` 的局部源文件编辑约束；后续 ADR-0005/0006 已退役该 workflow 和 Flow Guard，当前不再据此阻断或要求 `.aib.yaml` 退出。原生编辑保护依据受保护路径和规则完整性，不声称彻底限制任意 Bash/其他工具写入。
- 完成条件来自当前 Task/Feature 的权威验收契约和真实结果，测试状态必须区分 PASS、FAIL、SKIPPED、NOT_RUN、BLOCKED。

### D2：Hooks 必须遵守实际宿主事件契约

- `UserPromptSubmit` 优先读取官方 `prompt`，兼容旧适配器 `user_prompt` / `content`，但绝不将事件原始 JSON 当自然语言路由；不在日志记录敏感正文。
- 非阻断警告应通过宿主支持的结构化响应（如 `PreToolUse.hookSpecificOutput.additionalContext`）传达；`stderr + exit 0` 不能当作“模型已看到”。
- `permissionDecision: deny` 只用于明确、可解释且已经选择的局部检查；可靠性错误不得擅自转成“批准权限”。
- 安装/升级后检查 JSON、注册事件、matcher、脚本路径、重复 Hook 和已退出模块是否复活。Claude Code、Codex 分别做真实宿主验证，不假设事件字段完全一致。

### D3：Hook 不得覆盖用户规则或手写状态

- `CURRENT_STATE.md`、手写的未决决策、原型基线和 Feature Spec 为用户/业务层维护内容；Stop Hook 禁止根据时间阈值覆盖为占位文本。
- 非权威运行快照写到独立、被 gitignore 的 `.aib-runtime/stop-snapshots/<sessionId>.json`，按会话隔离、幂等/限频、原子文件替换；缺会话 ID 不使用共享 `default.json`。
- 当前规则事务位于 `scripts/lib/managed-rules.mjs`，替代已退役的 `aib-base-rules-sync`。SessionStart 可以同步唯一 AIB 托管区块或空规则载体；保留区块外用户内容，使用私有备份、锁、正文 hash 校验和原子替换。宿主配置目录由适配器解析，包括 `CLAUDE_CONFIG_DIR` / `CODEX_HOME`。
- 非空且没有可确认 AIB 归属的内容、歧义 marker 或不安全路径不得自动覆盖，转交 Doctor 受控处理；规则同步未完成时按原生事件返回阻断。不能以“检测到污染”为由自动全文件覆盖。
- 非权威过程文件统一遵循 [ADR-0009](0009-runtime-storage-and-git-hygiene.md) 和 [存储协议](../../plugins/lingmiao-ai-bridge/protocols/runtime-storage.md)；Doctor 默认维护忽略规则，`--read-only` 保留纯诊断，旧状态迁移不覆盖源或冲突目标。

### D4：真实证据优先于自然语言“流程已完成”

- 语法/注册检查由 CI 完成；关键行为由 Node 内置测试运行 Hook、检查 stdout JSON、文件内容、退出码和隔离状态，而不是只比较文档。
- QA 由浏览器工具和实际环境产生证据；不因存在某个 `qa.md` 或模型说“已检查”就自动判为通过。
- ADR-0006 的 Feature/Task/Review 契约已进入原生 Skill 和校验器；正式状态仍由 Plane / Agent-OS 管理，不实现第二个 Project/Plane 任务总控。

### D5：无 OpenSpec 依赖

`openspec/changes/aib-flow-authority/{proposal,design}.md` 是此前讨论过的**历史候选方案路径，已不在当前 main**，其“缺 PRD/plan 统一 deny、引入 11 Phase 权威状态机”与 0003、0006 不一致，**明确不作为实施依据**。本 ADR 直接由 `docs/decisions` 维护原因/决策，当前实施与验收分别记录在 `docs/implementation-status.md`、`docs/acceptance/`。OpenSpec 是可选的专业规格管理工具，不是 ADR 的上层权威。

## 三、实施边界与阶段

| 顺序 | 工作项 | 状态与验证 |
|---|---|---|
| P0 | 修复路由 payload、Stop 状态覆盖、规则同步、重复 SessionStart | **已实现并合并**；PR #7 首批修复后由六事件 dispatcher 和共享规则事务承接，实机验收待做 |
| P1 | 清除默认跨框架 Skill 调用链警告，使用原生结构化输出 | **已实现并合并**；PR #7 的旧 workflow 兼容随后由 ADR-0005 正式退役，不再列作当前回归门槛 |
| P2 | Node 契约测试与 GitHub Actions CI | **已实现**；历史 [Actions #44797327950](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44797327950) 仅证明 PR #7 的 13 + 7 项范围。当前入口改为 `tests/aib-core/`，后续矩阵结果见实施状态 |
| P3 | Claude Code / Codex / Cursor 安装、升级、权限/路径与交互真机回归 | 尚未完成，不能误写为“已上线” |
| 后续共享层 | 统一事件、规则和状态读写，按 0006/0009 的需求接入 | 六事件适配、共享规则事务与项目存储解析器已实现；不新增第二套任务注册表。0007 的 JEV 仍是单独实验 |

**优先级是修复已核实的危险写操作和静默失败，不是扩展旧流程。**

## 四、可重复验收

```bash
node scripts/validate-aib-core.mjs
node --test tests/aib-core/core.test.mjs tests/aib-core/host-adapters.test.mjs tests/aib-core/doctor.test.mjs tests/aib-core/project-storage.test.mjs tests/aib-core/runtime-hygiene.test.mjs
```

关键断言：读取标准 `prompt` 且不输出正文、非空未托管规则不被自动覆盖、marker 更新只改托管部分、Stop 不覆盖用户状态、六个事件各注册一次、三宿主使用各自原生响应、规则完整性或保护检查失败时保持阻断、从子目录启动仍使用正确项目根。旧 `tests/harness-reliability/` 和 `aib-base-rules-sync/__tests__/` 只保留为历史测试依据，已不能从当前 main 执行。

上述测试为沙箱/CLI 契约验证；在 Windows/macOS/Claude Code/Codex 上的真实插件加载、ContextMode 兼容、安装升级与运行日志仍需另行验收，不得用 CI 全绿替代实机证据。

## 五、回退原则

- 上游集成发生不兼容：只回退对应 Hook 适配器，不恢复无差别全局硬拒绝，也不重新允许自动覆盖用户文件。
- 正式发布后如发现状态遗失：优先停用 Stop 快照、核对其他写入者；绝不通过抹掉用户 `CURRENT_STATE.md` 解决。
- 任何关键安全权限必须由宿主原生策略/执行环境落实，流程建议 Hook 不声称是完整安全隔离。
- ADR-0007 的 JEV 不可用时直接回到主 Agent + 0004 确定性机制，不能因网络失败放开 P0 边界。

## 六、实际状态记录

2026-11-21 历史记录：第一批可靠性修复通过 [PR #7](https://github.com/ripotala2024/lingmiao-marketplace/pull/7) **合并至 main**（`0c296867a2c0597fff7b952639a194109809618c`），[最终 Actions #44797327950](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44797327950) Node 20/22 两组均成功，各通过 13 项新契约测试和 7 项旧规则同步工具测试。当时修复包括标准 `prompt` 解析、AIB 托管块保护、Stop 独立快照、Flow Guard 结构化上下文、重复 SessionStart 清理与 `aib:draw` 路由修复；这些旧入口和测试名称不代表当前安装包仍然提供它们。

2026-11-22 复核：可靠性责任已由当前 dispatcher、宿主适配器、共享规则事务和项目存储模块承接。**尚无 Windows/macOS Claude Code、Codex、Cursor 的完整真实安装/升级和业务回归验收证据；不可把 CI 通过写为正式部署、全宿主兼容或 JEV 实验完成。**
