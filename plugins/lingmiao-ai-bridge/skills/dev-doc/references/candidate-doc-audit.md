# candidate doc audit

**Load trigger:** Read before v2 maintain impact calculation or candidate-bound publish audit.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### Maintain：风险自适应影响明细与漂移

- 基于真实 Git commit/range、staged、unstaged、非忽略新文件（Codebase Memory detect_changes 仅扩展影响，不代替 Git）。按 quick/standard/deep；readme/changelog/adr/api/ops/security 六类逐项列 required/none/deferred、理由、owner、路径、证据、状态。旧 docsImpact 主类别保留，none 也要复核实际差异，不创建新状态账本。
- 文档角色由内容和项目入口判断；按需检查用户指南、教程、参考与原理覆盖、架构图/配置漂移、引用、代码示例、版本；生成内容只改权威源。低风险有授权的事实纠正最小写入；关键安全、破坏性 API、运维迁移、ADR/批准意图变更交 owner。发现原型/Spec/ADR 与代码冲突先报告，不能以实现覆盖批准契约。保留 CHANGELOG 历史及项目版本政策，Ship 拥有版本、提交、标签和远程动作。
- Verify/Review 复用原生证据与独立复审；必要的文档检查保存 PASS evidenceId，记录 docCoverage.categories 和 docCoverage.paths，绑定真实候选及命令/范围，不将主观判断伪装成自动执行。

### Publish：候选绑定只读审计

- 正式文档修改先于候选冻结；冻结后只读。发现必要修改返回 maintain，再冻结新候选并按影响重新 Verify/Review；不把旧 PASS 套用新 SHA。
- `validate-doc-impact.mjs inventory --file <candidate-or-delivery.json>` 获取 merge-base→candidate 的完整 Git paths（rename 两端）；`digest --file <candidate-or-delivery.json> --path <retained-doc>` 读取候选中的真实普通文件 SHA-256。记录 docAudit：contractVersion=dev-doc/v2、candidateId、baseSha、candidateSha、diffDigest、inventoryDigest、changedPaths、contextRef、depth=quick|standard|deep、reason、status、reviewed[{path,digest}]、impacts[{category,disposition,reason,owner,status,paths,evidenceRefs}]、findings[{severity=blocking|advisory,reason,owner,state=resolved|open}]。required 必须 PASS、有实际审阅文件和同候选验证证据；none 用 SKIPPED；仅低风险债务可 deferred/SKIPPED 并关联责任/后续证据。
- 在已有 canonical delivery record 内嵌 docAudit；doc-release-report.md 可作为人类视图，不另建权威。运行 `validate-doc-impact.mjs check --file <delivery.json>`，此预目标校验读取已有持久 evidenceRefs，核对 PASS 证据的 docCoverage 类别与路径；再由 Ship 的 validate-delivery package gate 复检；所有新 v2 PASS 均需审计，历史 v1 可读。冻结后收据保存在持久交付位置，不能为提交自引用而改变候选 SHA。
- 不执行 Git/PR/版本/部署变更；未检查、缺证据或关键漂移返回 BLOCKED，非必要文档债务可记录；Graphify/Octop 可选失效不阻断普通研发。
