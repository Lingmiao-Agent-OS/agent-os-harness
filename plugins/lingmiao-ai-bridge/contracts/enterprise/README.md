# 企业模型与 MCP 运行时装配

依据 [Core PR #9](https://github.com/Lingmiao-Agent-OS/agent-os-core/pull/9)，CloudCLI 验证企业身份、运行实例、项目、有效授权、网关地址及宿主隔离后，调用 `enterprise-runtime.mjs`。Harness 生成本次启动的配置差异，不修改文件，不接收密钥，不负责授权或登录。原有 `enterprise-mcp-preview.mjs` 保留只读预览接口，不能单独启用企业连接。

```js
import { CONTRACT, planEnterpriseRuntime } from './enterprise-runtime.mjs';

const overlay = planEnterpriseRuntime({
  mode: 'enterprise',
  host: 'codex',
  executionScope: 'isolated-session',
  trustedOrigin: 'https://gateway.example.test',
  existingServers: inspectedServers,
  existingProviders: inspectedProviders,
  profile: { contract: CONTRACT, model: authorizedModel, mcp: true }
});
```

- 仅接受 `agentos/enterprise-runtime/v1`。模型未授权时传 `model: null`，未授权 MCP 时传 `mcp: false`。网关使用独立核实的 HTTPS 源，配置不接受请求头、地址或命令。模型名称和 MCP 授权须取自服务端有效权限，网关仍需逐请求执行 ACL。
- `personal` 返回 `skip`。企业模式遇到共享账号、配置读取失败、同名配置冲突、无可用授权等返回 `blocked`。调用方需中止本次企业启动，不得回退到共享凭证。
- `ready` 表示可供宿主使用的差异已生成。CloudCLI 只合入本次启动所需字段，保留用户的 MCP、模型配置、Playwright、Context Mode、codebase-memory、CNB Skill 等。关闭该实例即丢弃覆盖层，每次重新装配都从原始配置开始。
- `config` 是 Claude Code 的 MCP JSON 或 Codex 的 TOML 对象差异。`env` 只含非敏感环境变量。`credentialEnv` 给出模型与 MCP 各自的变量名，仅由受控运行环境向对应子进程注入独立短期凭证。不得写进配置、命令行、日志、聊天或父进程环境。
- CloudCLI 必须确认工作区配置、工具、子进程及其他用户不能读取、转发或覆盖凭证，清除冲突的个人认证，拒绝未经验证的运行环境。运行身份标识 `local-user` 或 `isolated-session` 本身不能证明隔离。环境变量不会随外部凭证更新自动刷新。撤权、退出或续期时须由调用方终止旧会话并按最新授权重建，服务端同步使旧凭证失效。

## 验收

```sh
node --test tests/aib-core/enterprise*.test.mjs
# 另需 PATH 中有 openssl、claude 和 codex
node --test tests/aib-core/fixtures/enterprise-native.mjs
```

独立验收使用临时 HOME、回环 HTTPS 服务和模拟凭证。Claude Code 实测模型请求、MCP 初始化和工具列表的分离认证，其中的 Codex 检查覆盖原生配置解析。测试专用 Claude 进程禁用其他工具，避免外部连接。实际部署仍需验证旧工具共存、真实 Magpie、员工与项目隔离、续期、长连接撤销和子进程防泄漏。

### 可选的 Codex 请求回归

在仓库根目录运行以下命令。需要 Node.js 20 或以上、OpenSSL 3 和 `codex-cli 0.172.0-alpha.2`。此测试使用实验性 app-server 协议，版本不匹配时会在启动会话前失败。

```sh
node --test tests/aib-core/fixtures/enterprise-codex.mjs
```

每个用例使用独立的临时 HOME、CODEX_HOME、测试 CA 和两枚随机凭证。只启动只读、无工作区访问的临时会话，禁用模型供应方回退。回环 HTTPS 服务只接受对应用途的凭证。正向检查 Responses 流式回复、MCP 初始化、工具发现和模拟调用。交换凭证时两个端点均应拒绝，工具不可见且模型请求返回 403。测试同时扫描请求正文与子进程输出，结束时清理临时目录。

这是单独运行的本地验证，常规 CI 无需安装 Codex 或连接外部模型。带工作区的完整会话、真实 Magpie 和员工身份隔离仍需另行验收。
