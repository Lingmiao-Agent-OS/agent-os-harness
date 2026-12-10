# dev-* 渐进式上下文专项（2026-11-27）

基线：`b14aa29db8029096e3274e7b0a247cb0003e44ae`。仅优化 dev-build、dev-verify、dev-review、dev-ship 的提示词组织；其余九个 dev-* 只盘点。契约、运行脚本、Provider、路由、Hook、通用 artifact-draw 与游戏项目边界不变。

## 全量基线

实际 UTF-8 字节及行数（不计末尾空行），不是模型 token。完全重复的长行包括 Blueprint/Spec 的 greenfield、术语、ADR 规则、MVP/Refine 的 prototype-baseline 参数和 Review/Ship 的 validate-review 命令；四个重点技能主要是语义重复：候选与摘要绑定、状态和证据、阶段流程和完成清单，以及历史追加细则。

| Skill | Bytes | Lines |
| --- | ---: | ---: |
| dev-blueprint | 19759 | 369 |
| dev-build | 31679 | 430 |
| dev-debug | 31305 | 590 |
| dev-discover | 31890 | 350 |
| dev-doc | 25437 | 241 |
| dev-mvp | 19645 | 392 |
| dev-prototype | 23762 | 438 |
| dev-refine | 22766 | 420 |
| dev-review | 29540 | 507 |
| dev-ship | 28320 | 524 |
| dev-spec | 30675 | 452 |
| dev-tasks | 30115 | 340 |
| dev-verify | 30415 | 509 |

## 核心入口瘦身

| Skill | Before bytes | After bytes | Reduction | Lines | References |
| --- | ---: | ---: | ---: | --- | ---: |
| dev-build | 31679 | 18465 | 41.7% | 430 → 256 | 2 |
| dev-verify | 30415 | 20785 | 31.7% | 509 → 293 | 4 |
| dev-review | 29540 | 20111 | 31.9% | 507 → 272 | 5 |
| dev-ship | 28320 | 21124 | 25.4% | 524 → 313 | 4 |
| Total | 119954 | 80485 | 32.9% | — | 15 |

核心保留职责、主流程、风险、权限、证据、状态和交接门禁；专项细节原文迁移至 references/，命中特定触发条件才读取对应参考，不预加载所有参考或来源记录。迁移文本保留原区间，命令路径按父 Skill 或安装插件根解释。公共 AskUserQuestion 和 Visual Companion 协议显式接入，不另造交互机制。

### dev-build

- `references/execution-modes.md`: Read before nontrivial mode selection, light/strict planning, parallel or SDD; direct only for unusual DAG/commit handling.
- `references/implementation-contracts.md`: Read before enhanced Spec/Task, UI/multi-profile, scope-change or integration-evidence reconciliation, and complex resume/handoff.

### dev-verify

- `references/evidence-format.md`: Read when constructing or troubleshooting evidence index structure.
- `references/surface-probes.md`: Read before nontrivial functional, browser/visual or integration probes.
- `references/phase-recovery.md`: Read for unusual checks, interrupted runs or delivery/CI handoff.
- `references/ci-observation.md`: Read before CI observation, receipt construction or retry.

### dev-review

- `references/review-record-example.md`: Read when constructing or troubleshooting review.json.
- `references/candidate-and-ocr-delegation.md`: Read before OCR delegation, candidate inventory edge cases or manual fallback.
- `references/review-axes.md`: Read before specialist/strict/adversarial passes or unfamiliar contract boundaries.
- `references/adaptive-review-receipts.md`: Read before independent dispatch, receipt collection or claim reconciliation.
- `references/ocr-native-and-cnb.md`: Read before native OCR/CNB execution, collection, cancellation, retry or runner setup.

### dev-ship

- `references/delivery-record-format.md`: Read when constructing or troubleshooting canonical delivery record.
- `references/target-procedures.md`: Read before PR, release, deploy or handoff and when recovering a delivery phase.
- `references/candidate-and-provider-receipts.md`: Read before remote mutation, provider operation or ambiguous-result recovery.
- `references/release-and-rollback.md`: Read before version/tag/release, migration, rollout or rollback.

## 回归与边界

- 新增 dev-skill-context.test.mjs：核心字节预算、引用安全与可达性、无孤儿参考、核心门禁和上游注册表锚点。
- 两个现有测试仅更换原 Review JSON 示例的读取路径，示例内容与断言不变；现有行为测试继续运行。
- 不修改运行脚本、契约、Provider、上游注册表或其他 Skill。沿用现有 Node 20/22 核心测试和 Node 22/24 Context Mode CI。
- 静态测试不证明实际 Agent 宿主一定遵循触发规则；真实 token 与耗时收益需要另做同任务 A/B。
