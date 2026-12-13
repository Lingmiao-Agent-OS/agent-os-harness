# 企业 MCP 装配预览契约

候选状态：只读计划，不能作为正式配置 schema 或认证协议。依据 [Core PR #9](https://github.com/Lingmiao-Agent-OS/agent-os-core/pull/9)。

CloudCLI 负责验证企业身份、运行实例、有效授权和可信网关地址，再调用本模块构造 Claude Code/Codex 的原生 MCP 条目候选。Harness 不直接修改文件，不安装新插件，不注入真实凭证，不联系 Magpie。APP 不重复持有配置权威。

- 仅接受由调用方独立核实的 HTTPS origin 及固定 Magpie hub 路径；拒绝自报地址、URL 凭证和查询参数。
- 只接收最小预览 profile，不接收 Token、任意 Header、命令等。返回的环境变量名不是有效凭证。
- 个人模式不启用；共享运行账号等未隔离环境禁止产生企业配置候选。
- 同名现有 MCP 或未读到配置时阻塞，不覆盖用户设置；既有 Context Mode、codebase-memory、image-mcp、CNB Skill 不变。
- 输出 `activation: NOT_VERIFIED`，不存在已应用、已登录或已授权的语义。

验收：
```sh
node --test tests/aib-core/enterprise-mcp-preview.test.mjs
```

正式实现前需联调 Console 可信配置来源、服务端身份/项目校验、密钥签发/撤销、隔离运行时、Claude Code/Codex 的认证变量及动态刷新行为、配置归属回执和幂等更新回滚。预览输出不得直接作为启动命令或生产配置使用。模型配置仍由既有 provider 管理，后续在同一授权契约下单独实现。
