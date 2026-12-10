---
name: go
description: 统一入口，按目标、状态和风险选择下一步
category: Routing
tags: [routing, onboarding, status]
---

调用 `aib:go`。员工可以直接使用自然语言，不需要记住 Skill 名称。

- `/aib:go` 显示状态感知的用户目标菜单。
- `/aib:go <目标>` 识别 intent、scope、risk、confidence 并选择一个入口。
- 目标清晰且低风险时直接路由。
- 有两个合理起点时只问一个关键问题。
- “测试、验收或发布”按状态选择：缺验证证据进入 `dev-verify`，有证据但缺当前 Review 进入 `dev-review`，Review 为 PASS 或批准的 WAIVED 才进入 `dev-ship`。
- 高风险、不可逆、权限、生产、外部发送或发布操作使用 `AskUserQuestion` 确认。
- 状态信号只来自三个 `.aib-runtime` 运行索引或用户提供的有范围引用；不会为了判断状态扫描仓库。

路由器只完成识别和选择，不读取项目代码、不写文件、不执行完整研发流程、不创建第二套任务状态。
