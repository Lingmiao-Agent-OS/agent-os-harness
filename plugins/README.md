# 灵妙 Agent Harness

灵妙 Agent Harness（内部代号为彩虹桥，技术缩写为 AIB）当前提供 AIB 原生研发协作插件。插件注册、路由、Hook 和可选组件边界以 ADR-0005、ADR-0006 及 `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` 为准。

## AIB 原生研发协作插件

插件名称为 `aib`，提供统一路由、会话交接、诊断维护、六事件 Hook、Octop Memory Provider 和开发/制品 Skills。

安装灵妙 Agent Harness 并启用 AIB 插件：

```text
/plugin marketplace add https://github.com/Lingmiao-Agent-OS/agent-os-harness.git
/plugin install aib@lingmiaoai
```

默认入口：

- `/aib:go` 识别目标、范围、风险和当前状态，展示状态感知菜单。
- `/aib:handoff` 保存交接记录，`/aib:handoff --recover` 恢复上一会话。
- `/aib:doctor` 执行诊断、修复、升级、恢复和可选组件管理。

自然语言会从统一路由进入 `dev-*` 或 `artifact-*` 目标。员工不需要记忆内部 Skill 名称，旧上游流程和旧三体系入口不出现在默认菜单中。

## 维护边界

AIB 原生能力位于 `plugins/lingmiao-ai-bridge/` 的活动目录。旧 Skill、命令、Hook、第三方运行时、旧上游和维护材料已从 main 删除。旧仓库 ripotala2024/lingmiao-marketplace 的完整快照保存在 `archive/main-before-archive-removal-2026-11-21` 分支，仅用于整体验收、来源核对和迁移诊断，不参与默认注册。

## 仓库

- GitHub: https://github.com/Lingmiao-Agent-OS/agent-os-harness
- 维护者: 陈鸿斌（chb@yundingyun.com）

## 许可证

MIT
