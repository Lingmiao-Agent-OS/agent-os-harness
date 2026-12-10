# 当前实施状态

> 最近复核：2026-11-28。本文记录已合并事实与对应验证证据，不替代 ADR 或运行协议。PR #66–#81 的已合并范围见下文；当前主干已发布 AIB v3.0.4。真实宿主与端到端验收仍单列。

## 2026-11-28 跨仓 Harness D01–D13 收口（ADR-0023，PR #76–#81 已合并）

- **H0 / PR #76** 建立跨仓基线，冻结 APP、CloudCLI、Harness 的职责边界，更新 D01–D13 映射和决策索引。
- **H1 / PR #77** 稳定 Doctor 的机器可读结果，统一 `schemaVersion`、`verificationStatus` 和恢复/安装诊断分支。
- **H1 / PR #78** 增加 `aib/status/v1` 只读状态投影，绑定版本、能力、操作、事件、诊断、验收引用和 canonical digest。
- **H3 / PR #79** 增加 Harness 自有组件的生命周期回执，覆盖 Preview/Stable、升级、恢复、回退、并发和证据绑定。APP 管理的 Claude Code/Codex 安装更新、CloudCLI 官方服务/运行时/会话不纳入 Harness 执行器。
- **H2 / PR #80** 增加 `aib/host-adapter/v1` 只读 Host Adapter 观察契约和构建器，未证明的宿主能力保持 `NOT_RUN`/`BLOCKED`。
- **H4 / PR #81** 增加 `aib/core-scenarios/v1`，把 Doctor 生命周期、组件升级回退、中断恢复、Host Adapter、事件/版本/证据链和职责边界纳入 Verify、Review、Ship 的核心场景门禁。核心场景要求真实宿主证据，Fixture、静态检查和 CI 结果不能替代真实验收。

上述 PR 已合入当前主干。主干 Actions 运行 `46091062043`、`46091328663` 在 runner 初始化阶段失败，四个矩阵任务均没有步骤日志，代码层验证不能据此判定失败或通过，待 runner 恢复后重跑。Claude/Codex/Cursor、APP、CloudCLI、跨设备恢复和真实升级/回退仍为独立的 `NOT_RUN` 或 `BLOCKED` 证据活动。
## 2026-11-27 作用域化会话恢复（ADR-0021，PR #72 已合并）

- `/aib:handoff --recover --list` 只读列候选；显式 `--host`、`--session`、`--log` 绑定选择，支持 Claude 与 Codex rollout 头及兼容 JSONL fixture，拒绝未确认项目、混合会话歧义、截断及来源变化。
- 保留执行 checkpoint 原字节，空 checkpoint 才初始化 `review-required` 指针；检查当前 worktree/HEAD/branch/session 与原指针，正式任务和 evidence 仍由 owning Skill 复检。报告用完整来源 SHA-256、作用域与目的做幂等复用，校验保留报告及索引写锁。
- 解析/脱敏及恢复回归与实际宿主、Cursor 原生数据库、云端跨设备恢复验收分离；主干实现以当前发布候选为准，真实宿主和跨设备恢复仍为 NOT_RUN。

## 2026-11-27 插件脚本归属治理（ADR-0020，PR #71 已合并）

技能私有脚本下沉到各技能目录，跨技能正式契约及 Schema 按域集中到 `contracts/`，Provider 实现归 `providers/`，公共 `scripts/` 仅保留全局命令与基础模块。旧内部路径对照见 [ADR-0020](decisions/0020-plugin-script-ownership.md)。本轮迁移 31 个脚本、12 个原字节 Schema，提取共享 Schema、canonical digest 和 Git worktree 基础函数；行为与版本不变。全量 CI 和真实宿主升级分别记录。

## 2026-11-27 Doctor 宿主维护收口（ADR-0019，PR #70 已合并）

本轮针对 Doctor 当前最明确的实现缺口补齐最小闭环：

- 新增 `--reset-settings` 与 `--reset-hooks`，保留 `--repair-hooks` 兼容别名；只处理可证明归 AIB 的 settings/Hooks 内容，第三方内容和未知结构保持保护。
- 写操作先返回作用域、脱敏 diff、保留项和重启要求，确认后写入私有 0600 备份，使用前后 SHA-256 做并发保护，原子替换并复诊。
- 新增 `--restore-settings` / `--restore-hooks --backup-id=<id>`，并发编辑或目标不匹配时阻断；不修改插件自身 `hooks/hooks.json`。
- `--probe` 才启动一次 Context Mode，验证 initialize、initialized、tools/list 与干净退出；默认诊断不启动 Provider，连接关闭保留为失败事实。

代码已合并到 main；真实 Claude/Codex/Cursor 宿主写入、MCP 信任和 Provider 冷启动仍为 NOT_RUN。Graphify、Context7、DeepWiki、TAS、UUPM、Jeecg、Lark、RTK/Caveman 切换等未验证生命周期不在本轮扩建范围。

## 2026-11-27 aib:go 前门路由收口（ADR-0018，PR #69 已合并）

本轮将统一入口的状态信号和菜单分流对齐到最新主干能力：

- 保持 `aib:go` 只读、只路由、单一入口和三条 `.aib-runtime` 状态索引；Feature、Task、Bug、Evidence、Review、交付记录不会被路由器扫描。
- 补齐作用域化 signal vocabulary。缺失/无效信号回退请求或菜单，过期上下文转 `dev-doc context`，未限定范围的信号不触发仓库扫描。
- “测试、验收或发布”按状态分流为：缺验证证据 → `dev-verify`；有证据但缺当前 Review → `dev-review`；Review 为 PASS 或批准的 WAIVED → `dev-ship`。
- 在路由注册表中补齐 `dev-doc/v2` 的 context、文档影响和候选审计脚本/schema，并增加前门静态回归测试。

本轮修改已合并到 main；CI、三宿主真实交互、项目级端到端路由验收仍需以对应候选和实机证据为准。

## 2026-11-26 dev-debug / dev-doc / artifact-draw 已合并

### dev-debug（PR #66，ADR-0015）

PR #66 已合并到 main。Bug v2 的 source/fix/candidate 绑定、红绿回归、有限修复尝试、三次失败后的架构复审、当前候选 Verify/Review/Ship 绑定和项目范围经验沉淀均已进入主干。真实宿主、生产、浏览器、Plane、Octop 和跨会话联调仍为 NOT_RUN。

### dev-doc（PR #67，ADR-0016）

PR #67 已合并到 main。项目上下文 v2、候选绑定文档审计、文档影响检查、Graphify 边界和文档迁移治理已进入主干；真实宿主及跨项目迁移验收仍为 NOT_RUN。

### artifact-draw（PR #68，ADR-0017）

