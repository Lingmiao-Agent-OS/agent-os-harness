# ADR-0016：自适应项目上下文与候选绑定文档治理

- 状态：2026-11-27 用户已批准；独立分支候选，合并及验收以实际 PR/CI 为准。
- 基线：`526f9cd4420baf26c6e05d95ca10c37274fc0bf2`（PR #66）。
- 关联：ADR-0001、0005、0006、0009、0011、0013、0014、0015。

## D1 自动建立、增量刷新、按需加载

保持 dev-doc 四模式。context 内部按 setup/adopt/refresh/record/audit 选择操作。项目既有正式 project-context.md、AGENTS.md/CLAUDE.md 与权威契约优先；本机 .aib-runtime/project-context.json 仅为可重建 v2 来源索引，不保存正文、不入 Git。旧 v1 只读兼容，不能因旧声明直接认定 current。以实际 worktree 身份、Git HEAD/祖先关系、来源 SHA-256、显式 watch scope 的文件名 inventory 及相关未提交文件指纹判断 missing/current/partial_stale/stale/unknown。切换 worktree、历史改写或证据缺失需重查。Agent 对受影响范围重新阅读并批准必要正式文档差异，再保存索引。常驻规则 L0 约 1000–2000 token 为软预算，不截断政策；L1 按任务加载，L2 定向查询，L3 深度研究。无默认扫描 Hook，无第二代码索引。轻量检查不是完整语义审计，未纳入 scope 的事实不承诺有效。

## D2 Graphify 可选适配

Codebase Memory 负责结构查询、增量索引和影响扩展；Git 原生清单是实际变更权威（固定 v0.8.1 detect_changes 不保证 staged/new 覆盖）。Context Mode 负责当前工具输出的检索式处理；Octop Memory 负责跨会话经验。Graphify 只用于复杂棕地的按需图谱。Doctor 检查已存在的固定版本，明确授权后执行本地 code-only 提取至忽略的 runtime；不自动安装、注册 Hook、watch/MCP、全局图谱或上传资料。语义/模型处理仍须单独授权外部 Provider，不能把 AST 产物当完整语义图。真实 Provider 验收另列。

## D3 风险自适应维护

保留原 docsImpact 枚举及 Feature/Task 权威，docs-impact.md 明细覆盖 README、CHANGELOG、ADR、API、ops、security；即使主要类别为 none 也按实际 diff 复核。Quick/standard/deep 由风险调整，允许授权内最小事实修正，不覆盖批准原型/Spec/ADR，不重写 CHANGELOG 历史；关键权限、破坏性 API、部署或决策变化需对应 owner 处理。遵循 ADR-0011 迁移及批准边界，原迁移代码不变。普通可推迟文档债务注明责任与引用；关键契约缺口不豁免。

## D4 候选绑定与发布门禁

Build 识别实际范围，Verify 验证，Review 独立复审，Ship 冻结 candidate 后只读文档审计。Delivery v2 在现有记录嵌入 docAudit（doc-release-report.md 的结构化投影），绑定 candidateId/baseSha/candidateSha/diffDigest、完整 Git 变更清单和真实候选文档字节指纹、类别处置、检查证据和阻塞发现。新 PASS v2 交付须通过 gate，旧 v1 历史结构仍可读；既有缺少审计的 v2 历史仅作历史，不作为新交付通行证。修改正式文档后重冻候选并按适用风险重新 Verify/Review；不得自引用提交，也不得把只读校验当语义审计或发布成功。原型、Spec、ADR 冲突由权威 owner 修正，不自动以代码覆盖批准意图。

## D5 知识沉淀及恢复

Git 保存正式知识；复用 ADR-0015 已配置 Octop Memory 显式保存入口，Agent 自动筛选、脱敏、项目优先，保留指纹与回执；不上传完整上下文、源码/原始日志，不强制跨项目共享，失败不阻塞交付。Handoff 仅恢复本机指针并重新检查来源，不复制上下文全文或维护任务状态。Plane / Agent-OS 保持正式任务权威。

## 验收与回退

复用 Node 原生校验与现有 CI。测试包含来源变化、未提交/暂存/新文件、worktree 隔离、候选字节/清单/多类别与阻塞项，Graphify 探测与授权降级；三宿主、实际图谱、真实 Octop 和 Token 对照实验独立标记 NOT_RUN，不能由 fixture 推断。保留 v1 原文件及现有正式路径；回退本 PR 即撤销新检查，不触碰历史文档迁移或外部数据。
