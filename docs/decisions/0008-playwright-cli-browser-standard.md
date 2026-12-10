# 0008：统一浏览器工具选型（Playwright CLI）

| 属性 | 内容 |
|---|---|
| 决策日期 | 2026-11-21 |
| 最近复核 | 2026-11-22 |
| 决策状态 | **已批准将 Playwright CLI 作为 AIB 与 Agent-OS 的默认浏览器工具，agent-browser 退出默认运行态与标准分发** |
| 当前实施 | **本仓库迁移代码与显式安装/缺失阻断适配已完成**；活动注册和同步源不再分发 agent-browser。此前验收环境缺少 Playwright 包或 `playwright-cli`，记录为 `BLOCKED`；真实浏览器业务场景及用户现存缓存迁移仍未验收 |
| 范围 | 灵妙 Agent Harness（AIB，实现在 `lingmiao-marketplace` 中），以及 CloudCLI/lingmiao 接入 AIB 浏览器能力时使用的统一工具契约 |
| 关联 | [0004 流程权威与可靠性](0004-flow-authority-and-reliability.md)、[0005 Skills 瘦身](0005-skill-and-hook-simplification.md)、[0006 原型驱动工作流](0006-aib-native-prototype-driven-workflow.md) |

## 一、最终决策

1. **Playwright CLI 是默认且唯一的 Agent 浏览器命令行入口**。Agent 通过 `playwright-cli` 完成导航、快照、点击、输入、标签页、截图、下载、Console、网络请求、Trace、视频和会话管理。
2. **Playwright Test 是正式 E2E 与回归验证底座**。Playwright CLI 负责交互式探索和 Agent 操作，Playwright Test 负责可重复的测试、断言、隔离、并行和报告。
3. **CDP 是统一接入能力**。需要接管已有浏览器时使用 `playwright-cli attach --cdp` 或 Playwright 的 `chromium.connectOverCDP()`，支持 Chrome、Chromium、Edge、Electron 和远程 Chromium。
4. **agent-browser 退出现行标准**。迁移完成后不再作为灵妙 Agent Harness 默认 Skill、Hook、安装脚本、同步器、缓存或 Agent-OS 浏览器适配器继续分发。现有配置只作为迁移对象处理，不继续增加新调用。
5. **其他浏览器 Agent 不进入默认核心**。Stagehand、Browser Use、Chrome DevTools MCP 等可以在未来特定场景单独评估，但不能与 Playwright CLI 并列为默认浏览器入口，避免多套工具同时维护。

## 二、选择依据

- Playwright CLI 面向 Coding Agent 提供精简 CLI 输出、按需 Skills、持久浏览器进程、无障碍树引用和多会话能力，降低 Agent 上下文和调用成本。
- Playwright 生态提供 Playwright Test、Trace、网络 Mock、Console、Storage State、跨浏览器和 CI 支持，能够覆盖交互式操作与正式验收。
- Playwright 支持 Chromium、Firefox、WebKit 和 Edge。CDP 接入仅适用于 Chromium 系浏览器，正式跨浏览器测试应由 Playwright 自己启动目标浏览器。
- 统一工具后，Agent-OS 可以只维护一套浏览器操作、登录态、证据归档和错误分类契约。

## 三、Linux 与容器运行基线

- Playwright 官方支持 Debian 12/13、Ubuntu 22.04/24.04/26.04，支持 x86-64 和 arm64。
- Linux 容器使用官方 Playwright 镜像，或在自建镜像中安装与项目版本一致的 Playwright 浏览器及系统依赖。
- 容器运行建议使用 `--init` 和 Chromium 所需的 `--ipc=host`，生产或不完全可信环境使用非 root 用户并保留浏览器沙箱。
- Firefox 与 WebKit 的官方浏览器构建依赖 glibc。Alpine 等 musl 基础镜像不作为跨浏览器标准运行环境。
- Playwright CLI 默认无头运行。Linux 容器需要可视化运行时使用 Xvfb，远程浏览器场景可使用 Playwright Server。
- Playwright、CLI、浏览器镜像和浏览器二进制必须锁定兼容版本，避免运行时找不到浏览器或产生不可复现行为。

## 四、浏览器安装与运行时行为

