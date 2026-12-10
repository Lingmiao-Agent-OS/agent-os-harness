# 0009：过程文件存储统一与 Doctor Git 忽略维护

| 属性 | 内容 |
|---|---|
| 决策日期 | 2026-11-22 |
| 最近复核 | 2026-11-22 |
| 决策依据 | 用户要求重构后统一过程文件，Doctor 自动发现并写 Git 忽略规则，包含灵妙 App 的 `.lingmiao` |
| 状态 | [PR #29](https://github.com/ripotala2024/lingmiao-marketplace/pull/29) 已合并 main，Node 核心与 Context Mode CI 矩阵通过；真实宿主验收另列，不等同于用户电脑已升级 |
| 运行协议 | [runtime-storage.md](../../plugins/lingmiao-ai-bridge/protocols/runtime-storage.md) |
| 关联 | ADR-0004、ADR-0005、ADR-0006 |

## 问题与事实

核对 `99c06a28463ca45c2b535359c260d83ca608ccc4` 后确认：

1. Hook、handoff、browser 主要写 `.aib-runtime`，但从事件 cwd、命令 cwd、Git 顶层分别取根，在子目录执行会分散产物。visual companion 也存在无参数时落 `/tmp` 的另一套默认位置。
2. 最新活动 Hook 不写 `.superpowers/state/CURRENT_STATE.md`。这是旧工作流路径；旧目录还包含曾需团队共享的 `KNOWN_FAILURES.md`，不能整体当成可删除缓存。
3. 验收/Review 原始记录默认在 `.aib-runtime`，调试截图和 trace 却默认进入 `docs/bugs/<slug>/evidence/`，正式记录和本机原始输出边界不一致。
4. 仓库忽略了 `.aib-runtime`，但 Doctor 不会给使用 Harness 的业务仓库补规则。`.lingmiao` 仅部分忽略，仓库仍跟踪 `.lingmiao/config.toml`。

## 决策

### 统一项目根和运行根

共享解析器按显式 `AIB_PROJECT_ROOT`、当前 Git worktree 根、非 Git cwd 的顺序确定项目根。新的 AIB 项目过程文件统一在 `.aib-runtime/`；各 linked worktree 独立，不能共用主 worktree 状态。视觉伴侣默认也采用此根。

可选本机摘要使用 `.aib-runtime/state/CURRENT_STATE.md`。Hook 仍不得覆盖该文件、项目自定义状态或业务文档；机器恢复继续以 checkpoint 和证据引用为主，不要求同时维护两套状态。

### 运行数据和正式成果分开保存

本机检查点、交接、浏览器记录、临时视觉页、原始测试/调试/Review 输出不入 Git；Feature Spec、Tasks DAG、Bug Record、原型、决策和正式交付依据继续版本化。正式验收及 Review 结论必须能被下一位协作者访问，不能只引用被忽略的本机路径。

`.lingmiao/` 全目录遵循本机数据忽略政策，继续由 App 拥有；此次不改变 App 的写入实现。用户级规则备份、Octop/Context Mode/CMM/Playwright 缓存保留宿主或 Provider 既有目录。

### Doctor 默认维护忽略规则

普通诊断自动维护 Git 根 `.gitignore` 的 AIB 托管块，报告真实修改；提供 `--read-only` 供纯诊断或 CI 使用。此自动修复仅限明确的本机数据规则，组件安装、权限、凭据和规则迁移保持原有边界。

保留用户既有规则和换行风格，校验实际 Git 忽略语义。已跟踪本机文件单独报告，不在用户项目自动取消跟踪或提交。本仓库在此次明确清理中取消跟踪 `.lingmiao/config.toml`，保留本机副本。

### 兼容迁移可回看

旧 `CURRENT_STATE` 复制到新本机摘要，旧 handoff 复制到 `handoff/legacy/`。保留源、同内容幂等、目标冲突不覆盖、不跨 worktree 猜测共享状态。旧长期知识和项目根自定义 `CURRENT_STATE.md` 不自动移动或隐藏。

## 验收要求

- Git 子目录、linked worktree、显式子项目和非 Git 项目解析正确；Hook 相对工具路径保护不因存储根改变而失效。
- Doctor 首次写入、重复幂等、只读模式、CRLF、已跟踪文件、否定规则、符号链接、冲突标记、并发及非 Git 场景均有行为验证。
- 旧状态复制保留源，目标冲突不覆盖，知识文档保留可见；恢复流程可引用导入内容但不把它当正式状态。
- 视觉伴侣启动与停止不另建旧目录，不删除会话产物。
- 原有六事件 Hook、安装包入口、Doctor 组件维护和路由契约回归通过；真实 Claude Code、Codex、Cursor 验收单列。

## 回退

共享路径修改回退时保留已生成数据。Doctor 只修改自有忽略区块；禁用自动维护可用 `--read-only`。迁移不删除来源，因此不用恢复被覆盖的旧文件。不得通过恢复旧 Superpowers 状态写入器解决路径兼容问题。


## 2026-11-22 全量复核

**仓库实现与自动化验证已完成，真实宿主迁移验收单列。** [PR #29](https://github.com/ripotala2024/lingmiao-marketplace/pull/29) 的共享根解析、Doctor Git 忽略维护、保留源的旧资料迁移及视觉伴侣持久化已进入 main；实现提交的 [CI run 44984427546](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44984427546) 通过，后续文档同步提交的 [CI run 44984737156](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44984737156) 同样通过。最新集成提交的验证以[实施状态](../implementation-status.md)为准。

代码和测试边界如下：

- `scripts/lib/project-storage.mjs` 统一 Git worktree 根、显式子项目和非 Git cwd；`project-storage.test.mjs` 覆盖子目录、linked worktree、Git 环境变量污染、路径和视觉伴侣文件保护。
- `scripts/lib/runtime-hygiene.mjs` 与 Doctor 管理精确忽略规则和迁移；`runtime-hygiene.test.mjs` 覆盖默认写入、幂等、只读、否定规则、已跟踪文件、CRLF、并发、符号链接和保留源迁移。
- Hook、handoff、browser 和视觉伴侣使用同一运行根；新增宿主更新 marker 也遵循该路径和 Git 边界，不恢复 `.superpowers` 状态写入。
- `.lingmiao/` 的归属和写入仍由 App 管理；本次只统一 Git 策略，没有修改 App 的存储代码。取消本仓库索引跟踪不代表其他 checkout 的本机文件已自动迁移。
- 旧 handoff 的复制和引用已经实现。宿主日志恢复只读扫描原始 JSONL/等价日志，候选、解析摘要、异常计数和下一步指针写入当前 worktree 的 `.aib-runtime/handoff/` 与 `checkpoint.json`；项目/worktree 不匹配的候选不会自动选择，用户摘要、正式任务状态和原始日志不被覆盖。

尚待 macOS/Windows、Claude Code/Codex/Cursor 真实升级、旧资料迁移和用户工作区回归。项目自定义状态、长期知识和正式交付依据仍按原决策边界保存，不扩大自动迁移范围。

## 2026-11-22 dev-* 上游运行能力专项复核

本轮保持本 ADR 已批准的权威和存储边界，补齐可执行能力而不恢复旧流程入口。13 个 dev-* 逐项对照 173 份固定上游实现，形成 106 行能力矩阵；`adopted` 对应历史 `absorbed`，新增 `replaced / not-applicable / missing` 明确区分替代、不适用与实现缺口。来源、处置、代码与测试证据见[专项审计](../reviews/dev-upstream-capability-audit-2026-11-22.md)。

研究证据与视觉恢复、Feature/Blueprint/Task/Bug/Evidence/Review/Delivery 机器契约已补齐关键阻断与正负测试；研究数据位于当前 worktree 的 `.aib-runtime/discovery/`，视觉过程仍在 `.aib-runtime/brainstorm/`，正式合同与交付依据留在既有项目路径。只读 frontier 和校验器不接管正式任务状态。

核心/来源/安装包/路由与本地行为测试分别记录；来源 registry 的结构 PASS 不证明执行，所有真实三宿主验收维持 `NOT_RUN`。6 条 P2 能力缺口仍是缺实现，不归并为验收待办。当前不能宣称完整无人值守闭环或全部上游行为已等价吸收；精确验证结果见[实施状态](../implementation-status.md)及专项审计。
