# 0001：记忆系统集中化、claude-mem 退出与历史导入

| 项目 | 内容 |
|---|---|
| 创建 / 最近更新 | 2026-11-20 / 2026-11-22（Asia/Shanghai） |
| 所属仓库 | lingmiao-marketplace |
| 产品名称 | 灵妙 Agent Harness；内部代号为彩虹桥，技术缩写为 AIB |
| 适用范围 | Claude Code 为主、兼容 Codex 的开发 harness；lingmiao App 的 claude-mem 专用设置、界面与调用链；与 Agent-OS 中央记忆服务的边界 |
| 状态 | **客户端基础、旧 Worker 清退与 [PR #26](https://github.com/ripotala2024/lingmiao-marketplace/pull/26) REST 适配已合并 main**；合并与 CI 证据见 [实施状态](../implementation-status.md)；**网页历史导入的 REST / 持久任务接入尚未实现，真实模型提炼、跨端联调、历史迁移及 App 配套未验收** |
| 本次产出 | 记录讨论结论、候选架构、实施顺序、验收及回退条件 |
| 后续状态依据 | 实际实现提交、部署版本和试点验收结果 |

> 灵妙 Agent Harness 的客户端基础与旧 Worker 清退已合并，但**代码合并不等于客户端连接独立服务成功**。Agent-OS 基础设施仓库记录了测试服务部署和合成 API 验收；尚不等于两端联调、真实提炼、历史数据迁移或 lingmiao App 配套发布完成。

## 2026-11-22 复核结论

| 范围 | 已有实现与证据 | 尚缺实现或验收 |
|---|---|---|
| 客户端归属与旧 Worker 清退 | PR #2 合入基础能力；后续原生架构将客户端移到 `plugins/lingmiao-ai-bridge/providers/octop-memory/`，作为可选 Provider，不再加入六个核心 Hook | Claude Code / Codex 的实际启用、升级、权限和日志兼容仍需分宿主验收 |
| 中央 REST 接入 | PR #26 增加 `OCTOP_MEMORY_PROTOCOL=rest`、API URL/token 和 capture、recall、save、get 适配，保留 MCP；最终合并及测试结果以 [实施状态](../implementation-status.md) 为准 | 未取得真实项目 token 的客户端与部署服务读写证据，不能把 mock 当作跨端成功 |
| 客户端自动化验证 | 当前证据路径为 `tests/aib-core/octop-memory.test.mjs`、`octop-memory-rest.test.mjs` 和 `octop-installer.test.mjs`；覆盖 MCP/REST 契约、数值重复计数、异常回执保留队列、协议凭据隔离、项目边界、脱敏及 Codex 安装配置保真 | 真正的服务端模型提炼、客户端离线恢复、多人共享和质量/成本测量未验收 |
| 网页历史导入 | `providers/octop-memory/import.html` 提供本地选择、预览和 MCP/mock 上传界面 | 页面仍直接调用 MCP `tools/call`，尚未接入 Agent-OS REST 的鉴权、导入任务创建、批量事件上传与持久任务查询；PR #26 的 Node 客户端适配不覆盖此页面 |
| 独立服务 | infra [PR #10](https://github.com/Lingmiao-Agent-OS/agent-os-infra/pull/10)、[PR #11](https://github.com/Lingmiao-Agent-OS/agent-os-infra/pull/11) 已合并；[部署记录](https://github.com/Lingmiao-Agent-OS/agent-os-infra/blob/main/docs/deployments/octop-memory.md) 记载 REST、项目隔离、导入任务与重启持久化的合成验证 | 当前仓库记录仍注明真实模型未配置；本次只核对记录，未重新探测或配置服务器 |
| lingmiao App | [PR #20](https://github.com/ripotala2024/lingmiao/pull/20) 已于 2026-11-22 关闭且未合并，旧分支已删除；后续实施按 [ADR-0010](0010-thin-app-and-cloudcli-boundaries.md) 重新规划 | App 清退、配套版本发布、混合版本升级与回退未完成，不随 Marketplace 的 PR 合并或旧 PR 关闭自动完成 |

以下 2026-11-20 的版本锚点、旧路径和 PR #2 结果保留为历史依据。当前入口、Provider 归属和验收状态以本节、[客户端契约](../memory/octop-memory-client.md) 及 [实施状态](../implementation-status.md) 为准。

## 2026-11-21 实施追踪（历史记录）

- [灵妙 Agent Harness PR #2](https://github.com/ripotala2024/lingmiao-marketplace/pull/2) 已合并中央记忆 hooks、客户端、历史导入静态页和旧 claude-mem 插件资源退出；测试为 mock/单元测试，真实服务端联调、历史导入及权限验收尚未完成。
- 历史追踪曾记录 [lingmiao App PR #20](https://github.com/ripotala2024/lingmiao/pull/20) 为 **open、未合并**；当前已关闭未合并，以上方 2026-11-22 复核表为准，不能把旧 App 界面清理记为已完成。
- [agent-os-infra PR #10](https://github.com/Lingmiao-Agent-OS/agent-os-infra/pull/10)、[PR #11](https://github.com/Lingmiao-Agent-OS/agent-os-infra/pull/11) 已合并：独立 `octop-memory==1.0.5` REST 宿主已部署在测试机，公网健康检查、合成事件、save/search/recall、项目 403 隔离、幂等、导入任务及重启持久化有运维记录；**真实模型参数尚未配置，extract 返回明确 failure_reason**。依据：[部署记录](https://github.com/Lingmiao-Agent-OS/agent-os-infra/blob/main/docs/deployments/octop-memory.md)、[测试环境状态](https://github.com/Lingmiao-Agent-OS/agent-os-infra/blob/main/docs/environments/test-octop-status.md)（均为已记录的测试结果，非本次实时探测）。
- 实施下一步和整体顺序见 [0000 总路线图](0000-harness-optimization-roadmap.md)。

## 1. 问题与目标

本决策最初审查的 harness 集成 claude-mem，通过本机 hooks、worker 和检索工具捕获开发过程并生成记忆。需要优化的核心问题是：记忆分散在开发机和会话中，本机还承担持续监听、总结及依赖维护；多人围绕同一项目的经验难以统一积累，新平台也无法直接利用既有历史。

本轮明确的目标：

1. 逐步退出本机常驻的 claude-mem 总结服务，客户端保留必要的采集与召回适配。
2. 集中管理开发记忆，以项目为基本组织单位，支持同项目多人共享和受控的跨项目复用。
3. 保持 Claude Code 主路径，并验证 Codex 的等价采集与召回体验。
4. 导入成员机器上已有的项目对话，使新平台能够继承历史积累。
5. 提供页面化历史导入；同事能通过选择目录、预览、项目映射、上传和查看结果完成操作。
6. 保留来源、决策演变和修正能力，能够判断结论由谁、在何时、基于什么证据形成。
7. 同步移除 lingmiao App 中针对 claude-mem 的设置、界面及其服务控制逻辑；这是用户明确补充的退出范围，不能只改 marketplace 后让 App 继续维护旧入口。

## 2. 方案取舍与当前结论

| 方案 | 本轮定位 | 采用前需要解决的事项 |
|---|---|---|
| 保留现有本机 claude-mem | 迁移前的现有能力与回退基线 | 不满足集中化和减少本机总结进程的目标 |
| 自部署 claude-mem 中央服务 | 备选路线，保留此前讨论价值 | 需匹配实际客户端/服务端版本，验证共享范围、权限、部署负担和迁移效果 |
| 基于独立 octop-memory 的中央记忆服务 | 建议优先进行试点验证；不依赖完整 Octop 或其 MCP PR 合并 | 复用已发布引擎，补齐或接入网络服务宿主、项目授权、导入任务和客户端契约，并验证召回质量 |
| LoopForge | 作为任务执行结果、交接记录的生产者与使用者 | 不把全部外部终端对话强制改造成 LoopForge 任务 |
| WeKnora | 作为经整理的文档与知识库服务参与协同 | 开发过程事件采集和项目记忆仍需单独明确接入职责 |

这里对 LoopForge、WeKnora 的描述是本方案中的职责建议，不是否认它们各自的知识或记忆功能。选择 Octop Memory 进入验证的理由是可复用已独立发布的记忆引擎和终端适配器；完整 Octop 是可选宿主，Agent-OS 自有服务也能直接集成引擎。这还不是对团队场景下完整替代效果的验收结论。[独立引擎与终端适配器][R4][R5]

### 2.1 2026-11-20 已核实的版本边界（历史基线）

| 对象 | 核验基线 |
|---|---|
| 本仓库 | main：`8372fa77d4cc5e3c591cd44ed4bcd29671869665`；插件 manifest：2.4.75 |
| lingmiao App | main：`bead5974ddc26297f9712bc6031f4012f0f414f2`；2026-11-20 核对专用页面、初始化与服务调用 |
| octop-memory | `396e9c9184a4faa7765dd35125f7c5fb0aadbacd`；本轮检查版本 1.0.5 |
| Octop | main：`30f4aecd2e14e7eeee639b8c6c33c9f404463df8` |
| Octop 平台路径的模型适配源码 | octop-harness `v1.0.11`；仅描述该平台集成 |
| Octop 平台的公开 Memory MCP 桥接 | Octop PR #2887，head：`f258a5be42aa89390f29b2141da5e2b38b011612`；不是独立引擎的发布门槛 |

2026-11-20 核验时，[PR #2887][R6] 仍为 open、未合并；这只描述完整 Octop 的一条对外 MCP 接入路径。独立 `octop-memory` 已提供 Python 库、CLI 和 stdio JSON-RPC bridge，其运行、存储与提炼不等待该 PR。选择复用完整 Octop 的 `/mcp/memory/` 接口时，才另行核对对应部署是否具备该能力。[独立发布声明][R4][R34]

### 2.2 更正：独立引擎、终端客户端与平台桥接是不同层次

前版虽引用了独立引擎，却把 Octop 平台接入路径作为论述主线，并将专家空间、平台模型选择和专家运行状态推广成通用条件，容易造成“PR 未合并，所以记忆系统尚不能独立使用”的误解。本次按用户指出的官方仓库重新核验并纠正；独立能力在上述已检查版本中就存在，并非等待该 PR 才发布。

| 层次 | 已有能力 | 对本项目的含义 |
|---|---|---|
| 独立 `octop-memory` 引擎 | `Memory`、`MemoryService`、存储、提炼、召回、迁移、CLI、stdio bridge；核心依赖不含完整 Octop | 可由 Agent-OS 自有服务直接调用；namespace 与 LLM 由宿主配置，无需先创建 Octop 专家 |
| `plugins/harness/` 官方终端客户端 | 安装器、hooks、transcript 解析，以及可配置 URL/token 的远程 HTTP MCP 调用 | 可复用采集和召回逻辑；接收服务必须实现兼容的工具、鉴权和响应契约 |
| 完整 Octop 平台接入 | 用户、专家、Provider 及管理页面；#2887 增加其对外 Memory MCP 桥接 | 是可选集成路径；仅采用该路径时核查 PR、开关和部署版本 |

独立源码带有本地 FastAPI Dashboard，可查看和维护 SQLite 记忆；它没有完整的团队鉴权及远程捕获/提炼入口，且 Dashboard 模块未包含在发布 wheel 中。已有 stdio JSON-RPC bridge 也不等同于远程 HTTP MCP 服务。应复用引擎与现有界面能力，补齐所选宿主的网络接口、项目权限、持久任务和历史导入，不需要重写提炼引擎。[公共 Python API][R35]、[stdio bridge][R37]、[Dashboard 与打包范围][R38][R34]

## 3. 目标架构与组件职责

以下为建议架构，新增部分需通过实施变更交付。

| 组件 | 建议职责 |
|---|---|
| lingmiao-marketplace | Claude Code/Codex 适配、项目路由、采集与召回、重试状态；避免再次内置完整中央记忆服务 |
| 中央服务宿主（Agent-OS 自有服务或可选 Octop） | 身份和项目权限、网络接口、项目到 namespace 的映射、任务调度与恢复 |
| 独立 octop-memory 引擎 | 复用事件捕获、提炼、候选处理、存储、检索和来源能力；由中央宿主调用 |
| 历史导入页面 | 文件选择、扫描预览、项目映射、批量上传、任务进度与结果展示 |
| 灵妙桌面端 | 在同一退出阶段移除 claude-mem 专用界面与调用链；本机历史自动发现、Git 信息读取及持续同步作为可选增强另行交付 |
| 项目维护者 | 确认冲突、处理过时结论、将通用经验推广到公共空间 |
| LoopForge / WeKnora 等 | 经明确接口贡献任务结果或消费整理后的项目知识 |

```mermaid
flowchart TD
    H["终端 hooks"] --> I["鉴权与项目路由"]
    W["网页历史导入"] --> I
    D["可选桌面采集"] --> I
    I --> E["事件与来源记录"]
    E --> X["服务端提炼任务"]
    X --> C["候选、去重与冲突处理"]
    C --> M["项目记忆"]
    M --> R["按权限召回"]
    R --> H
    M --> P["筛选后进入团队公共经验"]
```

### 3.1 MCP、hooks 和内部 API 的关系

- hooks 决定自动采集与召回的触发时机。
- MCP 是工具接入协议，不承担本机文件授权，也不是必须的导入通道。
- 独立服务可以直接调用 Python `MemoryService`/`MemoryRuntime`；跨进程也可使用 stdio JSON-RPC bridge。这个 bridge 本身不是 MCP 服务。
- 官方终端 hooks 当前使用远程 HTTP MCP；独立服务若实现兼容工具契约可复用客户端，也可显式改造客户端使用自有鉴权 REST。仅提供任意 URL 或启动 stdio bridge 并不能直接互通。
- 历史导入页面可以使用同源鉴权 REST API，复用同一记忆应用层；整个独立服务路线无需等待 Octop 平台的 MCP PR 合并。
- 网页导入、终端接入和桌面采集应共享身份、项目、事件、去重和提炼规则，避免形成三套相互独立的记忆库。

内部 API 的接入仍须校验登录用户和项目权限；“不经过 MCP”不等于跳过授权。新增页面、REST API 和持久化任务属于二开范围。[现有事件应用层][R9]

## 4. 日常采集、召回与模型调用

### 4.1 现有远程终端适配器的机制

本轮检查的 Claude Code 适配器在 `UserPromptSubmit` 召回记忆，在 `Stop` 解析对话追加内容并调用 `memory_capture`。这里的 Stop 是一轮响应结束相关事件，不能理解成用户退出终端后才处理整个会话。客户端负责解析和上传，服务端负责提炼。[适配器说明与上传实现][R5][R7]

上述机制属于 `plugins/harness/` 的远程客户端路线；独立核心库本身不决定本机 hook 触发时机，也不必通过 MCP 才能调用。客户端示例指向 Octop，但 URL 可配置；独立服务仍须按实际工具与响应契约适配，不能将配置项可修改当作已验证兼容。[客户端说明][R5]

Codex 需要单独验证其实际版本、hook 注册与 payload、权限及日志格式；不能只以 Claude Code 路径成功作为兼容验收。

### 4.2 总结发生在哪里

独立引擎的模型请求发生在运行该引擎与 LLM 适配器的宿主进程中；它可以是本机，也可以是服务器。本项目选择集中服务路线，因此在中央宿主调用模型，成员电脑只保留采集和召回适配。

独立模式的已有能力与配置：

- Python `MemoryService` 接受注入的 `LLMClient`；手工保存和词法召回无需模型，自动提炼等流程需要模型适配器。
- 内置 `OpenAICompatClient` 可配置 `endpoint/base_url`、`model`、可选 `model_heavy` 和 `api_key_env` 等参数；bridge 可通过运行配置构造该客户端。
- light/heavy 可以映射到不同模型；未配置 `model_heavy` 时才复用 `model`。不能把某个平台适配器的行为当作独立引擎限制。
- 无需 Octop 专家、Octop Provider 目录或运行中的 Octop 对话，也不会自动继承成员本机 Claude Code/Codex 的登录态或订阅。
- 中央宿主发起模型请求，不代表它必须本地运行模型；实际推理可由外部 API 或自部署模型提供。

本项目的模型凭证只在中央服务配置，浏览器和普通采集客户端不持有该密钥。[独立服务入口][R35]、[模型配置与分层映射][R36]、[bridge 配置][R37]

**可选 Octop 平台集成：**如果采用完整 Octop 作为宿主，可复用该平台已配置的 Provider；本轮检查的 `octop-harness v1.0.11` 模型选择为 `aux_model`、运行中的对话模型、默认模型。这只是该平台路径的行为，不是独立 `octop-memory` 的前置条件。[Octop 模型适配][R10]

### 4.3 增量上传的准确含义

正常追加日志按 session、文件路径和成功确认的字节位置上传新增事件，不会每轮都把所有历史重新传一遍。但需要记录以下边界：

- 读取本地日志可能仍读完整文件后截取新增部分；“增量上传”不等于“增量磁盘读取”。
- 初次接入已有会话、进度丢失、文件变化或重置时，可能重放该会话。
- 请求失败或确认丢失可能引起重复发送，接收端必须幂等。
- 已有适配器不是完整的持久离线任务系统；最后一次上传失败且没有后续触发时，不能承诺自动补齐。
- 解析器可能产生工具调用和工具结果事件；服务端默认不保留某类事件，不等于这些内容没有经过网络。要求不上传的内容应在客户端过滤。

服务端另有已处理事件进度。增量提炼主要针对新增事件，但候选提炼、晋升、实体页更新、Episode 等阶段可能分别调用模型，不能按“一次上传等于一次 LLM 请求”估算成本。[上传器][R7]、[解析器][R8]、[提炼运行时][R9]

### 4.4 建议优化的触发策略

建议把“可靠保存事件”和“调用模型提炼”分开：

- 对话产生后尽快持久化增量事件。
- 常规提炼按会话空闲、批次或阈值合并执行。
- 用户明确要求长期记住的事实可走显式保存流程。
- 项目页或实体页在低频任务中整理，避免每个小批次都重写。
- 召回设置超时与失败降级；记忆服务故障不应阻塞编码主流程。

可靠的任务持久化、去抖和合并调度属于中央宿主的实施范围，不能由引擎的提炼方法推断已经具备。

仅在采用 Octop 平台的 #2887 路径时，其接收新事件后的后台提炼才受该平台专家运行状态约束；停用专家不会自动启动。独立宿主可以直接调度 `MemoryService.extract()`，无须启动 Octop 专家，但仍须配置模型并保证作业可恢复。[独立提炼入口][R35]、[可选 PR 服务实现][R11]

## 5. 项目组织、共享与权限

### 5.1 项目身份

使用平台稳定 `project_id` 作为主标识；Git remote、仓库别名和本地目录用于辅助映射。

同一项目在不同机器、不同盘符或 worktree 中应映射到同一项目。仓库重命名、fork、monorepo 子项目和无法识别的目录，应由明确映射处理，不能仅靠目录名或让模型猜测归属。

### 5.2 第一版的空间映射

独立路线建议由中央宿主维护 `project_id → namespace` 映射，一个项目对应一个稳定 namespace（例如规范化后的 `project_<stable_id>`）。独立 `Memory` 的 namespace 可配置，不必先创建共享 expert，也不要求使用 `agent_<agent_id>`。[公共入口与配置示例][R4][R35]

namespace 提供存储和查询分区，成员授权由中央宿主实现；不能把可自由传入的 namespace 参数直接暴露成未经鉴权的数据访问权。

只有选择完整 Octop 作为宿主时，才可考虑“一个项目对应一个共享 expert”的过渡方案。该平台当前使用 `agent_<agent_id>`，这是宿主的映射选择，不是独立引擎唯一的数据模型。[可选 Octop namespace 实现][R12]

建议组织：

| 范围 | 内容 | 共享方式 |
|---|---|---|
| 项目空间 | 项目历史、决策、约定和开发经验 | 项目成员按权限访问 |
| 团队公共经验 | 经筛选、脱离特定项目也适用的知识 | 显式推广，保留原项目来源 |
| 个人内容 | 个人偏好、与项目无关的讨论 | 独立范围，不默认并入团队项目 |

项目路由须选择经过授权的 namespace，不能只把 `project_id` 写入 payload 就假定检索会自动隔离。跨 namespace 聚合检索、公共经验推广和统一 Project 管理需要中央宿主明确实现。

如果选择 #2887 的 Octop 平台接口，其搜索还没有通用 `project_id/repo/author` 元数据过滤；同一 expert 中仅增加项目标签不足以隔离召回。这一限制描述的是该接口，不表示独立引擎必须通过 expert 组织项目。[可选平台搜索 schema][R11]

### 5.3 项目权限与候选处理

- 中央宿主显式配置项目成员、可读取的 namespace 和允许操作；从登录态/token 确定实际导入者。
- 原作者是来源信息，不能由客户端任意覆盖鉴权身份；个人偏好需要独立范围，不能以排序优先级代替可见性隔离。
- 原始事件和正式记忆分别确定访问范围；共享事实不自动意味着全部原始对话公开。
- 独立引擎的候选可按策略自动晋升，并非全部都需要人工批准。如需“成员贡献材料、维护者确认正式记忆”，应由中央宿主落实写权限和晋升规则。[引擎候选处理][R4]

**仅针对可选 Octop 平台路径的额外核查：**共享 expert 需要显式配置成员组；同一 expert 的个人优先是排序行为，原始记录可经检索/读取访问；#2887 中普通可访问 token 也能调用 `memory_save`。这些规则不能代替 Agent-OS 自有服务的项目授权，也不能推广为独立引擎的固定角色体系。[PR 权限与数据流][R11]

## 6. 历史导入页面

### 6.1 建议的第一版：纯网页入口

建议流程：

1. 成员登录，选择允许导入的目标项目。
2. 在浏览器选择历史目录或多个会话文件。
3. 扫描会话清单，展示可识别的项目、时间、工具与数量；允许排除记录。
4. 把本地目录/仓库映射到平台项目，无法识别的记录等待人工归类。
5. 确认选中内容，分批上传，服务端创建持久化导入任务。
6. 展示接收、解析、提炼、待核对及失败重试状态。
7. 查看候选记忆、冲突项和证据，确认有效结果。

扫描、预览和上传应是明确的不同阶段。原始对话可以先在浏览器生成清单，用户选择开始上传后再发送选中内容。上传尚未完成时关闭页面不能承诺继续上传；服务端已经持久接收的数据可以继续后台提炼。

普通网页只能读取用户选择并授权的文件/目录；不能自行遍历任意本机路径或执行 Git/Claude Code/Codex 命令。使用目录选择能力并提供多文件上传兼容入口，敏感目录和浏览器不支持的情况应给出可操作提示。[浏览器规范][R13][R14]

### 6.2 解析与提炼分工

现有 Python transcript parser 可用于服务端转换历史记录；它不是现成的浏览器模块。前端可先实现识别会话和项目所需的轻量解析；上传前完整过滤、脱敏或详细内容预览，需要相应的浏览器解析适配。

默认建议：本机选择、预览和过滤；服务端完成统一提炼。可选扩展：在本机执行显式提炼任务，仅上传结构化候选与必要证据。后一种需要独立设计，标准 hooks 不会自动调用本机 Claude Code/Codex 做预总结；本机发起模型请求也不等于模型推理本身在本机。

### 6.3 不是所有“导入”命令都导入外部历史

- harness CLI 当前只有安装与卸载；`install --project` 控制安装范围，不是项目记忆导入。
- `import_session/import_content` 提供单个 transcript 文件或文本的解析与写入能力，不会自动扫描团队电脑。
- 核心 CLI 的 `import` 面向 Octop Memory 自己导出的 namespace dump。
- `backfill` 针对已入库的 raw events 回跑提炼，不是外部历史文件扫描器；独立 CLI 的模型参数必须另行配置，不能假定自动复用平台模型。
- 现有单文件 uploader 可以复用解析和分批上报逻辑，但项目筛选、任务清单和批量续传仍需补齐。

因此页面背后需要完整的导入应用逻辑。[解析 API][R8]、[CLI 迁移命令][R15]、[安装器 CLI][R16]

### 6.4 文件实际位于哪里

Claude Code/Codex 在成员电脑运行时，扫描该电脑的历史；在 CloudCLI、SSH 服务器、容器或远程开发节点运行时，历史位于对应环境。远端来源可通过授权导出、服务端接入或运行在来源节点的采集器提供。

灵妙桌面端后续可封装自动发现和文件访问，成员仍通过按钮操作。单纯嵌入网页不会自动获得这些能力，需增加受限的本地接口。本地组件按需运行即可，不要求重新引入常驻 LLM 总结服务，也不强制使用 MCP。

## 7. 历史数据、证据与切换进度

### 7.1 建议的导入记录

以下是待实现的导入契约；不是宣称上游已有完整 schema 或查询界面。

| 字段组 | 建议记录 |
|---|---|
| 项目 | 稳定项目 ID、规范仓库及别名、来源目录映射 |
| 身份 | 实际导入者、原作者声明、客户端/机器来源 |
| 会话 | 来源工具、原始 session/thread、稳定事件 ID、原始顺序 |
| 时间与版本 | 发生时间、导入时间、可获取的 branch/commit |
| 证据 | 原文件或档案引用、哈希、消息/字节范围、必要证据片段 |
| 导入作业 | 批次 ID、解析器版本、确认进度、失败原因、提炼状态 |
| 记忆状态 | 建议/已确认/已执行/已过时、适用范围、替代关系 |

原始事件、候选和正式记忆要区分。助手建议不能直接当成用户决策；先前尝试不能自动当成最终实现。合并项目历史时按事件时间和适用版本处理变化，不以导入时间把旧结论当作最新事实。

现有 L0 payload 可承载额外字段，但其完整显示、结构化检索和 atom 的来源展示仍需验证或扩展。维护导入 manifest，不能仅依赖界面一定展示所有 payload。[捕获及读取实现][R9][R11]

### 7.2 幂等与断点

- 为来源事件建立稳定键，同时处理重试、日志复制、同会话多机来源和文件变化。
- 导入进度在服务端持久确认后推进；重复导入不得重复产生正式记忆。
- 保存上传、解析、提炼、晋升各自状态，区分“上传成功”和“长期记忆可召回”。
- 仅在复用 #2887 平台接口时：其默认每批上限 200 个事件，查重只扫描同 expert/caller/session 范围最多 5000 条 raw；不能据此承诺历史任意规模重跑的完整幂等。这不是独立引擎的通用容量上限；自有服务应定义自己的批量与持久幂等契约。
- 现成 backfill 默认跳过已有候选的会话，也不等于完整的持续增量补提炼队列。

应增加导入账本、持久任务和明确的失败恢复策略。[PR 捕获逻辑][R11]、[回填实现][R17]

### 7.3 与持续采集衔接

每个来源会话记录历史导入的截止位置，随后日常采集从同一水位继续。试点对比期间可以有计划地双写，但应避免同时把两套记忆自动注入同一会话，造成重复上下文及记忆回声。

完整流程须明确：

1. 历史快照与导入截止点。
2. 导入期间产生的新事件如何暂存。
3. 中央系统接管写入与召回的切换点。
4. 旧系统只读保留期。
5. 回退时怎样保留中央独有的新记录，避免跨系统历史断档。

## 8. claude-mem 的退出步骤

### 8.1 2026-11-20 仓库的接入范围（历史清退基线）

以第 2.1 节的历史核验 commit 为准，当时捆绑的 claude-mem 运行时为 13.12.4。以下路径用于说明清退来源，不代表最新 main 仍保留这些资源。新版 claude-mem 的远端配置不能直接视为该捆绑版本已支持。[运行时声明][R18]

| 历史位置 | 基线作用 | 当时确定的切换动作 |
|---|---|---|
| `plugins/lingmiao-ai-bridge/hooks/hooks.json` | worker 启动、会话初始化、工具观测、文件上下文、总结和版本检查 | 按阶段替换/禁用 claude-mem 条目，保留其他 hooks |
| `plugins/lingmiao-ai-bridge/.claude-plugin/plugin.json` | 注册 `cm-mem-search` MCP | 切换检索入口或提供明确的迁移兼容说明 |
| `plugins/lingmiao-ai-bridge/mcp/claude-mem/scripts/version-check.js` | Setup 阶段安装运行依赖并处理版本提示 | 停止新安装继续拉取已退出的本地记忆依赖 |
| `plugins/lingmiao-ai-bridge/mcp/claude-mem/` | 随插件发布的 worker、MCP 及相关运行资源 | 验收后退出默认发布，历史数据单独保留 |
| `plugins/lingmiao-ai-bridge/hooks/cm/` | hooks 辅助资源及 Codex 相关配置 | 同步核对 Claude Code/Codex 的清理范围 |
| `.claude/skills/sync-claude-mem/scripts/sync.sh` | 重建 hooks、MCP、运行资源和 `cm-*` 技能 | 先调整生成/同步源，避免下一次同步恢复旧集成 |
| `plugins/lingmiao-ai-bridge/skills/cm-*/` | 检索、知识代理、说明、时间线、周报、站会等入口 | 决定替换、迁移说明或停用，清理旧工具调用 |
| `plugins/lingmiao-ai-bridge/bin/aib-mem-label.mjs` 及状态栏调用链 | 读取本机 claude-mem 数据库并显示计数 | 改为中央状态或隐藏旧计数，保留其他 HUD 能力 |
| `.claude/skills/plugin-dev-sync/scripts/dev-sync.sh` | 将源码同步到已安装插件缓存，并排除依赖目录 | 分别核对仓库声明与已安装实例；不能假定源码裁剪已清除所有缓存资源 |

该历史基线的 hooks 中核实到 7 个 claude-mem 调用，分布于 PostToolUse、PreToolUse、SessionStart（2 个）、Setup、Stop、UserPromptSubmit。MCP 注册位于 `plugin.json`，不能只寻找 `.mcp.json`。[hooks][R1]、[manifest][R2]、[同步脚本][R3]

该历史基线的状态栏读取本机记忆库；Setup 有独立的依赖安装逻辑；开发同步会保留被排除的依赖目录。三者都须随实际切换核对。[状态栏][R19]、[Setup 安装][R20]、[缓存同步][R21]

迁移时还要搜索安装、构建、打包和用户配置中残留的 `claude-mem`、`cm-mem-search` 与 `cm-*` 引用，逐项判定归属。退出 claude-mem 不应误删 context-mode/ctx 使用的 SQLite 依赖，也不应删除独立的 cmm/codebase-memory 代码图谱能力。[共享依赖声明][R22]、[MCP 清单][R2]

### 8.2 跨仓库范围：lingmiao App

用户已明确：lingmiao App 中针对 claude-mem 的设置和界面也要一并去除。此项与 marketplace 的旧集成退出共同验收，不以按钮隐藏、改名或留下不可用页面作为完成。

本 ADR 保留 claude-mem 专用清退要求；App 的完整初始化、参数保存和会话管理职责由 [ADR-0010](0010-thin-app-and-cloudcli-boundaries.md) 统一约束。旧 PR #20 已关闭未合并，后续从最新主干按新决策实施，不恢复旧分支作为方案基线。

2026-11-20 对 App 主分支的核对表明，“记忆管理”入口会调用本机服务启动命令，页面包含版本徽章、落后提示、重启按钮与 worker Web UI 的 iframe；设置中的初始化步骤及 aib 更新流程也存在记忆依赖修复和 worker 重启逻辑。[入口][R23]、[页面挂载][R24]、[管理面板][R25]、[初始化流程][R29]

以下路径均相对旧版 `ripotala2024/lingmiao` 的备份分支 `backup/legacy-main-2026-12-08` 根目录，属于后续联动实施清单：

| 范围 | 已核实的位置 | 退出要求 |
|---|---|---|
| 用户入口与页面挂载 | `src/components/RightToolbar.tsx`、`src/components/ProjectPage.tsx` | 移除旧 `memory` 工具按钮、挂载分支与相关状态；检查可能残留的选中状态，确保升级后不出现空白页或失效入口 |
| 本地记忆管理界面 | `src/components/DevToolPanel.tsx` | 移除 claude-mem 专用 iframe、状态/版本展示、重启及报错界面；组件是否整体删除由剩余调用情况决定 |
| 设置与初始化步骤 | `src/components/app-settings/lingmiao-init/InitStepList.tsx`、`src-tauri/src/lingmiao_init.rs` | 清理“Bun 运行时（记忆服务依赖）”等专用文案、worker 依赖安装/修复及进度提示；通用运行环境需求另行保留 |
| 服务控制与 IPC | `src-tauri/src/dev_tools.rs`、`src-tauri/src/lib.rs` | 清理 `ensure_claude_mem_running`、`restart_claude_mem`、`claude_mem_status` 的调用与注册，以及不再使用的端口、PID、版本和 worker 定位逻辑 |
| 安装、升级与修复 | `src-tauri/src/lingmiao_init.rs`、`scripts/install_worker.sh`、`scripts/fix-memory-deps.bat` | 取消 aib 更新后自动重启旧 worker；清理脚本中旧插件安装/启动入口；专用修复脚本退出现行分发或归档，不沿用作迁移脚本 |
| 样式、文案与说明 | `src/styles/lingmiao.ts`、`src/i18n.tsx` 及相关说明/测试 | 清理不再使用的 `mem*` 样式、`toolbar.memory` 等旧界面文案，并更新当前使用说明与对应测试 |

设置侧核实到的是初始化/依赖维护项和内嵌 worker 管理界面，不假定存在一组尚未核实的 App 独立模型设置字段。[初始化列表][R26]、[后端服务][R27]、[IPC 注册][R28]、[遗留安装与修复脚本][R30][R31]、[样式与文案][R32][R33]

实施边界：

- 本 ADR 的 App 移除范围是 claude-mem 专用功能。通用终端、项目管理、CloudCLI、其他工具所需的 Node/Bun 环境不能随名称匹配一并删除；其职责调整以 ADR-0010 为准。
- 同步检查初始化、插件更新、远程开发机配置和修复流程，避免删除界面后仍自动重装或拉起 worker；仍有必要的旧版本兼容清退应明确为迁移逻辑。
- 用户历史数据、旧库和必要备份按迁移保留策略处理，不能把 UI 删除附带实现为数据清空。
- 中央“项目记忆/历史导入”若在 App 提供入口，应作为新的功能接入中央 API，不保留旧 localhost worker 调用作为隐式兜底。
- 实际发布需记录 marketplace 与 App 的配套版本，并验证混合版本升级路径；当前记录的是退出范围，尚未修改 App 运行代码。

### 8.3 分阶段执行

| 阶段 | 工作 | 结束条件 |
|---|---|---|
| P0：建立基线 | 盘点旧数据与接入点，保存可恢复备份；选择同一项目、两名成员的样本 | 记录来源、版本、现有可召回知识和备份恢复办法 |
| P1：验证中央记忆 | 固定可运行版本，接入模型、项目空间和权限；验证最小 capture/提炼/recall | 两个客户端能看到符合权限的同项目记忆，有来源可追溯 |
| P2：历史导入 | 完成页面、导入 API、任务与项目映射；导入小批真实会话 | 进度可恢复、无重复、项目正确、决策可核对 |
| P3：持续增量 | 接入 Claude Code/Codex hooks，衔接历史水位，验证离线恢复和召回降级 | 历史与新增记录连续，编码主流程不被记忆故障阻塞 |
| P4：切换默认入口 | 根据验收决定停止旧写入/注入，修改同步源、hooks、MCP、技能和状态栏；联动 lingmiao App 移除专用设置、界面及服务调用 | 两个仓库的配套版本通过验收；App 初始化、更新及再次同步不会恢复旧 worker；新默认路径可用 |
| P5：收尾 | 更新安装/使用文档与发布记录，结束对比；按确定的保留策略处理旧资源 | 回退记录完整，旧资源退出有据可查 |

本表为实施顺序，不是已完成清单。此前讨论的 claude-mem 中央服务路线仍作为备选，不为试点同时建设两套正式中央记忆平台。

### 8.4 旧数据如何处理

- 优先导入可追溯的原始开发对话，已有 claude-mem 摘要可作为补充候选或只读档案。
- claude-mem 数据不能直接视为 Octop 的 namespace dump；需要转换与来源标注。
- 保留旧数据和配置的可恢复备份；不要把停止采集与删除数据合并成同一步。
- 若只剩摘要，记录信息缺失，不能宣称恢复了全部原始证据。
- 回退恢复旧入口时保留中央新增数据及导出能力，明确后续如何补齐时间差。

## 8.5 灵妙 Agent Harness PR #2 实施状态（2026-11-20 历史记录）

灵妙 Agent Harness [PR #2](https://github.com/ripotala2024/lingmiao-marketplace/pull/2) 已合并以下轻量中央客户端能力：

- `hooks/octop-memory/` 包含项目映射、Claude Code/Codex JSONL 解析、脱敏、MCP transport、上传水位、失败队列、召回、显式保存和状态诊断。
- `hooks/hooks.json` 移除本机 Worker、旧 `cm` hook 命令，并挂载中央召回与 Stop 采集。`context-mode`、`cmm/codebase-memory` 及其他独立 hooks 保留。
- 删除本插件捆绑的 `mcp/claude-mem/`、`hooks/cm/`、`cm-*` skills 和 `sync-claude-mem` 同步源。历史数据库不由插件升级删除。
- `hooks/octop-memory/import.html` 提供浏览器目录授权、扫描预览、项目映射、选择上传、进度、候选和失败项。页面包含 mock 模式。
- 服务端接口契约写入 `docs/memory/octop-memory-client.md`，采用独立 `octop-memory` 1.0.5/harness 版本锚点 `396e9c9184a4faa7765dd35125f7c5fb0aadbacd`。

PR #2 实现分支当时通过本地解析和 MCP mock 测试，未提供与真实服务对接的地址/token。**后续已经有独立服务部署及服务端合成 API 测试（见前述 infra 记录），但并未因此自动证明灵妙 Agent Harness 的 capture/recall/hooks 到真实服务的联调通过；当前服务记录仍注明未配置模型，不能声称自动提炼完成。**本节中的 `hooks/octop-memory/` 为历史路径，当前实现已移至 `providers/octop-memory/`。lingmiao App 的旧记忆界面和服务控制属于配套仓库版本，其状态见顶部复核结论。

## 9. 验收与回退

### 9.1 建议验收场景

| 场景 | 通过标准 |
|---|---|
| 多人同项目 | 两名成员不同路径下的历史映射到同一项目，来源身份正确 |
| 多项目 | 未授权或不相关项目不会因标签混用进入召回；公共经验有来源 |
| 跨工具 | Claude Code、Codex 的有效事件、会话顺序与时间被正确解析 |
| 历史与增量 | 导入后继续旧会话和开启新会话，记录连续且无重复 |
| 决策演变 | 助手建议、用户确认、已执行与过时结论可区分 |
| 来源追溯 | 关键记忆可定位到原始事件或保留档案，能够修正错误提炼 |
| 故障恢复 | 上传中断、确认丢失、服务重启后可续跑；最后一批失败不会永久静默丢失 |
| 编码体验 | 召回超时有降级，后台采集/提炼不拖住主要交互 |
| 成本 | 统计导入量、模型调用、token、失败重试和有效记忆数量；按实际数据决定预算 |
| 旧集成退出 | 全新安装、升级及上游同步后都不再自动启用已退出的 claude-mem 入口 |
| App 界面退出 | 旧记忆按钮、管理 iframe、重启/版本提示和专用设置不再出现；旧选中状态不会造成空白页或失效操作 |
| App 后台退出 | 启动、初始化、插件更新和修复操作不再自动安装或拉起旧 worker；无悬空 IPC 调用，通用运行环境和其他工具正常 |

先用少量真实历史建立人工核对样本，再扩大范围。与旧系统比较捕获覆盖、有效召回及噪声，而不以“上传接口返回成功”代替验收。延迟和成本阈值在试点前按团队需求设定，本文不填未经测量的性能数字。

### 9.2 回退触发与操作原则

若出现不可恢复的记录缺失、项目权限混淆、关键知识召回明显退化或持续阻塞开发，暂停扩大范围，恢复已记录的旧入口版本或切到明确的无记忆降级模式。

回退要保留中央新数据、导入账本和失败样本，记录原因及影响时段。回退演练通过前，不删除旧库及必要配置；恢复配置时避免两套自动注入同时生效。旧数据目录与插件安装目录分别管理，中央新 schema 的数据不得直接覆盖进旧 SQLite。

## 10. 待实施时确认的事项

- 固定独立 octop-memory 的可维护版本；明确中央服务宿主及 HTTP MCP/REST 接口契约。仅选择完整 Octop 集成时，另行核查平台桥接 PR 和部署版本。
- 项目成员、维护者、原始记录访问与正式记忆写入的具体权限规则。
- 试点项目、历史时间范围、默认上传的事件类型与来源保留期。
- 中央宿主的 LLM 配置、是否区分轻重模型、调用预算、批处理策略和失败恢复目标。
- 项目空间与团队公共经验的推广流程；是否需要首期跨项目聚合检索。
- 页面在中央记忆服务、Agent-OS 门户或可选 Octop 集成中承载；不因使用独立引擎而强制放入 Octop，灵妙增强功能另行确定。
- 试点通过后，claude-mem 的兼容期、默认切换版本与旧数据保留安排。
- marketplace 与 lingmiao App 联动退出的配套发布版本、混合版本升级行为和回退验证。

这些是后续联调和发布参数。本次文档更新只同步已取得的部署与代码证据，不执行远端上传、模型配置、卸载、生产切换或历史数据删除。

## 10.1 当前真实剩余工作（2026-11-22 核对）

1. 给测试宿主配置受控的 OpenAI-compatible 提炼模型，分别验证 capture 后的 extract/晋升/recall；记录耗时、错误与成本。
2. 以 PR #26 的 REST 客户端适配连接独立服务，进行真实 Claude Code、Codex 分宿主联调；验证在线/离线、上传水位、超时、失败重试、项目映射与权限隔离，保留可查证的报告。REST mock 通过不能代替此项。
3. 实现网页历史导入到 Agent-OS REST 的鉴权和持久导入任务接入，再通过真实（或取得授权的脱敏）历史对话验收幂等、进度恢复、项目成员共享、来源追踪与记忆质量。当前 MCP/mock 页面和服务端独立 API 记录不能证明网页导入链路完成。
4. 合并并验收 [lingmiao App PR #20](https://github.com/ripotala2024/lingmiao/pull/20)（本次复核仍为 open），验证旧入口、IPC、安装升级与插件同步没有残留。
5. 旧 claude-mem 本地数据库的可恢复备份、历史对比与回退演练未见完整验收记录，**不得自动删除用户旧数据**。

**证据层级**：灵妙 Agent Harness PR #2（基础客户端代码） / PR #26（REST 适配，合并和测试状态见实施记录） / infra PR #10、#11（服务部署和服务端合成验证） / App PR #20（未合并）彼此独立，禁止将“服务端接口成功”写成“真实跨端记忆链路完成”。

## 11. 修订记录

| 日期 | 记录 |
|---|---|
| 2026-11-20 | 首次整理：集中化目标、Octop 候选及 PR 边界、服务端模型与增量机制、纯网页历史导入、项目与权限映射、claude-mem 退出及验收回退。 |
| 2026-11-20 | 按用户补充纳入 lingmiao App：核对并记录专用设置、记忆管理界面、IPC、初始化/升级自动拉起和修复脚本的联动退出范围。 |
| 2026-11-20 | 按用户纠正重新核实独立 octop-memory：取消将 #2887、共享 expert、Octop Provider/运行状态作为通用前置条件；明确引擎、客户端与平台桥接边界，补充直接 namespace、独立模型配置及宿主适配要求。 |
| 2026-11-20 | 灵妙 Agent Harness 分支 `feat/centralized-octop-memory` 落地客户端、hooks、历史导入页和旧 worker 退出，后由 PR #2 合并。 |
| 2026-11-21 | 复核灵妙 Agent Harness PR #2、App PR #20、infra PR #10/#11：独立服务已部署并完成服务端合成 API 验证；真实 LLM 提炼、灵妙 Agent Harness/App 端到端联调与历史迁移尚待验收。 |
| 2026-11-22 | 复核当前 Provider 路径和测试、PR #26 REST 适配及外仓 PR 状态；区分 Node 客户端适配、尚未实现的网页 REST / 持久任务接入与真实跨端验收，标清旧路径和版本为历史基线。 |
## 12. 证据与参考

以下源码链接固定到本轮检查版本；上游升级后需复核。浏览器规范链接指向官方维护页。源码核查不等同于已在团队环境完成集成测试。

- [R1：本仓库 hooks 配置][R1]
- [R2：本仓库插件 manifest 与 MCP 注册][R2]
- [R3：claude-mem 同步与重建脚本][R3]
- [R4：Octop Memory 独立引擎说明][R4]
- [R5：官方终端适配器说明][R5]
- [R6：公开 Memory MCP PR #2887][R6]
- [R7：单文件增量上传实现][R7]
- [R8：历史 transcript 解析与导入 API][R8]
- [R9：事件捕获、增量提炼与读取运行时][R9]
- [R10：服务端记忆模型选择][R10]
- [R11：PR 中的公开 Memory MCP 接口与权限][R11]
- [R12：Octop 按 expert 创建 namespace][R12]
- [R13：File System Access 规范][R13]
- [R14：浏览器目录访问与兼容方式][R14]
- [R15：记忆 dump 导入与 backfill CLI][R15]
- [R16：harness 安装器 CLI][R16]
- [R17：已入库历史回填实现][R17]
- [R18：历史基线捆绑的 claude-mem 运行时版本][R18]
- [R19：本机记忆计数与状态栏][R19]
- [R20：claude-mem Setup 安装逻辑][R20]
- [R21：插件开发缓存同步脚本][R21]
- [R22：context-mode/ctx 原生依赖声明][R22]
- [R23：App 右侧记忆入口][R23]
- [R24：App 项目页的记忆面板挂载][R24]
- [R25：App 本地记忆管理界面][R25]
- [R26：App 初始化步骤列表][R26]
- [R27：App claude-mem 服务控制][R27]
- [R28：App Tauri IPC 注册][R28]
- [R29：App 初始化、插件升级与依赖修复][R29]
- [R30：远程开发机安装脚本中的旧记忆入口][R30]
- [R31：App 旧记忆依赖修复脚本][R31]
- [R32：App 记忆面板样式][R32]
- [R33：App 记忆入口文案][R33]
- [R34：独立引擎依赖、CLI 入口与打包范围][R34]
- [R35：与传输无关的 MemoryService 公共入口][R35]
- [R36：独立 OpenAI-compatible 模型配置与轻重模型映射][R36]
- [R37：独立 stdio JSON-RPC bridge 及运行配置][R37]
- [R38：源码版 Dashboard 的 SQLite 读写与 API 范围][R38]

[R1]: https://github.com/ripotala2024/lingmiao-marketplace/blob/8372fa77d4cc5e3c591cd44ed4bcd29671869665/plugins/lingmiao-ai-bridge/hooks/hooks.json
[R2]: https://github.com/ripotala2024/lingmiao-marketplace/blob/8372fa77d4cc5e3c591cd44ed4bcd29671869665/plugins/lingmiao-ai-bridge/.claude-plugin/plugin.json
[R3]: https://github.com/ripotala2024/lingmiao-marketplace/blob/8372fa77d4cc5e3c591cd44ed4bcd29671869665/.claude/skills/sync-claude-mem/scripts/sync.sh
[R4]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/README.md
[R5]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/plugins/harness/README.md
[R6]: https://github.com/TencentCloud/Octop/pull/2887
[R7]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/plugins/harness/octopmemory_harness/hook_scripts/lib/octop_ingest.py
[R8]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/plugins/harness/octopmemory_harness/transcript.py
[R9]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/src/octop_memory/application/runtime.py
[R10]: https://github.com/TencentCloud/octop-harness/blob/v1.0.11/src/octop_harness/memory/llm_client.py
[R11]: https://github.com/TencentCloud/Octop/blob/f258a5be42aa89390f29b2141da5e2b38b011612/src/octop/infra/agents/memory_mcp.py
[R12]: https://github.com/TencentCloud/Octop/blob/30f4aecd2e14e7eeee639b8c6c33c9f404463df8/src/octop/infra/agents/memory/backend.py
[R13]: https://wicg.github.io/file-system-access/
[R14]: https://developer.chrome.com/docs/capabilities/web-apis/file-system-access
[R15]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/src/octop_memory/adapters/cli/migration_cmd.py
[R16]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/plugins/harness/octopmemory_harness/cli.py
[R17]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/src/octop_memory/operations/migration/backfill.py
[R18]: https://github.com/ripotala2024/lingmiao-marketplace/blob/8372fa77d4cc5e3c591cd44ed4bcd29671869665/plugins/lingmiao-ai-bridge/mcp/claude-mem/package.json
[R19]: https://github.com/ripotala2024/lingmiao-marketplace/blob/8372fa77d4cc5e3c591cd44ed4bcd29671869665/plugins/lingmiao-ai-bridge/bin/aib-mem-label.mjs
[R20]: https://github.com/ripotala2024/lingmiao-marketplace/blob/8372fa77d4cc5e3c591cd44ed4bcd29671869665/plugins/lingmiao-ai-bridge/mcp/claude-mem/scripts/version-check.js
[R21]: https://github.com/ripotala2024/lingmiao-marketplace/blob/8372fa77d4cc5e3c591cd44ed4bcd29671869665/.claude/skills/plugin-dev-sync/scripts/dev-sync.sh
[R22]: https://github.com/ripotala2024/lingmiao-marketplace/blob/8372fa77d4cc5e3c591cd44ed4bcd29671869665/plugins/lingmiao-ai-bridge/hooks/package.json
[R23]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/src/components/RightToolbar.tsx
[R24]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/src/components/ProjectPage.tsx
[R25]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/src/components/DevToolPanel.tsx
[R26]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/src/components/app-settings/lingmiao-init/InitStepList.tsx
[R27]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/src-tauri/src/dev_tools.rs
[R28]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/src-tauri/src/lib.rs
[R29]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/src-tauri/src/lingmiao_init.rs
[R30]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/scripts/install_worker.sh
[R31]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/scripts/fix-memory-deps.bat
[R32]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/src/styles/lingmiao.ts
[R33]: https://github.com/ripotala2024/lingmiao/blob/bead5974ddc26297f9712bc6031f4012f0f414f2/src/i18n.tsx

[R34]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/pyproject.toml
[R35]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/src/octop_memory/service.py
[R36]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/src/octop_memory/ports/llm/openai_compat.py
[R37]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/src/octop_memory/adapters/bridge/server.py
[R38]: https://github.com/TencentCloud/octop-memory/blob/396e9c9184a4faa7765dd35125f7c5fb0aadbacd/src/octop_memory/adapters/dashboard/server.py
