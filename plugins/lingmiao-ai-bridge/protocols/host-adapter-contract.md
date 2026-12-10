# Host Adapter 只读契约 v1

本契约把三宿主 Host Adapter 的版本、加载、能力、事件和维护观察统一为只读 JSON。它不提供安装器、服务管理器或会话恢复权威。

## 归属边界

- APP 负责桌面 UI，以及 Claude Code/Codex 的安装和更新入口。
- CloudCLI 负责官方 CLI、服务、运行时、会话和索引。
- Harness 负责 AI 诊断、安装编排、研发组件治理、恢复和验证。
- Host Adapter 只读取观察结果。update.owner 应记录实际入口的拥有方，APP 管理的更新使用 app。
- Codex、Cursor 未提供可证明的更新入口时必须写 NOT_RUN 或 BLOCKED，不能猜测命令。

## 契约

机器契约位于 contracts/host/host-adapter.schema.json，验证器位于 contracts/host/validate-host-adapter.mjs。

顶层记录至少包含：

- contract：固定为 aib/host-adapter/v1
- host：claude、codex 或 cursor
- scope：项目、工作树、用户或系统范围
- source：观察来源及 40/64 位候选 revision
- version：当前/可用版本、通道和制品摘要
- loadedState：loaded、stale、missing 或 unknown
- capabilities：load、reload、update、events、mcp 的支持状态
- events：六个 AIB 事件的声明、观察状态和证据引用
- update：更新入口拥有方、状态、入口标识和重启要求
- rollback：回退是否支持、状态及回退收据引用
- verificationStatus：对外统一使用 PASS、FAIL、SKIPPED、NOT_RUN、BLOCKED

contractDigest 是去除自身字段后对记录进行 canonical digest 的 SHA-256。候选参数传给验证器时，source.revision 必须与候选一致。未来时间、未知事件、缺少加载状态或缺少回退语义都应阻断。

## 示例

~~~json
{
  "contract": "aib/host-adapter/v1",
  "host": "claude",
  "scope": { "kind": "project", "id": "project-1", "projectRoot": "/workspace/project" },
  "source": { "kind": "plugin", "id": "aib", "revision": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" },
  "observedAt": "2026-11-27T16:00:00Z",
  "version": { "current": "3.0.4", "available": null, "channel": "stable", "candidateId": null, "packageDigest": null },
  "loadedState": "loaded",
  "capabilities": { "load": "SUPPORTED", "reload": "SUPPORTED", "update": "NOT_RUN", "events": "SUPPORTED", "mcp": "NOT_RUN" },
  "events": {
    "supported": ["SessionStart", "UserPromptSubmit", "PreToolUse", "PreCompact", "Stop", "SessionEnd"],
    "status": "PASS",
    "observation": "fixture",
    "evidenceId": "ev-host-1"
  },
  "update": {
    "owner": "app",
    "status": "NOT_RUN",
    "entrypoint": "app-native-plugin-update",
    "restartRequired": true
  },
  "rollback": {
    "supported": false,
    "status": "UNSUPPORTED",
    "receiptRef": null
  },
  "verificationStatus": "PASS",
  "evidenceId": "ev-host-1"
}
~~~

此示例表示契约格式和 Fixture 观察，不代表真实宿主验收通过。真实 macOS、Windows、Linux 远端、宿主信任、MCP 和升级/回退结果必须单独写入 D13.4 证据。
