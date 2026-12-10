# 中央 Octop Memory 客户端

灵妙 Agent Harness 已把本机 `claude-mem` Worker 替换为轻量客户端。客户端只负责项目身份映射、终端事件解析、脱敏、增量水位、失败队列和召回注入。事件提炼、候选记忆、权限和 LLM 调度由中央服务负责。

## 上游复用

实现参考并复用了 `TencentCloud/octop-memory` 的 harness 设计，固定核对版本为 `396e9c9184a4faa7765dd35125f7c5fb0aadbacd`，对应独立引擎 1.0.5。复用点包括：

- Claude Code `UserPromptSubmit → memory_search`、`Stop → memory_capture` 的生命周期。
- Codex 使用独立 hook 配置和 rollout JSONL 解析。可运行 `node plugins/lingmiao-ai-bridge/providers/octop-memory/install-codex.mjs` 幂等写入用户 `config.toml`，不会替换其他 hooks。
- 逐会话 transcript 字节水位，只在成功或已持久化到失败队列后推进。
- MCP JSON-RPC `tools/call`、Bearer token、SSE `data:` 响应兼容。
- 解析在客户端完成，中央服务接收已分型的事件。

本插件的适配层位于 `plugins/lingmiao-ai-bridge/providers/octop-memory/`。没有把完整 Octop 平台、Expert、Provider 或服务端模型代码复制进灵妙 Agent Harness。

## 配置

客户端优先读取环境变量，其次读取项目根 `.octop-memory.json`，再读取用户目录配置。凭据只在运行时提供，不能提交配置文件。

| 配置 | 作用 |
|---|---|
| `OCTOP_MEMORY_MCP_URL` | 中央 Memory MCP/JSON-RPC 地址（兼容服务） |
| `OCTOP_MEMORY_PROTOCOL` | `mcp` 或 `rest`，Agent-OS 当前宿主使用 `rest` |
| `OCTOP_MEMORY_API_URL` | REST 宿主地址，例如 `https://memory.agent-os.lingmiaoai.com` |
| `OCTOP_MEMORY_MCP_TOKEN` | MCP 用户级访问令牌，只用于 MCP 传输 |
| `OCTOP_MEMORY_API_TOKEN` | REST 宿主访问令牌，只用于 REST 传输 |
| `OCTOP_MEMORY_TOKEN` | 当前选定协议的通用令牌；优先级低于该协议专用令牌 |
| `OCTOP_MEMORY_TOKEN_HEADER` | 默认 `Authorization`（Bearer）；REST 也可显式使用 `X-API-Key` |
| `OCTOP_MEMORY_PROJECT_ID` | 稳定项目 ID，跨机器共享时建议显式设置 |
| `OCTOP_MEMORY_NAMESPACE` | 中央 namespace，默认按项目 ID 推导 |
| `OCTOP_MEMORY_USER_ID` | 当前成员身份，用于来源和授权 |
| `OCTOP_MEMORY_STATE_DIR` | 客户端水位、失败队列和诊断日志目录 |
| `OCTOP_MEMORY_TIMEOUT_MS` | 召回超时，默认 2500ms |
| `OCTOP_MEMORY_CAPTURE_TIMEOUT_MS` | 上传超时，默认 5000ms |
| `OCTOP_MEMORY_RETRIES` | 网络重试次数，默认 2 |
| `OCTOP_MEMORY_CROSS_PROJECT` | MCP 模式下授权后设为 `1` 才请求跨项目经验检索；当前 REST 适配只请求指定项目 |

不配置 URL 或 token 时，所有 hooks 立即退出，其他插件功能继续运行，也不会安装或启动旧 Worker。

## Agent-OS 当前 REST 宿主连接

Agent-OS 测试机当前提供的是独立 REST 宿主，不是 MCP JSON-RPC endpoint：

- 地址：`https://memory.agent-os.lingmiaoai.com`
- 健康检查：`GET /health`
- OpenAPI：`https://memory.agent-os.lingmiaoai.com/openapi.json`
- Swagger：`https://memory.agent-os.lingmiaoai.com/docs`
- 引擎：`octop-memory==1.0.5`

本机 Harness 使用 REST 宿主时设置：

```sh
export OCTOP_MEMORY_PROTOCOL=rest
export OCTOP_MEMORY_API_URL=https://memory.agent-os.lingmiaoai.com
export OCTOP_MEMORY_API_TOKEN=<由运维或管理员分配的 Bearer token>
export OCTOP_MEMORY_PROJECT_ID=<项目稳定 ID>
export OCTOP_MEMORY_USER_ID=<项目成员 ID>
```

也可以将 `OCTOP_MEMORY_API_TOKEN` 换成已有的 `OCTOP_MEMORY_TOKEN`。两个协议同时配置时，REST 优先使用 API token，MCP 优先使用 MCP token；不会把另一协议的专用 token 发送给当前服务。不要把 token 写入项目文件或提交到 Git。当前宿主的项目授权由服务端 token 映射决定，不能只靠客户端填写任意 project ID。

REST 调用映射如下：

| Harness 操作 | Agent-OS REST 接口 |
|---|---|
| capture | `POST /v1/projects/{project_id}/capture` |
| save | `POST /v1/projects/{project_id}/save` |
| 服务端 search（Node 客户端不直接调用） | `GET /v1/projects/{project_id}/search?q=...` |
| recall | `GET /v1/projects/{project_id}/recall?q=...` |
| get | `GET /v1/projects/{project_id}/get?path=...` |

