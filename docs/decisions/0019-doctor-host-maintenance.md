# 0019：Doctor 宿主设置与 Hooks 分层维护

| 属性 | 内容 |
|---|---|
| 状态 | 候选实现，待 PR 验证与合并 |
| 创建日期 | 2026-11-27 |
| 所属仓库 | lingmiao-marketplace |
| 关联 | ADR-0005、ADR-0009、ADR-0011、ADR-0018 |
| 范围 | `/aib:doctor` 的宿主 `settings.json` / Hooks 维护与 Context Mode 只读握手探针 |

## 背景

Doctor 已经能够诊断规则、运行目录、Provider 依赖、安装锁和宿主更新，但“仅重置 settings.json”和“仅重置 Hooks”仍停留在文档层面。现有 `repair-hooks` 直接返回 `not_implemented`，而 settings 边界只统计可能重复的 dispatcher，不能为用户提供可审查、可确认、可恢复的维护动作。

Context Mode 的依赖安装和锁回收已经具备回归测试，但 Doctor 的诊断在 `probeNative` 之外没有启动 MCP 进程验证 initialize、tools/list 和退出行为，无法覆盖宿主报告的 `CONNECTION_CLOSED` 类型问题。

## 决策

1. 新增 `--reset-settings` 和 `--reset-hooks` 两个独立动作，保留 `--repair-hooks` 作为兼容别名。
2. settings-only 只处理可证明属于 AIB 的 `enabledPlugins` 条目和 AIB HUD `statusLine`；hooks-only 只处理命令路径指向当前 AIB dispatcher 或明确 AIB/lingmiao-ai-bridge 目录的 Hook 注册。第三方、来源不明或结构异常的内容保持不动并返回 `BLOCKED`。
3. 两类操作都先生成作用域、保留项和脱敏 diff。用户确认后在私有 dataDir 写入 0600 备份，使用原文件 SHA-256 做并发保护，原子替换并写后复诊。备份可通过对应的 `--restore-settings` 或 `--restore-hooks --backup-id=<id>` 恢复；并发修改时拒绝覆盖。
4. Codex 和 Cursor 的原生 settings/Hooks 写入格式尚未完成生命周期验收，本轮只返回 `NOT_RUN`，不猜测路径或复制 Claude 配置。
5. `--probe` 才启动一次 Context Mode 进程，验证 JSONL MCP initialize、initialized 通知、tools/list 和干净退出；默认诊断、组件 check 和安装计划不启动 Provider。Provider 未 ready、握手关闭、协议不完整或非零退出均保留失败事实。
6. 本轮不建设第二套组件安装器，不实现 Graphify、Context7、DeepWiki、TAS、UUPM、Jeecg、Lark 等未验证生命周期，不改变插件自身 `hooks/hooks.json`，不删除第三方 Hook。

## 验收边界

- 结构化测试覆盖 settings-only、hooks-only、保留第三方内容、脱敏计划、原子写入、备份恢复、并发恢复阻断、畸形结构 fail-closed、非 Claude 宿主 NOT_RUN。
- Context Mode fixture 覆盖 initialize、tools/list、干净退出；真实 Claude/Codex/Cursor 宿主和真实 Provider 冷启动仍需单独验收。
- CI PASS 只证明契约和隔离 fixture；不把宿主安装、权限、MCP 信任或真实运行写成 PASS。