- 浏览器二进制和系统依赖属于 Harness 的显式运行环境依赖。不得把 `playwright-cli open`、Playwright Test 或 Playwright 库首次启动时的隐式下载作为运行前提。
- Harness 的 `bootstrap` 或 `doctor` 必须先检查浏览器、Playwright、CLI、系统依赖和缓存路径。缺失时执行显式安装。
- 本地或宿主机初始化使用 `playwright-cli install-browser chromium`，或使用项目版本对应的 `npx --no-install playwright cli install-browser chromium`。Linux 主机和自建容器追加 `--with-deps`，也可以使用已锁定版本的官方 Playwright 镜像。缺少 CLI 和项目包时，Doctor 先给出 `npm install -g @playwright/cli@latest` 的显式 bootstrap，再执行浏览器安装。
- 初始化阶段允许自动安装，但必须记录版本、安装路径和结果，并能明确报告网络、权限或依赖失败。任务运行阶段不得因为浏览器缺失而静默下载或改变运行环境。
- 运行时发现浏览器或系统依赖缺失时，任务必须进入 `BLOCKED`，返回准确的修复命令和失败原因，安装完成后允许重试。
- Playwright 管理的浏览器二进制、系统中安装的 Google Chrome/Edge，以及通过 CDP 接入的远程浏览器属于不同依赖。Harness 必须按浏览器模式分别检查，不能用其中一种依赖的存在替代另一种。

## 五、迁移要求

1. 盘点灵妙 Agent Harness、CloudCLI、lingmiao、Skills、Hooks、安装脚本、插件缓存和文档中的 agent-browser 引用。
2. 将默认入口、示例和技能说明迁移为 `playwright-cli`，并保留 CDP、Storage State、截图、视频和 Trace 的统一证据路径。
3. 为本地 macOS、Linux 主机、Linux 容器、远程 CDP 和 Electron 建立最小回归矩阵。
4. 验证登录态复用、页面快照、文件下载、截图、浏览器关闭、超时、网络错误和人工接管。
5. 迁移完成后检查活动注册表、同步缓存和安装产物，确认 agent-browser 不会被升级或同步流程重新带回。
6. 迁移期间不把“Playwright CLI 已安装”写成“浏览器验收已完成”。实际宿主和真实业务场景仍要独立记录。

## 六、边界与回退

- Playwright CDP 接入的能力完整度低于 Playwright 自有协议。需要高级能力时优先让 Playwright 启动并管理浏览器。
- 浏览器工具不能替代确定性的权限门禁、用户确认、测试断言和发布审批。
- 迁移发现阻塞时，先修复 Playwright 配置、镜像、依赖或适配层。不得因为单个场景失败就重新恢复多套默认浏览器工具。
- 完成迁移后，agent-browser 仅保留在历史变更记录中，不再作为受支持的运行时依赖。

## 七、官方依据

- [Playwright CLI](https://playwright.dev/agent-cli/introduction)
- [Playwright CLI 安装](https://playwright.dev/agent-cli/installation)
- [Playwright CLI CDP 接入](https://playwright.dev/agent-cli/commands/attach)
- [Playwright connectOverCDP](https://playwright.dev/docs/api/class-browsertype)
- [Playwright Docker](https://playwright.dev/docs/docker)
- [Playwright CI](https://playwright.dev/docs/ci)
- [Playwright 浏览器管理](https://playwright.dev/docs/browsers)

**状态说明（2026-11-21 历史验收）**：这是已批准的浏览器工具选型决策。Playwright CLI 的 managed macOS/Linux/container、CDP、Electron、显式安装和缺失阻断逻辑已进入仓库并通过本地测试。该次宿主安装和真实业务浏览器验收记录为 `BLOCKED` 或 `NOT_RUN`，不以迁移代码测试代替实机验收。


## 八、2026-11-22 全量复核

- **仓库实现已完成的范围**：`scripts/lib/browser.mjs`、`scripts/bootstrap-browser.mjs` 与 Doctor 的显式安装/诊断适配存在；不同浏览器模式和缺失依赖的阻断有本地 fixture。ADR-0009 又将 browser 与视觉伴侣过程输出统一到当前 worktree 的 `.aib-runtime`。
- **本仓库不能证明的范围**：CloudCLI / lingmiao / Agent-OS 的独立适配实现、用户旧缓存是否已清理、macOS/Linux/Windows 真实浏览器、远程 CDP/Electron、登录态复用、下载、视频/Trace、超时、网络错误与人工接管。第五节的跨仓库和业务验收要求继续保留，不能以当前仓库引用清理完成代替。
- **版本锁定仍需补齐**：当前缺 CLI 时的显式 bootstrap 使用 `@playwright/cli@latest`，CNB/Playwright 组件配置与测试忠实记录了这一行为；它尚不满足第三节要求的 CLI、项目包、镜像和浏览器二进制兼容版本锁定。后续应记录并验证实际版本组合，不能把“能给出安装命令”写成可复现环境已完成。

证据入口为 `tests/aib-core/doctor.test.mjs`、`project-storage.test.mjs`、维护与安装包测试，以及[运行验收记录](../acceptance/runtime-acceptance-2026-11-21.md)。本轮没有运行真实浏览器任务，既有 `BLOCKED` / `NOT_RUN` 不改写成 `PASS`。第七节外部工具支持范围仍是原决策依据，本次文档复核未重新验证其最新版本兼容性。
