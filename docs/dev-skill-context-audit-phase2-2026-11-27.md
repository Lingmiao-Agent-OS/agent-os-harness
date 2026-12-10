# dev-* 渐进式上下文专项第二阶段（2026-11-27）

基线：`1c0bb37c8d11098fb2565af625ca1c0dd6e57364`（PR #74 已合并）。本轮仅瘦身剩余九个 dev-*，不再改动 Build/Verify/Review/Ship；不修改运行契约、脚本、Provider、路由、Hooks、通用 artifact-draw 或游戏项目边界。

## 核心入口统计

UTF-8 字节及实际行数（不是模型 token）。

| Skill | Before bytes | After bytes | Reduction | Lines | References |
| --- | ---: | ---: | ---: | --- | ---: |
| dev-blueprint | 19759 | 14321 | 27.5% | 369 → 208 | 2 |
| dev-debug | 31305 | 24637 | 21.3% | 590 → 371 | 5 |
| dev-discover | 31890 | 24118 | 24.4% | 350 → 245 | 4 |
| dev-doc | 25437 | 18951 | 25.5% | 241 → 194 | 4 |
| dev-mvp | 19645 | 13542 | 31.1% | 392 → 206 | 4 |
| dev-prototype | 23762 | 19118 | 19.5% | 438 → 310 | 5 |
| dev-refine | 22766 | 18512 | 18.7% | 420 → 262 | 3 |
| dev-spec | 30675 | 25040 | 18.4% | 452 → 325 | 3 |
| dev-tasks | 30115 | 25567 | 15.1% | 340 → 261 | 4 |
| Phase 2 | 235354 | 183806 | 21.9% | — | 34 |
| All 13 (Phase 1 + 2) | 355308 | 264291 | 25.6% | — | 49 |

## 渐进式加载

核心保留职责、主流程、决策/权限/候选证据门禁、稳定 ID、状态/交接与公共 AskUserQuestion/Visual Companion。按阶段触发参考文件，不预加载全部参考或上游来源记录。原迁移区间保留原文，参考中的命令按父 Skill 或安装插件根解释；不能让旧示例覆盖当前契约。

### dev-blueprint

- `references/artifact-composition.md`: Read when drafting or materially updating a particular blueprint artifact; use only its relevant section.
- `references/validation-commands.md`: Read before running blueprint validators, reviewing a material architecture change or reconciling an update.

### dev-debug

- `references/record-examples.md`: Read when constructing or troubleshooting Bug Record and diagnosis evidence shapes.
- `references/diagnostic-probes.md`: Read when selecting a nontrivial reproduction loop, ranked hypotheses or boundary probes.
- `references/specialized-observations.md`: Read before CI/build/browser/production/performance or other specialized surface probes.
- `references/immutable-v2-receipts.md`: Read before constructing or reconciling v2 receipts, candidate handoff, regression definitions or repair history.
- `references/memory-closure.md`: Read before project-scoped Octop Memory save or retry.

### dev-discover

- `references/research-runner.md`: Read before initializing, resuming, refreshing or deepening a deterministic research run.
- `references/source-intake.md`: Read before ingesting meeting notes, research, a codebase or mixed inputs, or constructing source records.
- `references/interaction-examples.md`: Read when calibrating unfamiliar discovery/brainstorm interaction cases, not for every question.
- `references/source-capabilities.md`: Read only for upstream capability provenance or migration audits.

### dev-doc

- `references/document-shapes.md`: Read when constructing or reconciling formal context/impact/release-report formats, including legacy v1 documents.
- `references/historical-migration.md`: Read before Doctor migration plan, approval, execution, progress observation or rollback.
- `references/context-refresh.md`: Read before context setup/adopt/refresh/record/audit or Graphify analysis.
- `references/candidate-doc-audit.md`: Read before v2 maintain impact calculation or candidate-bound publish audit.

### dev-mvp

- `references/contract-example.md`: Read when constructing or troubleshooting the canonical MVP contract.
- `references/architecture-profile.md`: Read before adopting or changing foundation architecture, data, tenant, API or operational boundaries.
- `references/foundation-execution.md`: Read before implementing a nontrivial foundation slice, migration, identity adapter or real host verification.
- `references/extraction-guardrails.md`: Read only when considering later service extraction or additional distributed infrastructure.

### dev-prototype

- `references/baseline-format.md`: Read when constructing or updating prototype-baseline and visual contract metadata.
- `references/prototype-shapes.md`: Read before exploring existing/new route variants, logic demo or composing selected variants.
- `references/state-and-visual-matrices.md`: Read when designing detailed page/state/event/responsive/accessibility and token matrices.
- `references/design-provider.md`: Read before querying or persisting optional UUPM design guidance.
- `references/browser-audit.md`: Read before rendering/audit, resolving visual findings or comparing variants.

### dev-refine

- `references/boundary-formats.md`: Read when constructing the canonical boundary and docs-impact examples or detailed sections.
- `references/business-scenario-matrices.md`: Read before complex lifecycle, permission, exception or documentation-impact analysis.
- `references/boundary-validation.md`: Read before boundary-set/single-contract validation or material independent review.

### dev-spec

- `references/spec-format-and-examples.md`: Read when constructing/updating canonical Feature Spec frontmatter, section shape or wording acceptance examples.
- `references/enhanced-feature-links.md`: Read before writing, updating or validating the feature-links/v1 block and bound upstream sources.
- `references/reconciliation-checklist.md`: Read before material contract reconciliation/independent review or troubleshooting coverage.

### dev-tasks

- `references/dag-formats.md`: Read when constructing or troubleshooting legacy-compatible Task DAG examples and required fields.
- `references/decomposition-and-execution.md`: Read before complex decomposition, broad refactor, parallel/delegated or risk/TDD planning.
- `references/dependency-projection.md`: Read when generating or validating a Mermaid dependency view.
- `references/enhanced-planning-contract.md`: Read before creating/updating task-planning/v1 or reconciling task evidence/history.

## 回归与限制

扩展现有 dev-skill-context.test.mjs 的 inventory/gates/budgets，覆盖全部 13 个 active dev-*，验证无孤儿引用、路径安全、条件加载、核心门禁、交互和上游能力锚点。现有测试与契约不删除或降低要求。实际 Agent 宿主是否遵守参考触发、实际 token 与耗时收益仍需单独 A/B 验收。
