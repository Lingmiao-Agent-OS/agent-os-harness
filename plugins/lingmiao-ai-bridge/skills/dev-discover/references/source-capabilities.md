# source capabilities

**Load trigger:** Read only for upstream capability provenance or migration audits.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

## 来源能力对照

| 分类 | 能力 | AIB 实现 |
| --- | --- | --- |
| absorbed | BMAD Forge Idea 先确认主题、目标和新旧项目，再逐问题压测假设，允许 hardened、killed、clearer | 统一为 discovery record 和 open questions，保留可放弃方向，不要求把工作推进到实现 |
| absorbed | BMAD Ingest 保留原始材料，按时间戳、章节、说话人或页码定位每个条目，明确不清之处 | 所有输入共用 `sourceRefs` 和来源清单，原文不被覆盖 |
| absorbed | BMAD Deep Recon 以决策塑造研究问题，区分事实、证据、时效和未覆盖范围，代码研究绑定 commit | 在 Evidence 中记录来源日期、访问日期、`sourceCommit` 和覆盖缺口 |
| absorbed | BMAD 规划路径按“意图是否已定义”选择最小下一步，并把 Brief、PRD、需求和研究作为不同产物 | 只输出下一入口建议，不把发现记录伪装成 PRD 或规格 |
| absorbed | Matt Pocock `research` 使用后台独立上下文，优先第一方来源并写带引用的单一 Markdown 结果 | 采用第一方来源和逐条引用。后台代理是否可用由宿主决定，结果仍须通过本技能复核 |
| absorbed | Matt Pocock `domain-modeling` 立即挑战术语、用具体场景压测边界、对照代码并在真实权衡时记录 ADR | 在发现阶段记录术语冲突和边界问题，ADR 写入权交给 `dev-doc` 或架构入口 |
| adapted | BMAD 的 personas、party mode、memlog、`_bmad` 配置和 HTML keepsake | 适配为单一 AIB Skill、两个固定产物和 AIB 路由，不依赖 BMAD 安装或第二套状态 |
| adapted | Deep Recon 的多种研究 intent 与运行强度 | 统一为本次发现所需的最小证据集，深度不足只形成开放问题，不添加隐式研究轮次 |
| adapted | 既有项目代码研究 | 绑定来源 commit 和实现/知识状态。棕地未知项目优先转 `dev-doc context` |
| adapted | Glossary 与 ADR 的即时维护习惯 | 本技能只记录候选术语和决策触发条件，正式 Glossary 和 ADR 由项目文档或架构入口维护 |
| retired | BMAD 的旧 11 Phase 和 BMAD → OpenSpec → Superpowers → gstack 接力链 | 与 ADR-0006 和当前 decision tree 冲突，不能作为当前流程 |
| retired | BMAD `bmad-agent-pm` 在本技能内直接创建或更新 PRD | PRD 是 `dev-blueprint` 的产物，发现阶段只提供可追溯输入 |
| retired | BMAD `bmad-forge-idea` 的 persona 轮换和 HTML 报告 | AIB 需要可恢复、可审计的最小记录，角色表演和额外 HTML 不属于契约 |
| retired | BMAD `bmad-deep-recon` 的 BMad 脚本、配置解析和 memlog 依赖 | AIB 不要求 `_bmad` 目录，不创建第二套运行状态 |
| retired | Matt Pocock `research` 强制后台代理以及只写单一研究文件的输出假设 | 宿主可能没有后台代理，AIB 需要同时写发现记录、未决问题和来源元数据 |
| retired | Matt Pocock `domain-modeling` 直接修改项目 Glossary 或创建 ADR | 发现阶段不拥有项目文档和架构决策的写权，避免覆盖用户批准内容 |
