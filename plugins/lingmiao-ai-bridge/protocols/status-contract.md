# AIB 只读状态契约

本协议定义 aib/status/v1。它是 Harness 对诊断、宿主、组件、版本和验收引用的只读投影，不是任务账本、会话恢复源或写操作 API。

## 权责

- APP 负责桌面交互，以及 Claude Code/Codex 安装和更新入口。
- CloudCLI 负责官方 CLI、服务、运行时、会话和自身过程状态。
- Harness 负责 AI 诊断、安装编排、环境治理、恢复、验证和研发证据。
- Harness 输出的状态必须声明 readOnly: true，不能写入 APP 或 CloudCLI 私有状态，也不能拥有 Plane/Agent-OS 的正式任务状态。

## 绑定

sourceRevision、可选 candidate.sha、channel、版本、平台、架构、ABI 和 digests.contractDigest 用于识别一次观察。候选验收必须传入完整 commit SHA，未绑定候选的状态只能作为诊断观察，不能作为发布或 Ship 证据。

digests.contractDigest 是删除自身字段后，对整个状态对象进行递归排序键的 SHA-256。修改任何状态字段后必须重新计算。

## 状态语义

对外验证状态只使用 PASS、FAIL、SKIPPED、NOT_RUN 和 BLOCKED。内部 Doctor 操作状态不由本契约扩展。计划、执行、恢复和回退 Receipt 仍由现有 Doctor、Evidence、Review 和 Delivery 契约承载。

validate-status.mjs 可以读取 /aib:doctor --diagnose --json --read-only 的 JSON 报告并输出标准化状态。它只读输入，不启动 Provider，不执行安装、更新、恢复、回退或 CloudCLI 操作。

## 真实验收边界

Schema、Fixture 和 CI 只证明机械契约。Claude、Codex、Cursor、APP、CloudCLI、跨平台安装、升级、恢复和安全回退仍需绑定真实宿主证据，并通过现有 Verify → Review → Ship 门禁。