PR #68 已合并到 main。通用图片产物 v2、生成/编辑/合成/变体/校验模式、引用角色、Provider 能力发现、非破坏性编辑以及只读验证契约已进入主干；Provider 实际调用、视觉检查、宿主附件和人工批准仍需真实验收。

## 2026-11-25 正式研发文档治理（PR #44 已合并；Doctor 后续轻量保障）

[ADR-0011](decisions/0011-formal-document-governance.md) 第一阶段 [PR #44](https://github.com/ripotala2024/lingmiao-marketplace/pull/44) 已合并 `eec74c583edab6c9db5c33dc90176501ea81f558`，[CI 45440698745](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/45440698745) 四项 PASS。现有 Doctor 只读扫描、旧文档发现、dev-doc migrate 与 Feature 纵向归档规则进入 main。

本轮用户批准收敛剩余能力为 Doctor 增强。主干已保留 Doctor 轻量计划校验与变更收据实现；

- `--doc-plan --json` 严格 stdin JSON 预检；用户整体确认后 `--doc-plan --confirm --approval=<token>` 校验同一计划并保存本机收据，绑定工作树/分支/HEAD、相关路径前后哈希与 Git 状态。无批准不写，确认只写已忽略的 runtime 收据，不修改正式文档或 index。
- `--doc-progress=<token>` 对批准路径观察 pending/applied/unexpected；可显式记录独立进度快照，报告部分执行或冲突、精确回退范围。Agent 通过 Git 原生工具执行迁移和按清单回退；复用已有契约校验，保留原 ADR-0009 自动 Git 忽略边界。
- 新增 Git fixture 测试，覆盖只读预览、过期 token、相关脏文件、路径冲突、Git index、worktree/HEAD 隔离、部分迁移、后续编辑、CLI 确认及收据；候选 CI 结果以 PR 为准，尚未在真实宿主验收。

**决策不建设：** 独立事务执行引擎、自动强制回滚、万能引用解析器。Agent + Git 承担语义与执行；轻量收据不是事务锁或用户授权签名，不声称全引用覆盖。**仍待验收：** 实际 Feature 交付、业务项目历史迁移及回退、三宿主 Agent 交互执行（NOT_RUN）。未修改任何业务项目。


## 2026-11-25 artifact-diag 第一阶段实现（PR #53）

[ADR-0012](decisions/0012-artifact-diag-capability-restoration.md) 已批准。PR #53 已合并到 main：保留 17 个历史 Diagram Design references/static checkers，并新增依赖无关的 Archify architecture IR adapter，支持 schema-shaped 校验、确定性 grid/auto 布局、正交连线、内联 SVG/HTML、可访问 metadata、generic icons、几何 P0 门禁和原子发布；当前 Archify Node 行为测试 7 项通过。其他图形类型的确定性 renderer、交互 viewer、PNG/PDF/Draw.io/WebM、源码证据和真实宿主验收仍为 `NOT_RUN` 或待实现；Playwright 视觉捕获适配器已补齐，但当前宿主缺少可用 CLI/Chromium 时仍按 `BLOCKED` 记录。

## 验证状态约定

验证结果只使用 `PASS`、`FAIL`、`SKIPPED`、`NOT_RUN` 和 `BLOCKED`。安装动作的内部生命周期可以保留独立的 operation status，但对外验收记录必须同时给出上述 `verificationStatus`。Node CI、隔离 fixture 和真实宿主或服务端验收分别记录，不能相互替代。

## 2026-11-22 全部 dev-* 上游能力与运行闭环审计

本轮以 main `2afa5f9e6297dbbc09801ffec79922bd731889ee` 为基线，纳入 #38、#30、#39、#40 及后续 #41/#42，逐 Git blob/tree/commit 核对后分三组审查。完整结论、106 行能力矩阵、实现/测试位置和剩余缺口见 [专项审计](reviews/dev-upstream-capability-audit-2026-11-22.md)。来源来自 10 个上游仓库的 173 个固定版本文件，均实际读取并复算 blob SHA。

- registry v2 从“存在标题”提升为固定来源、source/capability inventory、非空代码锚点及行为/静态测试引用校验。`structuralGateReady` 只指结构门禁；`testsExecuted:false`、宿主 `NOT_RUN` 不被伪装为运行成功。
- 补 Discovery 不可变来源、证据防火墙、continuation/replay 与 worktree 隔离；视觉事件追加保留、screen hash 绑定、安全 resume 和启动锁。原并发两实例及 import 证据越界已由另一组独立复现并确认关闭。
- 补 Feature / Blueprint / Bug 只读机器校验、Task DAG 的 AC/依赖/完成证据与 frontier；正式任务仍由 Plane / Agent-OS 管理，Build 不维护第二份 SDD 状态。
- Verify 的 Evidence 绑定候选、真实观测与完整 CI checks；Review/OCR 固定范围、环境和真实文件集合；Ship 读取 canonical Feature/Task 或 Bug、Review 历史、Evidence/附件、Git 祖先、批准与 Smoke，不允许自报 PASS、有效 BLOCKED 记录或非祖先增量链放行。
- 共享 JSON parser 拒绝重复/Unicode 等价字段、超深/超大输入并返回固定诊断。负向测试覆盖凭据回显、未知字段、假 FAIL/假 PASS、跨项目路径及重复 CLI 输入。

本地完整回归为 **307 项：306 PASS、0 FAIL、1 SKIPPED**，跳过项为未启用本地开关的 Context Mode 完整冷启动。核心 validator（6 Hook / 16 route / 21 Skill / 3 command）、来源矩阵、安装包与路由均通过。代码候选 `7ffe9b4` 的核心 Node 20/22 与 Context Mode 冷启动 Node 22/24 四个 CI 作业全部通过（[运行记录](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/45036934071)）；文档补录后的最新候选验收以 [修复 PR #43](https://github.com/ripotala2024/lingmiao-marketplace/pull/43/checks) 的精确 head 为准。语法、差异检查和能力矩阵记录于专项审计，不沿用历史提交的 CI 成功结论。

**尚缺实现仍有 6 条 P2 矩阵项**：Deep Recon 专业扩展、UUPM 执行目录/审计与生命周期、Graphify 生命周期、Verify/Ship 共用的自动 CI watcher、Ship detached phase executor。它们不能改写为“只差实机验收”。已吸收的 Agent 工作流和新增机器门禁不等于完整无人值守执行器；所有 Claude Code / Codex / Cursor 的代表性 Feature/Bug/MVP 实机交付、正式 tracker 与生产 Provider 验收仍为 `NOT_RUN`。

## 2026-11-22 App、Harness 与 CloudCLI 边界（仅决策）

[ADR-0010](decisions/0010-thin-app-and-cloudcli-boundaries.md) 记录 App 薄层、CloudCLI 会话职责及按来源清退的边界，并澄清初始化分工：App 保留 Claude Code/Codex 的安装与更新，先为运行 Agent 提供最小基础；Doctor 借现有宿主 Agent 结合实际环境完成后续初始化与依赖维护。App 保存参数，不覆盖宿主配置或登录态；Harness 读取这些参数及启动前适配仍待设计验证。现有官方能力与 `/aib:handoff`、`/aib:handoff --recover` 保留。

本轮交付为决策记录，业务改造尚未实施，没有新增发布、部署或实机验收证据。灵妙 App [PR #20](https://github.com/ripotala2024/lingmiao/pull/20) 已关闭且未合并，旧分支已删除；claude-mem 清退仍待按新决策实施，不能标记为完成。

## 已合并

- main 已包含 ADR-0005/0006 的核心实施和归档清理，当前分支状态以 [main](https://github.com/Lingmiao-Agent-OS/agent-os-harness/tree/main) 为准。
- ADR-0005 的平台底座、统一路由、handoff、Doctor、六事件 Node dispatcher、P0/P1/P2 规则和 Provider 归属已经进入 main。
- ADR-0006 的原生 Skill 注册、来源记录和 Feature、Bug、MVP、文档边界已经进入 main。
- Review 决策已经接入 `dev-build → dev-verify → dev-review → dev-ship`。Review Record 支持初次 Review、增量复审、PASS 和显式 WAIVED。
- 旧 Skill、命令、Hook、第三方运行时、可选 Provider 副本、旧同步维护材料和旧流程文档已经从 main 移除。完整快照保存在 `archive/main-before-archive-removal-2026-11-21` 分支。

## 2026-11-22 PR #25 / #26 合并与决策全量更新

两个 PR 均在修复合并前发现的问题后合入 main。以下 CI 均对应修复后的精确 head，未沿用旧提交的成功结果。

| PR | 合并提交 | 本轮实际行为与修复 | 验证证据 |
|---|---|---|---|
| [#25：Claude 会话启动自动更新](https://github.com/ripotala2024/lingmiao-marketplace/pull/25) | `9750ed3da7201e4ff24d3b2e3554b8cd15458e2e` | 解决与 ADR-0009 的 dispatcher 冲突；P0 1.2 明确受限宿主更新；marker 写当前 worktree `.aib-runtime`、只由 Claude 消费；加载目标或更高版本才清除，prerelease 不误放行，旧缓存会话保持阻断 | 修复 head `56dc57f42c10bd1c4df0ad40d37e4a259be574ca` 的 [run 44987189224](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44987189224) 四项全部 PASS |
| [#26：Octop REST 宿主适配](https://github.com/ripotala2024/lingmiao-marketplace/pull/26) | `89bad489f182e2e4d61e9d8bb1d54f786860143c` | 增加 capture/recall/save/get REST transport；修复数值 duplicates 异常；只有完整有效的 202 入队回执才推进本地队列；按协议选择 token，不交叉复用专用凭据 | 修复 head `482090a0ddeeb474867a4150138a448c4d6cef24` 的 [run 44987198476](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44987198476) 四项全部 PASS |

每个 CI run 均包含 Node 20/22 核心矩阵及 Node 22/24 Context Mode 冷启动矩阵。本地本轮 `host-update`、`host-adapters`、`doctor`、`core`、`octop-memory-rest`、`octop-memory` 六组共 **89/89 PASS，0 失败、0 跳过**；独立复查宿主更新两组 **26/26 PASS**。核心 validator 为 6 个 Hook command、16 个原生 route、20 个 Skill、3 个 command，修改代码语法与 `git diff --check` 通过。

两个 PR 合并后的 main `89bad489f182e2e4d61e9d8bb1d54f786860143c` 另有集成 [run 44987336610](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44987336610) 为 PASS，证明两项改动在主干组合后的验证；后续文档同步提交的状态以对应提交的 Actions 结果为准。

ADR-0000 至 ADR-0009 已全部复核并更新，保留原批准目标与历史证据，修正旧 guard/命令/测试路径、默认只读的过时描述、MCP 数量及旧实施分支状态。索引、路线图和运行协议同步；下方明确区分尚缺实现与真实验收待办。

真实 Claude 更新/reload、目标三宿主交付链、Octop 真实项目 token 与模型提炼仍为 `NOT_RUN`。本轮没有发布新版本、部署远端服务或升级用户电脑；main 合并与宿主实际加载状态分别记录。

## 2026-11-22 自动规则同步与强制阻断

- PR #23 已合并到 main，合并提交为 `0559df2540e083a8811e11c39ec6ea03cf2e2d73`。每次 `SessionStart` 会自动同步可确认归 AIB 托管的 P0 规则和提示词，覆盖唯一托管区块或空规则载体，保留区块外内容并生成私有备份。
- 旧的 `aib-guard-worktree` 已不在 main 的活动 Skill、Hook 或命令树中。若诊断仍加载该名称，来源是宿主缓存中的旧 AIB 版本；当时的 3.0.1 原生包以及后续版本均须由宿主实际加载后才会生效。
- PR #24 已合并到 main，合并提交为 `6c0c93825af23394eac2cfd562e2813dad64e79b`。规则同步失败、归属不明确或发现非 AIB 内容时，Claude、Codex、Cursor 的 prompt 和工具调用均返回 `BLOCKED`，不会继续使用旧 P0。宿主维护入口仍可通过宿主外部管理流程完成修复。
- Harness 包更新仍使用宿主插件管理能力。PR #25 已增加已加载 Claude 包的受限自动调用；首次 bootstrap 仍由 Agent-OS 安装器或企业 managed settings 配置 `extraKnownMarketplaces.lingmiaoai.autoUpdate=true`。Codex 和 Cursor 不猜测自动更新命令，真实生命周期验收仍为 `NOT_RUN`。

## 2026-11-21 主干运行时修复

本轮复核最初基于 `5fdca8b`，随后合入归档清理、Playwright 安装策略及截至
`e3c62b4` 的实施状态更新。归档分支与 CNB / Playwright 的独立待办保持原有边界。

| 原问题 | 本轮实现 |
|---|---|
| R01：同步误判 CMM，提前修改缓存 | 精确匹配已退出的 `hooks/cm`；保留 `hooks/cmm`；源校验和工具检查在缓存修改之前完成；实际 rsync 测试通过 |
| R02 / R03：退役命令被发现，原生 Skill 依赖归档 | 默认 commands 仅 go、doctor、handoff；退役说明移到 protocols；diagram 规范随 Skill 提供，tasks schema 使用安装包内路径；保留主干禁止活动 archive 的校验 |
| R04 / R10：Context Mode 自行注册及包依赖不闭合 | 嵌入启动屏蔽独立插件自修复、用户 Hook/settings 写入和启动安装；锁定依赖、记录 bundle 补丁 hash；明确 setup、SQLite 验证及失败恢复 |
| R05：安装包缺少 Doctor / handoff 实现 | CLI 实现进入插件自身，仓库根脚本仅转发；只有插件目录、路径含空格、独立项目 cwd 的安装 fixture 通过 |
| R06：跨宿主注册、payload 和输出混用 | 增加 Codex / Cursor 原生 manifest 与 MCP 文件；原生事件归一化及输出序列化；Codex MCP 明确传递启动项目目录；保护 patch / move 和原生文件编辑路径 |
| R07：metadata guard 双重白名单及自动改写 | 从路由表读取原生名称，只读诊断，不再改写 Skill |
| R08A：规则升级、备份和恢复边界 | 实际正文 hash、AIB 归属和版本判定、区块级私有备份、目标绑定恢复、锁与原子替换；唯一 AIB 托管区块或空规则载体在 SessionStart 自动同步；歧义和第三方内容阻断并交由 Doctor；不支持的 `--scope` 组合在写前拒绝 |
| R08B：组件台账被当成真实能力 | Context setup、固定 OCR 安装和 delegation、image MCP 初始化都有实际执行适配；JSON 禁用/覆盖参与诊断；未知宿主状态和未实现操作如实返回 `NOT_RUN` 或 `BLOCKED` |
| R09：Octop 安装器可能破坏第三方 TOML | 按自有语法跨度编辑，保留共享组和第三方表；私有备份、并发检查、锁、原子替换；不支持布局和悬空符号链接在写前拒绝 |
| G01：Review 未形成可执行交付门禁 | 补齐 schema-valid 示例和 CLI 校验；固定候选 SHA、覆盖率、PASS/WAIVED、审批期限；增量复审必须覆盖完整 range、验证历史链，并明确保留或解决前次问题 |

独立复查还复现并修复了增量 Review 丢失 high finding、前次覆盖不足、commit-only
增量范围漏掉中间提交、Doctor 错误作用域以及安装元数据悬空链接等边界。
这些负向场景均进入回归测试。合法的 FAIL → 修复 → 增量 PASS 流程仍可通过。

## 2026-11-21 历史验证记录

详细运行时与 Provider 验收记录见 [runtime-acceptance-2026-11-21.md](acceptance/runtime-acceptance-2026-11-21.md)，宿主生命周期记录见 [host-acceptance-2026-11-21.md](acceptance/host-acceptance-2026-11-21.md)。

| 范围 | 结果 | 证据 |
|---|---|---|
| 历史基线：归档清理后的 Node 20/22 核心检查 | PASS | GitHub Actions run [44906899013](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44906899013)，不作为本轮新代码的 CI 证据 |
| 本轮完整本地回归 | PASS | Linux / Node 24.22.3，96 项中 95 项 PASS、0 项 FAIL、1 项 SKIPPED；SKIPPED 为环境未安装 rsync 的集成 fixture |
| 本轮核心 validator | PASS | 6 个核心 Hook command、16 个原生 route、20 个 Skill、3 个 command；7 个 Hook 根条目包含目录，不代表 7 个核心 Hook |
| 本轮 Node 语法及差异检查 | PASS | 活动运行时代码语法检查和 `git diff --check` 通过 |
| Context Mode 真实冷启动与工具调用 | PASS | 固定依赖安装、SQLite/FTS5、MCP initialize/tools/list、索引、检索、重启后持久化、作用域内 purge、退出；无用户 settings 或独立插件数据变更 |
| OCR 固定官方 release 实际安装与 delegation | PASS | Linux x64 v1.14.0：实际下载、SHA-256 校验、私有安装、临时 Git fixture 中 preview/rule 均通过，schema 1；不是用户项目 Review 验收 |
| 本轮 GitHub Actions | PASS | 修复提交 [897cd7d](https://github.com/ripotala2024/lingmiao-marketplace/commit/897cd7d8666772fd4bf2d30bec0d1c04b1962d48)，run [44909256005](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44909256005)：Node 20/22 核心矩阵、Node 22/24 Context Mode 冷启动矩阵四项全部成功 |
| CNB consolidated Skills 本地 fixture | PASS | 从历史提交链 `909c968 → 30cf257 → d699d9b → 98a0c8f` 检索并恢复 `cnb-migrate`、`cnb-pr`、`cnb-setup` 和 `cnb-runtime`；setup/lint、Node 语法和 Python 语法检查通过，未执行真实 CNB API 操作 |
| CNB CLI 当前宿主运行时 | BLOCKED | 当前环境没有 `cnb` 可执行文件；需通过 Doctor 显式安装并重新验证版本、凭证、endpoint 和 CNB remote |
| Playwright CLI 迁移代码和阻断逻辑 | PASS | managed macOS/Linux/container、CDP、Electron、显式安装和缺失浏览器 `BLOCKED` 分支的测试通过 |
| Playwright 当前宿主浏览器 | BLOCKED | 当前环境没有项目 Playwright 包或 `playwright-cli`，未静默下载；Doctor 返回显式修复命令 |
| Codex CLI marketplace 生命周期 | PASS | 临时 `CODEX_HOME` 下 add/list/install/remove/reinstall 通过；升级、真实 Hook 信任、MCP 会话和路由交付链另行记录 |
| Claude Code 实机安装、升级、恢复和 Review | NOT_RUN | 需要目标宿主 |
| Codex 原生 Hook/MCP/路由交付链实机验收 | NOT_RUN | 需要真实 Codex 会话；本地 marketplace 生命周期 fixture 不替代宿主 E2E |
| Cursor 实机安装、升级、恢复和 Review | NOT_RUN | 需要目标宿主 |
| image-mcp 生产凭据与远端握手 | NOT_RUN | JSON/SSE、认证失败和协议失败已用隔离 HTTP fixture 验证；未调用生产服务 |
| Octop Memory Marketplace 到服务端真实端到端联调 | NOT_RUN | 当前只有契约和 mock/服务端独立证据 |
| Octop Memory 客户端本地 fixture | PASS | capture retry/idempotency、recall/save/get、模型候选、项目隔离、脱敏和 history import 通过；未连接部署服务 |

CI 的 Node 20 核心任务为 82 通过、3 跳过；Node 22 核心任务为 84 通过、1 跳过。
跳过项是需 Node >=22.5 或已安装原生依赖的 Context Mode 测试；它们由独立
Node 22/24 冷启动任务执行，两项均 6/6 通过、无跳过。不得把核心任务的跳过
单独当作 Provider 验收。本轮已执行 Context Mode 集成开关，6/6 通过。唯一 SKIPPED 是当前环境未安装 rsync 的同步 fixture。

本地完整回归命令（先安装 Context Mode 固定依赖，并提供 jq、rsync）：

```sh
node plugins/lingmiao-ai-bridge/mcp/context-mode/scripts/setup.mjs --confirm --json
node scripts/validate-aib-core.mjs
AIB_CONTEXT_MODE_INTEGRATION=1 node --test tests/aib-core/*.test.mjs
```

真实 OCR 安装使用插件内 Doctor 的 `--component=ocr --install --confirm --json`，
在隔离 HOME、AIB_DATA_DIR 和 Git fixture 中执行。验证的官方 Linux x64 资产 SHA-256：
`3faf877bb78720269dd215215ab7cf4741bf188e163b8f18012cbe2d3ba3037d`。
固定来源、六平台校验值与安装协议见
[OCR Provider](../plugins/lingmiao-ai-bridge/providers/ocr/README.md)。

## 2026-11-22 头脑风暴交互恢复

- 当前 main 已移除旧 `superpowers-brainstorming` 活动入口，旧实现仅保留在归档分支。
- Native AIB 将 `dev-discover` 扩展为 `brainstorm` 模式，恢复结构化 `AskUserQuestion`、推荐项、`Other` 自由输入和按问题启用 visual companion 的行为。
- 视觉伴侣脚本、事件记录和重新交棒规则进入活动 Skill 目录。它们不创建第二套任务状态，正式视觉契约仍由 `dev-prototype` 负责。
- 宿主真实弹窗、浏览器自动打开和跨宿主事件回收需要在 Claude Code、Codex、Cursor 目标环境分别验收，初始状态为 `NOT_RUN`。

## 2026-11-22 过程文件统一（已合并）

依据 [ADR-0009](decisions/0009-runtime-storage-and-git-hygiene.md) 和
[存储协议](../plugins/lingmiao-ai-bridge/protocols/runtime-storage.md)，[PR #29](https://github.com/ripotala2024/lingmiao-marketplace/pull/29)
已于 2026-11-22 合并到 main（`308faa0a0d9b67a7869b5b62c2246e8ee4fa2f82`）。实现基于
`1939c10e5c7af5fb870eb1dc396b95f5c80f40cb` 保留 brainstorm 交接契约，完成：

- Hook、规则上下文、handoff、browser 和视觉伴侣共用项目根解析；从子目录启动时使用当前 Git worktree 根，显式子项目仍可覆盖。
- Doctor 默认维护 `.gitignore` 托管区，提供 `--read-only`；`.aib-runtime/`、`.lingmiao/`、本地 Octop 配置及发现的精确旧运行路径受保护，已跟踪文件单独报告。
- 当前仓库取消跟踪 `.lingmiao/config.toml`，保留本机副本；移除对整个 `.superpowers/` 的宽泛忽略，旧长期知识继续可见。
- Doctor 提供旧状态与交接的复制迁移：保留源文件、目标冲突不覆盖、不跨 worktree 猜测共享状态；handoff 可引用导入资料。
- `dev-debug` 原始证据统一放 `.aib-runtime/evidence/`，Verify/Review/Ship 明确正式结论与复审链的持久保存要求。
- 视觉伴侣默认写 `.aib-runtime/brainstorm/`，停止服务保留会话产物。

| 本轮验证 | 结果 | 证据与边界 |
|---|---|---|
| 存储、迁移、宿主保护独立复查 | PASS | `project-storage`、`runtime-hygiene`、`host-adapters` 三组 42/42 通过，0 失败、0 跳过 |
| 路由/Hook/安装包契约与语法 | PASS | 核心 validator 通过；14 个修改或新增 Node/Shell 文件语法通过；差异检查通过 |
| 当前仓库 Doctor 存储诊断 | PASS | Git 忽略、已跟踪本机文件、旧路径检查三项通过；`.lingmiao/config.toml` 本机副本仍在，索引已取消跟踪 |
| Linux / Node 24.22.3 全量本地回归 | BLOCKED | 137 项：132 通过、1 失败、4 跳过。失败为既有 dev-sync 测试在缺少 rsync 时提前返回依赖错误；3 项同步测试也因此跳过，另一项为未启用的 Context Mode 完整集成。未修改或放宽这些测试 |
| 实现提交 `26417053` 的 GitHub Actions | PASS | [run 44984427546](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44984427546) 四项全部成功；Node 20 核心 134 通过/3 跳过，Node 22 核心 136 通过/1 跳过，均 0 失败；Node 22/24 Context Mode 冷启动各 6/6 通过、0 跳过。CI 安装 jq/rsync 后同步测试通过，核心矩阵跳过的 Provider 场景由冷启动任务覆盖 |

真实 macOS/Windows、Claude Code、Codex 和 Cursor 宿主升级及原生会话验收保持 `NOT_RUN`，不以 Linux fixture 或 `path.win32` 语义测试代替用户电脑升级。

## 2026-11-22 完整会话恢复（本轮实现）

本轮在主干 `4e6e51f4fb66bf12667a558f4c8ba35738e1b8c2` 基线上完成 PR #30，会话恢复修复 head 为 `f848bf8b200fb93aff9bf42cb5a1f76edf132711`：

- 按当前宿主、显式 `AIB_SESSION_LOG_PATH(S)` / `AIB_SESSION_LOG_DIR(S)` 和默认用户目录发现候选；候选读取日志中的项目/worktree 元数据，拒绝其他项目或 worktree，支持 `--session <id>` 与 `--log <path>` 选择。
- 通过流式 JSONL/等价文本解析处理长日志，坏行、读取异常、字节/行数和截断状态单独记录，不复制或修改原始日志。
- 恢复报告写入 `.aib-runtime/handoff/`，保存候选来源、宿主、会话 ID、时间范围、解析统计和 `confirmed`、`inferred`、`unknown` 事实；旧摘要、正式任务状态和原始日志仅作只读引用。
- 交接报告生成后以临时文件和 rename 更新 `.aib-runtime/checkpoint.json` 的 `nextStep`，保留原指针到 `nextStepHistory`，不存在 checkpoint 时只创建最小恢复指针，不替换任务字段。

| 本轮检查 | 结果 | 证据与边界 |
|---|---|---|
| 会话恢复隔离、长日志、坏行、checkpoint 指针和报告脱敏行为测试 | PASS | `tests/aib-core/session-recovery.test.mjs`，4/4 PASS；覆盖其他项目/worktree 排除、2,000+ 行日志、坏 JSONL、摘要、原始日志不变和 checkpoint 凭据脱敏 |
| Node 语法与差异检查 | PASS | `session-recovery.mjs`、`handoff.mjs` 通过 `node --check`；`git diff --check` 通过 |
| 本轮 GitHub Actions | PASS | 最终 PR head 的 [run 44994582960](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44994582960)：Node 20/22 核心矩阵与 Node 22/24 Context Mode 冷启动四项全部成功 |
| Claude Code/Codex/Cursor 真实日志格式、选择交互和跨平台 | NOT_RUN | 当前只有隔离 fixture，尚未在真实宿主读取用户日志 |

原始宿主日志不会随恢复报告进入 Git。宿主路径、版本格式、交互选择和真实恢复行为仍必须分别验收。

## 2026-11-22 全量决策复核：尚缺实现

ADR-0000 至 ADR-0009 的逐条复核及范围见[决策索引](decisions/README.md)和各 ADR 的复核表；本轮另补 ADR-0010 带来的实现缺口。以下是代码或接入尚未实现，不能只归类为“实机还没测”：

| 缺口 | 当前事实 | 完成条件 |
|---|---|---|
| Doctor 可选组件生命周期 | Graphify、Context7、DeepWiki、TAS、UUPM、Jeecg、Lark 的操作仍为 `not_implemented`；Octop 独立客户端/安装器不等于已接入统一 component lifecycle | 为需要的组件提供实际 check/install/repair/upgrade/remove 适配，失败如实返回 |
| App 最小起步与 Doctor 后续初始化 | App 保留 Claude Code/Codex 安装与更新；本轮尚未交付从可运行宿主 Agent 到 Doctor 后续初始化的完整衔接与承接清单，现有部分组件适配不等于 Agent 驱动的初始化闭环已完成 | 核验 App 提供的 CLI 可进入宿主 Agent；Doctor 利用现有 Agent 和工具发现环境、选择方案、执行、验证、根据报错调整并反馈真实结果，复用确定性脚本和验证；仅承接仍需依赖，退休项直接退出，不整批搬回旧 Node/Bun、插件或安装动作 |
| App 参数读取与启动契约 | 尚无已交付的 App 参数读取及 CloudCLI 启动前对接契约；插件加载后的 Hook 不能据此声称可改变启动前的 model/provider/auth | 验证参数 schema、优先级、本地/远端传递、凭据引用和启动时序；App 不覆盖宿主 settings.json、config.toml 或 auth，未验证能力不得记为已实现 |
| Provider 操作覆盖 | RTK/Caveman 切换返回 `CONTEXT_PROVIDER_SWITCH_NOT_IMPLEMENTED`；image-mcp 只有配置和握手检查；OCR remove 未实现；Context Mode upgrade 只重装随包依赖 | 完成对应配置事务与生命周期，验证跨宿主配置、冲突和回滚，不以台账状态代替执行 |
| 网页 REST 历史导入 | `providers/octop-memory/import.html` 仍使用 MCP/mock；未接入 Agent-OS REST Bearer 鉴权和持久 imports/jobs 进度接口 | 接通网页 REST 导入、认证、持久任务进度和增量采集衔接，再进行真实历史验收 |
| Playwright 可复现版本 | `providers/browser/browser.mjs` 的 CLI bootstrap 仍使用 `@playwright/cli@latest` | 建立实测版本锁定和宿主/浏览器兼容矩阵 |
| JEV 实验 | ADR-0007 只有批准的实验设计，没有活动实现或实验运行 | 独立实验实现与结果评审；保持默认关闭，不阻碍当前原生流程使用 |

## 2026-11-22 会话恢复聚合日志隔离（已合并）

PR #39 已合并到 main（`86d36b0611688186b2872c15d5337e92a231d6fd`）。显式选择 session 时，恢复解析器只处理该 session 的记录，避免同一个聚合 JSONL 文件中的其他会话事件混入当前恢复结果。主干合并场景的 GitHub Actions [run 44995014751](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/44995014751) 四项全部 PASS。

## 当前验收待办

1. 在目标宿主完成 Claude Code、Codex、Cursor 的新装、升级、恢复、命令发现和 Feature/Bug/MVP 交付链验收。Claude 还需真实原生更新、重载和旧会话阻断闭环；Linux fixture 不代表已在用户电脑升级。
2. 复核 Provider 启动、项目目录传播、凭据与互斥；本地 Context Mode、OCR 和 Octop fixture 已有证据，image-mcp 生产服务及真实宿主 MCP 另行验收。
3. 用真实项目 token 联调 Octop capture、recall、save、get、权限隔离与模型提炼；网页导入先补齐上表实现。外仓 [灵妙 App PR #20](https://github.com/ripotala2024/lingmiao/pull/20) 已关闭且未合并，配套清退按 [ADR-0010](decisions/0010-thin-app-and-cloudcli-boundaries.md) 后续实施，不能随本仓 PR #26 标记完成。
4. Playwright 本仓迁移已实现；此前记录的验收环境缺浏览器依赖为 `BLOCKED`，真实浏览器业务场景和跨仓库清理为 `NOT_RUN`。这个状态不泛指其他用户宿主。
5. CNB consolidated Skills 已恢复、Doctor 有安装适配；此前环境缺 `cnb`，仍需目标宿主的安装、版本、凭证、endpoint 与 remote 闭环。
6. 真实 macOS/Windows、Cursor Cloud、多根工作区、宿主中途切换项目和混合版本升级分别验收。
7. 归档分支保留至整体验收和回滚窗口结束，再按仓库维护策略删除。

## 证据边界

CI、隔离 Provider 集成和真实宿主验收分别记录。Cursor Cloud、Windows 原生命令、多根工作区、Codex 运行中切换项目，以及生产凭据和跨服务联调均未由本轮本地测试覆盖。编辑路径检查是协作护栏，不解析任意 shell 程序或第三方 MCP 写入语义。未执行项保持 `NOT_RUN`，不写成 PASS。



## 2026-11-25 artifact-ppt HTML runtime（PR #54）

PR #54 已合并到 main（merge `0f38f542bff7b7ea8d1ee6640463952ced24e831`）。`artifact-ppt` 现在有 `artifact-ppt/v1` Deck IR、10 种 HTML 布局、typed blocks、bar/line/donut SVG 图表、style lock、P0 gates、unsafe markup/external resource/duplicate SVG ID 校验、calibration 边界和失败保留旧产物的原子发布；16 项 Node 回归测试及 Node 20/22 CI 通过。真实 Playwright 截图、PDF 视觉验收和 native PPTX provider 仍保持 `NOT_RUN`/`BLOCKED`，manifest/evidence 自动写入和 schema/manual parity 仍需后续收口。

## 2026-11-25 dev-blueprint contract increment

The Blueprint stage now has a `blueprint-set/v1` manifest and validator. The linked set validator reads and cross-checks the manifest against all four durable Markdown artifacts and any prototype baseline, while create runs omit `--previous-root` and update runs use it to protect stable IDs. Semantic product review, architecture fit, approval and host execution remain outside the mechanical PASS.

## 2026-11-25 artifact-diag Archify adapter (PR #53)

The previous PR head had no Archify runtime code. The updated head adds a selective, dependency-free architecture adapter under `plugins/lingmiao-ai-bridge/skills/artifact-diag/runtime/archify/`: schema-shaped IR validation, deterministic auto/grid layout, orthogonal routing, geometry P0 gates, inline SVG/HTML output, accessible metadata, generic self-drawn icons, and atomic publication. Local Node 20 evidence: 7 adapter tests PASS. The adapter does not claim full upstream Archify parity; brand catalog/network capture, code-analysis modules, viewer, export formats, interactive adapters, automatic repair, browser screenshots, and real host acceptance remain NOT_RUN or pending. Existing Node 24 Context Mode lock-timeout failure is unrelated to this increment and remains separately recorded.


## 2026-11-25 artifact-diag Playwright visual evidence adapter

新增独立 `skills/artifact-diag/runtime/artifact-diag-visual.mjs`：消费已发布 HTML 候选，使用 `inspectBrowser({ probe: true })` 做无副作用预检，按命名 viewport 执行 Playwright CLI 的 `open → resize → snapshot --boxes → screenshot → console → requests → close`，并写入 `.aib-runtime/evidence/<run-id>/`。运行时缺少依赖为 `BLOCKED` 且返回 Doctor 修复命令，不会隐式安装；浏览器捕获完成但没有语义视觉观察时保持 `NOT_RUN`，只有显式记录标签、方向、间距、裁切、交叉和响应式状态的 observation 才能形成视觉 `PASS`。当前宿主尚未完成真实浏览器运行，因此本轮 Node fixture 只验证契约和缺依赖边界，不能替代实机视觉验收。

## 2026-11-25 Refine / Spec clarification and contract increment (candidate)

Approved ADR-0006 supplement; candidate base `29203cda8bf2da685abd96bfbcb6d7b9cf8c97bc`. Shared Agent protocol and stage-specific strategies preserve Discover and the existing visual runtime; Refine and Spec inherit source-qualified decisions. Compatible v1 in-file link metadata, active ID/AC/source coverage, explicit previous comparison, boundary/docs-impact/source hashes, prototype/UI profile and overlay references, Spec-bound Tasks/Evidence/Review/Delivery are implemented in the existing validators. UI design fields are bound separately from evolving implementation evidence. Legacy structural validation remains readable; enhanced PASS requires the explicit metadata. Tests in `tests/aib-core/feature-spec-links.test.mjs` cover positive/negative fixtures; The final pre-integration PR #59 candidate `1b8707d` passed all four jobs in [CI 45628885455](https://github.com/ripotala2024/lingmiao-marketplace/actions/runs/45628885455). The integration with PR #58 is verified separately on the updated PR #59 head. Real Claude Code/Codex/Cursor interactive decisions, native choice, visual consent, interruption/recovery, and end-to-end feature delivery remain NOT_RUN; no claim of semantic or host PASS from fixtures. No new Skill, Hook, service or duplicate task authority.


## 2026-11-25 adaptive dev-tasks increment (candidate)

Approved ADR-0006 supplement recorded separately at 2d7252f; baseline 06893a9. One native tasks.md per Feature, dev-tasks/v1 compatibility with task-planning/v1 optional enhancement. Agent instructions cover adaptive depth, Code Map, exact source/AC/profile inheritance, task clarification, independent outcomes, collaboration and incremental reconciliation. Existing DAG validator checks declared coverage, literal path/shared resource/producer conflicts, scoped approval record candidates, task ID history with previous input, frontmatter mirror and retained task evidence via transitive task plan digests. Build/Verify/Review/Ship consume the same contract. No new Skill, Hook, service, tracker, scheduler or dependency. New fixtures in tests/aib-core/task-planning.test.mjs; CI and actual host acceptance are not claimed at this commit. Git ancestry, actual authority, real task execution/worker isolation, Plane and Agent-OS coordination remain NOT_RUN; machine output is not a dispatch authorization.


PR #60 follow-up: user confirmed concise task implementation briefs and default no pseudocode, with exact decision/verification/handoff essentials. Existing validator exposes optional read-only --diagram (dependencyMermaid) for the same tasks.md; no new renderer, schema, service or duplicate authority. New CLI regression checks direct edges, independent nodes, safe labels, cycle rejection and no file mutation. Previous head 59c92b8 CI completed successfully; follow-up head requires its own CI. Actual Markdown viewer/host and coordination acceptance NOT_RUN.


PR #60 closure: the previous diagram fixture included a literal Markdown triple-backtick fence inside its JSON, correctly rejected by the existing parser; Node 20/22 core jobs failed on that fixture, while both Context Mode jobs passed. Preserve the strict parser, split valid adversarial label and rejected-fence cases, and add read-only diagramStatus (MATCH/MISSING/STALE/NOT_APPLICABLE) with direct-edge and stale/duplicate projection regressions. Canonical scope carries load-bearing implementation essentials and task-plan digest regression verifies downstream invalidation; prose/notes remain explanatory. No new schema fields, renderer or service. Current head CI and real host rendering remain to be verified.


## 2026-11-25 dev-build implementation-contract follow-up

基于 PR #60 head `58414671c0a988a83b62941e7f1fe17a22b7b39a` 实施专项 follow-up：保留 Task planning/v1 的唯一 DAG、简明实施要点、依赖图、frontier、并行候选、批准候选和 evidence binding；新增 dev-build 的 Implementation Packet、coordinator/worker 权责、baseline 冻结、current-candidate evidence、公共 seam TDD、自适应测试节奏、Scope Change 返回矩阵、SDD review package、冲突扫描、分支/工作树清理和跨设备证据可访问性要求。validator 同时修复了 validateTaskDag 丢失 candidate 导致 stale task evidence 可能被接受的问题，并增加回归测试。

本候选只完成静态实现和本地契约测试，不能宣称真实宿主、真实 worker isolation、跨设备恢复、Markdown viewer、Plane/Agent-OS 或多终端平台 PASS。PR #60 当前 head 的四个 CI job 已通过；本 follow-up 需要独立 CI 运行和后续 Review。


## 2026-11-26 dev-verify adaptive evidence follow-up

本轮以已合并 main 候选 df614b7d32fe4442b2e0f3f85b4e03c688551fa1 为基线，先核对 PR #60/#61、当前开放 PR、近期合并记录和最新上游审查，再实施 dev-verify 的契约收口。

- 对齐 dev-verify route 与 Skill frontmatter：补齐 candidate、verification-profile、acceptance-matrix、evidence-baseline 输入，以及 verification-report、docs-impact-check 输出；route 现在显式列出 Feature、Task DAG、Delivery 校验器与对应 schema。
- 增加派生验证矩阵、immutable baseline/candidate/Spec/DAG/profile tuple、diff-aware 与 quick/targeted/full/regression 自适应档位、遗漏面理由和 worktree 命令策略绑定。
- 把 CI watcher 的上游能力改写成宿主 Agent 的 bounded observation protocol：重读 head/base/policy、完整 check inventory、PASS/PENDING/FAIL/NO_CHECKS/ERROR、稳定双读和 resume pointer；不添加 watcher、scheduler、telemetry 或状态账本。
- 明确浏览器/宿主设置、原始失败与修复重放、相邻 happy path、重试分类、fresh artifacts、跨会话/跨设备恢复和同候选 handoff；失败按 Build、Debug、Spec/Task、Doc、Review 返回。
- 补齐 dev-verify source/capability markers，记录 gstack QA/checks 的已审查来源与最新审查 head；gstack Aside/saveArtifact runtime 仅记录为未采纳，上游 Matt Pocock、BMAD、OpenSpec 继续归 dev-build/dev-spec 消费。
- 新增 route/storage 与 upstream delivery 静态回归测试。真实浏览器、宿主、CI、worktree 隔离、跨设备恢复和 Agent-OS 联调仍为 NOT_RUN；本轮不新增运行时依赖或独立执行引擎。

## 2026-11-26 dev-review follow-up (candidate)

Approved adaptive review and enhanced Verify/Review/Ship binding. Candidate
adds range fingerprinting, immutable handoff/tuple, reviewer receipts and claim
reconciliation, and deterministic delivery checks with legacy history
compatibility. CI and actual host/Provider execution must be recorded from
observed results; no local or remote execution is implied by this entry.

Candidate includes OCR v1.14.4 Release metadata (six official asset digests),
native manifest normalization with explicit isolated model credentials/budget,
and optional private CNB Runner template with fixed candidate/runner range,
separate Docker sandbox, immutable OCI artifact and host collection receipt.
The API trigger fallback follows official CNB documentation; actual CLI/API
response/inspect/cancel, runner sandbox/egress, OCI publish/pull, updated OCR
installation/native model and real project review remain NOT_RUN. Inspection
and cancellation are Agent-led via verified CLI; cancellation helper only
produces a plan. Cross-job raw OCR session persistence is deliberately not
implemented. No private runner repo or remote job was created by this change.

### Review Runner Doctor follow-up (user approved; candidate)

Adds optional review-runner inspection, private host policy validation,
bounded explicit CNB repo/main metadata probe, Agent-guided setup/repair/upgrade
plan, pinned-image build templates and per-job inner image pull. Existing
Doctor/host Agent/cnb-setup own provisioning, no unattended cloud writes.
Actual CNB account, official CLI commands, repository creation, Docker builds,
image pull, protected secret imports, egress, OCR native model, OCI and
fixture review remain NOT_RUN. The default platform worker assumption must be
verified; no actual resources have been provisioned in this increment.


## 2026-11-26 dev-ship adaptive delivery implementation (ADR-0013)

PR #63 is already merged in main at
`9221b9b30c946e1abaedabcd17674fbb228214b4`. This follow-up does not repeat
dev-review/OCR/CNB Review Runner work. It extends dev-ship with an optional
`dev-ship/v2` Delivery Candidate in the existing canonical delivery record,
deterministic candidate/operation idempotency validation, provider-bound CI
observations, bounded retry classification, migration/rollout/rollback receipt
checks and explicit target verdicts.

GitHub remains the PR/merge/release observation provider. CNB is an optional
project-configured executor for build/test/image/OCI/deployment operations.
Neither provider becomes AIB, Plane/Agent-OS or Review authority. No background
watcher, detached phase runner, CI/CD engine, scheduler, migration engine or
automatic rollback executor is added.

The implementation is validated with positive and negative fixtures for
candidate digest, idempotency keys, transient retry budget, malformed receipts,
candidate drift and target-specific evidence. Static and fixture checks do not
claim real GitHub/CNB execution, deployment, migration, rollback,
Plane/Agent-OS update or three-host acceptance; those remain NOT_RUN until
separately exercised.


## 2026-11-26 dev-verify CI observation receipt（ADR-0014）

PR #64 已合并到 main（`746bdacc6a71ac760df7e89f43b4d714396c2243`）。本轮
dev-verify follow-up 在既有 `verificationHandoff` 内增加可选
`verify-ci/v1` `ciObservation` 回执：绑定 candidate SHA/base ref、run
ID、完整 check inventory、canonical snapshot digest、bounded polling、
resumeAction 和一次有限重试分类。

本实现只校验 Agent/provider 已保存的观察，不执行 CI、重试或部署；不建设
后台 watcher、scheduler、telemetry、CI/CD engine 或第二状态系统。PASS 需要
两次连续、同候选、完整 required checks、成功且 digest 相同的观察；旧 head、
base drift、缺 check、部分 inventory 和未知结果保持 BLOCKED/NOT_RUN。

本轮本地夹具覆盖稳定 PASS、候选漂移/不稳定快照、瞬态/队列单次重试和非 PASS
resumeAction。真实 GitHub/CNB polling、认证、浏览器/宿主执行、跨设备恢复、
Plane/Agent-OS 更新和三宿主验收仍为 NOT_RUN。

## ADR-0016 dev-doc 专项增强（本轮候选）

基于 main 526f9cd；PR #66 已合并。本候选增加 Context Pack v2 来源检查/按 scope 选择、实际候选 Git inventory 与文档字节校验、多类别审计及 Delivery v2 package gate，Doctor Graphify 固定版本探测/显式 local-code-only 执行。保留 ADR-0011 迁移代码与原 docsImpact 枚举。Graphify 语义/聚类报告、自动安装不在本候选；真实 Graphify、三宿主、Octop 读写、Token 对照实验 NOT_RUN。CI 状态以候选 PR 实际 run 为准，不能将静态/fixture 结果当作真实交付证据。


## 2026-11-27 artifact-draw 通用 v2 候选（ADR-0017）

本轮把 artifact-draw 明确保持为跨领域通用绘图技能，未引入任何游戏项目规则、目录、默认提示词或测试样例。独立候选增加 image-artifact/v2 schema、只读回执校验器、route runtimeContracts、aib-contracts imageArtifact 注册、生成/编辑/合成/变体与引用角色回归测试，并把 image-mcp 从 artifact-draw 的硬依赖改为 approved-image-provider；宿主内置图像能力和其他批准 Provider 可以满足同一契约。

上游吸收了 OpenAI imagegen 的 generate/edit 意图、参考图角色、preserve clause、精确文字和非破坏迭代，creative-production 的来源保护与确定性精确内容处理，以及 codex-image-router 的能力发现、requested/observed 尺寸、紧凑回执和 SHA-256。模型 ID、Provider API、凭据、自动 judge/refine、游戏专用 taxonomy 和第二任务账本均未引入。

本候选只证明静态 schema/validator/route/test 契约；真实 Provider 认证和生成、视觉检查、人类审批、宿主附件、跨宿主恢复与发布验收仍为 NOT_RUN。候选分支：feat/artifact-draw-generic-contract。