capture 的确认契约已核对 [Agent-OS REST 宿主源码（固定版本 c66b5e9）](https://github.com/Lingmiao-Agent-OS/agent-os-infra/blob/c66b5e9df3b8beae96b8fdec64950d8b97a8e2e7/compose/dev/octop-memory-host/app.py)：必须返回 HTTP 202、非空 `job_id`、`status: queued`，以及非负整数 `accepted` 和 `duplicates`，两者之和等于提交事件数。它们是数量，不是事件 ID 列表。客户端只有在整批得到持久入队或重复确认后才移出本地失败队列；返回的 `accepted` 只统计新接收事件。无效 JSON、错误状态或不完整确认会保留队列供后续重试。

上传作业可通过服务端 `GET /v1/jobs/{job_id}` 查询。capture 入队不代表提炼完成，LLM extract 是另一个显式任务，本客户端不会因为上传成功就报告模型提炼成功。

本次 REST 适配覆盖 Node 客户端及使用它的 hooks/CLI。`import.html` 仍使用 MCP/mock 协议，浏览器页面的 REST 历史导入、CORS 和真实数据联调尚未完成。

## 项目映射

默认使用 `git remote.origin.url` 的规范化值计算稳定 ID。没有远程仓库时才使用本机路径，因此多人共享项目时应设置 `OCTOP_MEMORY_PROJECT_ID` 或在中央服务分配后写入团队的私有运行环境。分支和 worktree 作为事件来源元数据保留，不改变项目 namespace。

## 服务接口契约

客户端支持 MCP JSON-RPC 和 Agent-OS REST 两种传输。下列工具参数是 MCP 契约，包含 `project_id`、`namespace` 和可选 `user_id`。REST 使用上表路径中的 `project_id`，namespace 和授权身份由服务端项目映射及 token 决定；来源成员只作为元数据传入。两种传输都要求服务端执行最终项目授权，客户端配置不能替代权限校验。

### `memory_capture`

```json
{
  "project_id": "project_demo",
  "namespace": "project_demo",
  "user_id": "user_123",
  "source": "claude-code",
  "session_id": "cc:session-1",
  "idempotency_key": "sha256-of-event-ids",
  "events": [
    {
      "event_id": "claude-code:line-10:...:user_message",
      "event_type": "user_message",
      "content": "已脱敏的文本",
      "occurred_at": "2026-11-20T12:00:00.000Z",
      "source": "claude-code",
      "session_id": "cc:session-1",
      "project_id": "project_demo",
      "namespace": "project_demo",
      "payload": {"branch": "main", "worktree": "[REDACTED]"}
    }
  ]
}
```

成功响应建议返回 `accepted_event_ids`、`duplicates`、`queued` 和可选 `candidates`。服务端必须按 `event_id` 和 `idempotency_key` 幂等处理。

### `memory_search` / `memory_recall`

```json
{
  "project_id": "project_demo",
  "namespace": "project_demo",
  "user_id": "user_123",
  "query": "如何部署中央记忆",
  "max_results": 5,
  "include_sources": true,
  "cross_project": false
}
```

响应使用 `hits`、`memories` 或 `results` 之一。每项至少应有 `id`、`snippet`、`source`、`occurred_at` 和 `project_id`。跨项目结果必须经过服务端授权，客户端不会自行扩大范围。

### `memory_get`

使用 `{project_id, namespace, user_id, locator, include_evidence:true}` 获取原文或证据。召回注入只放摘要，不自动读取完整原文。

### `memory_save`

显式保存使用 `{project_id, namespace, user_id, content, kind, title, source, session_id, evidence}`。`kind` 默认 `Decision`。服务端负责提炼和来源关联，客户端仍会做凭据脱敏。

## 故障和安全行为

- 每次召回请求受配置的超时限制，总时长还包括最多 `retries + 1` 次尝试及有限退避；失败后返回降级结果。
- 上传失败的脱敏事件保存在用户状态目录，下一次 Stop 先重试队列。文件采用临时文件加原子替换。
- 服务器返回 4xx 不会重试，网络错误、超时和 5xx 按有限次数退避；REST 的错误或不完整成功响应不会被视为已确认的上传。
- 事件 ID、会话路径水位和导入账本用于重复上传去重。服务端仍需执行最终幂等。
- 过滤私钥、常见 API key、Bearer token、密码和秘密字段。召回注入标记会从后续上传中丢弃，避免回声污染。
- 日志不写 token，状态命令只显示 endpoint 是否配置、项目 ID、namespace、队列数和水位数量。

## 真实联调状态

2026-11-22：仓库的 MCP/REST mock 测试覆盖上传、重复批次、重试和队列恢复、错误确认、凭据选择、项目请求及召回/save/get。既有 [服务端部署记录](https://github.com/Lingmiao-Agent-OS/agent-os-infra/blob/main/docs/deployments/octop-memory.md) 记载独立引擎 1.0.5 的公网健康检查和合成 API 验证；它不是本次客户端真实联调证据。

真实项目 token 的 capture、recall、save、get、项目授权隔离和 Claude Code/Codex 跨端链路仍需单独验收。真实模型提炼、浏览器 REST 历史导入、生产 CORS、历史与增量衔接也没有因 mock 测试通过而完成。
