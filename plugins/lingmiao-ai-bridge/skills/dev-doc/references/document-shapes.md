# document shapes

**Load trigger:** Read when constructing or reconciling formal context/impact/release-report formats, including legacy v1 documents.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### 输出契约

`context` 模式必须写入一个 `project-context.md`，至少包含 YAML frontmatter：

```yaml
contextRef: pc-<stable-id>
contractVersion: dev-doc/v1
createdAt: <ISO-8601>
sourceCommit: <git-sha-or-NO_VCS>
implementationState: greenfield|brownfield|hybrid
knowledgeState: known|partial|unknown
sourceRefs: [src-01]
verificationStatus: PASS|FAIL|SKIPPED|NOT_RUN|BLOCKED
```

正文固定包含：

1. `## Scope and State`：项目范围、实现状态、知识状态、读取的 source commit 和未覆盖范围。
2. `## Entry Points and Boundaries`：构建、测试、部署、模块边界、集成边界和实际入口。每条可追溯到来源。
3. `## Runtime and Verification Matrix`：语言、框架、运行时、构建、测试、CI、部署和环境变量的事实矩阵。
4. `## Domain Terms`：项目特有术语、规范名称、`Avoid` 别名和来源。无法确认的词进入开放问题。
5. `## Known Pitfalls and Risks`：有证据的陷阱、跨组件规则、风险和未决事项。扫描到的可疑事实不能直接升级为陷阱。
6. `## Memory and Graph References`：Codebase Memory 查询引用，以及复杂棕地项目按需调用 Graphify 后的图谱、报告路径和最后验证时间。
7. `## Open Questions and Handoff`：未知项、影响、所需决策人或来源、建议下一步和是否可进入 `dev-discover`、`dev-mvp` 或其他入口。
8. `## Verification`：每项检查的状态和命令、范围或阻塞原因。

`maintain` 模式必须产生最小必要文档改动和 `docs-impact.md`。影响记录至少包含：`docsImpact`、理由、更新路径、关联 Feature / Bug / Task、source commit、验证状态和未完成项。`docsImpact` 只能使用 `none`、`readme`、`changelog`、`adr`、`api`、`ops` 或 `security`。如果调用方已经提供了 Feature 或 Task 的影响声明，保留其引用并记录实际检查结果。

`publish` 模式必须写入 `doc-release-report.md`，至少包含：版本或发布目标、变更范围、README/CHANGELOG/ADR/API/运维检查、代码和配置引用检查、链接检查、待办项、验证状态和发布阻塞原因。未执行的检查写 `NOT_RUN`，无法完成的写 `BLOCKED`，不能用“已调用技能”替代验证。
