# `dev-ship` source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This record documents the exact upstream material read while creating the
native AIB `dev-ship` skill. The skill is an AIB adaptation and does not copy
or install the upstream gstack runtime. Retrieval and verification were
performed on 2026-11-21 UTC.
## AIB target contract

| Source and exact path | Pinned version | License | Read date | Material used |
| --- | --- | --- | --- | --- |
| Agent-OS ADR-0005, `docs/decisions/0005-skill-and-hook-simplification.md` | `ripotala2024/lingmiao-marketplace` main `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Internal decision record, repository license not inferred from the source ref | 2026-11-21 | `dev-ship` is the final delivery route. It consumes `dev-verify`, preserves Feature/Bug/Task boundaries, records docsImpact and evidence, performs release and Smoke Test work, and does not create a second task state. |
| Agent-OS ADR-0006, `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | Same commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Internal decision record, repository license not inferred from the source ref | 2026-11-21 | Feature, Bug, MVP, document and upstream boundaries, one authoritative Feature Spec and Task DAG, and evidence statuses are retained. |
| AIB current protocol, `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` | Same commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Internal protocol, license not inferred | 2026-11-21 | Native route `dev-ship`, handoff/verification boundaries, Playwright browser evidence, docsImpact reconciliation, and Plane / Agent-OS authority. |
| AIB contracts and evidence schema, `plugins/lingmiao-ai-bridge/config/aib-contracts.json`, `plugins/lingmiao-ai-bridge/contracts/evidence/evidence.schema.json` | Same commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Internal configuration/schema, license not inferred | 2026-11-21 | Status vocabulary and evidence fields used by the delivery record. |

## gstack

| Exact source | Pinned version | License | Source date | Read date | Extracted capability |
| --- | --- | --- | --- | --- | --- |
| [`ship/SKILL.md`](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/ship/SKILL.md) | `garrytan/gstack` commit `e096fa850c028c2b7d637bf843b67a7df5ebe210` | MIT, `LICENSE` at the same commit | 2026-11-21T07:26:14Z | 2026-11-21 | Preflight, review of the complete diff, test and release gates, version/CHANGELOG synchronization, explicit decisions, PR creation and completion reporting. |
| [`ship/DRIVER.md`](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/ship/DRIVER.md) | Same commit | MIT | 2026-11-21 | 2026-11-21 | Bounded ship phases, stop conditions, command/evidence recording, and unattended delivery handoff. |
| [`ship/sections/`](https://github.com/garrytan/gstack/tree/e096fa850c028c2b7d637bf843b67a7df5ebe210/ship/sections) and `docs/ship-policy.md` | Same commit | MIT | 2026-11-21 | 2026-11-21 | Machine-readable release policy, review convergence, documentation audit, base/branch safety, receipt and rollback-oriented release checks. |
| [`review/SKILL.md`](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/review/SKILL.md) | Same commit | MIT | 2026-11-21 | 2026-11-21 | Diff review before landing, specialist/adversarial review concept, explicit review report, and gate edits. |
| [`qa/SKILL.md`](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/qa/SKILL.md) | Same commit | MIT | 2026-11-21 | 2026-11-21 | Real-target QA, browser/API/CLI checks, reproducible observations, and evidence rather than invocation-only claims. |
| [`bin/gstack-checks`](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/bin/gstack-checks), [`bin/gstack-pr-wait`](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/bin/gstack-pr-wait), [`bin/gstack-ship-phase`](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/bin/gstack-ship-phase) | Same commit | MIT | 2026-11-21 | Deterministic check execution, bounded phase execution, PR/CI wait states, and explicit result codes. |
| [`docs/review-policy.md`](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/docs/review-policy.md) | Same commit | MIT | 2026-11-21 | 2026-11-21 | Review scope, blocking findings, convergence and final receipt concepts. |

## Capability disposition

### Absorbed

- Preflight over scope, merge base, worktree, dependencies, verification and
  release metadata.
- Evidence-first checks with explicit PASS, FAIL, SKIPPED, NOT_RUN and BLOCKED
  outcomes.
- Complete diff review before landing, bounded review and release gates, and
  real-target Smoke Test evidence.
- Documentation and release metadata synchronization with a durable delivery
  receipt.
- PR/CI waiting and phase-oriented execution as bounded operational behavior.
- Explicit blocking findings, owner and next action in the completion report.

### Adapted

- gstack QA, Review and Ship capabilities are split across native
  `dev-verify`, `dev-review`, and `dev-ship`. Ship consumes the same verified
  candidate and accepted Review Record instead of repeating repository Review.
- AIB's Feature Spec, Bug Record, Task DAG, `docsImpact`, evidence schema and
  Plane / Agent-OS authority replace gstack's receipt and project-state files.
- AIB's `/aib:handoff` carries blocked or delegated work. It does not duplicate
  the delivery record or formal task state.
- Playwright CLI / Playwright Test is the browser provider. Existing project
  CI and release tools are used instead of adding gstack's Bun runtime.
- PR creation is supported as an authorized delivery target. Merge, deploy,
  tag, migration and other irreversible actions remain explicit approval gates.
- AIB writes repository-local delivery records only when no existing project
  record location is available, and never writes credentials or full transcripts.

### Retired

- gstack's `/ship`, `/review`, `/qa`, `/autoplan`, `/gstack-*` command names,
  preamble/telemetry hooks, shared state root, and second receipt/task systems
  are not AIB routes or runtime dependencies.
- gstack's Conductor, specialist transcript contract, question-tuning,
  Capy/Aside browser, telemetry, and auto-installer behavior are not required
  for AIB delivery.
- Automatic version bumping, CHANGELOG rewriting, merge-to-main, force push,
  deployment and migration are never performed without the AIB target and
  approval rules.
- Upstream release policy files, Bun helpers and gstack-specific review-loop
  counters are not copied into the marketplace.

## Verification performed

- Read the complete ADR-0005 and ADR-0006 delivery boundaries and the current
  `decision-tree.md` before drafting.
- Read the pinned gstack `ship/SKILL.md`, `ship/DRIVER.md`, ship policy,
  review policy, review skill, QA skill, and the check/phase/PR wait helpers.
- Confirmed the gstack source commit and MIT license from the pinned repository.
- Cross-checked the native status vocabulary and evidence contract against the
  AIB implementation files in the workspace.
- Checked `staging/skills/dev-ship/SKILL.md` frontmatter, required route names,
  status vocabulary, approval wording, and absence of upstream command/runtime
  dependencies with a static text review. No registry, hook, or routing files
  were edited by this isolated implementation.

## Native delivery contract closure

The delivery record now has a machine-readable contract at
`contracts/delivery/delivery-record.schema.json`. The installed validator
`contracts/delivery/validate-delivery.mjs` checks the Feature/Bug authority, candidate
SHA, Review result, approval, evidence references, and terminal status. It
does not change the delivery workflow or formal Plane / Agent-OS state.

## 2026-11-21 installed-runtime repair

- Source: current native Skill and ADR-0005/0006 on main `5fdca8bd19142c22b8bea0680750f3a61bdb0cd4`, read 2026-11-21.
- Consumed the existing Review Record contract and candidate validator instead of repeating repository Review.
- Existing upstream versions, licenses and absorbed/adapted/retired records above remain the provenance authority; no new upstream material was introduced.


## 2026-11-22 upstream capability closure

Additional sources required by ADR-0006 were read and mapped to the native
delivery contract.

| ID | Repository and exact source path | Fixed commit | Material used |
|---|---|---|---|
| GS-PR | `garrytan/gstack`, `docs/writing-prs.md` | `e096fa850c028c2b7d637bf843b67a7df5ebe210` | PR body structure, requirement/verification references, scope and risk disclosure, reviewer handoff, and branch/CI context |
| GS-RETRO | `garrytan/gstack`, `retro/SKILL.md` | `e096fa850c028c2b7d637bf843b67a7df5ebe210` | Evidence-backed delivery retrospective, contributor/process friction, follow-up capture, and separation between learning history and task state |
| GS-WAIT | `garrytan/gstack`, `bin/gstack-pr-wait` and `bin/gstack-ship-phase` | `e096fa850c028c2b7d637bf843b67a7df5ebe210` | Candidate-bound PR/CI polling, bounded phase results, explicit wait failures, and deterministic completion reporting |

The native equivalent is the `preflight → candidate → review → documentation →
target → wait → smoke → receipt → retrospective` state machine in
`dev-ship/SKILL.md`. gstack's commands, Bun runtime, telemetry, and global
state remain retired. The capabilities are retained through delivery phase
records, candidate SHA binding, bounded waits, smoke evidence, and
retrospective links.

## 2026-11-22 delivery package and recovery audit

Read gstack's actual phase, PR-wait and CI implementations behind the historical
wrapper references; exact additional implementation identities are:

| Upstream implementation | Fixed commit | Verified Git blob |
|---|---|---|
| `garrytan/gstack/lib/ship-phase.ts` | `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `c04fa829b124e85043001791b9902cebb8432b30` |
| `garrytan/gstack/lib/pr-wait.ts` | `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `9caebe325381b3f00d44420753c9e52f362000f7` |
| `garrytan/gstack/lib/pr-wait-github.ts` | `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `95b1862e4309c03b4da10faf3b8be64f6738bb53` |
| `garrytan/gstack/lib/ship-clock.ts` | `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `7a75899554f14b2aeaf91f77d13d320400203f4e` |

- `validateDeliveryRecord` now actually enforces its bundled schema. It remains
  structural validation; the CLI calls `validateDeliveryPackage` to load the
  canonical Feature Spec + Task DAG or Bug Record, actual Git Review inventory,
  full prior review chain, retained evidence indexes and artifacts.
- Feature acceptance is derived from the existing Spec, not the delivery's own
  list. Bug delivery binds its own Bug identity, fixed candidate and regression
  proof without inventing a Feature. Task execution evidence is checked without
  asserting formal Plane state. One canonical Markdown JSON block is supported;
  no duplicate delivery/task store is introduced.
- Source SHA, Review identity, target outcome, approval actor/time/scope/targetRef
  and release/deploy smoke are enforced. WAIVED never silently waives release
  approval. Retained paths cannot escape or traverse symlinks, and an explicit
  root wins over inherited project state. Remote-only attachment availability is
  `NOT_RUN`; malformed JSON diagnostics do not echo input or secrets.
- Positive/negative package, approval, real Git inventory, canonical authority,
  worktree isolation, artifact, incremental and CLI tests live in
  `tests/aib-core/delivery-runtime-audit.test.mjs`.
- gstack's detached command-hash phase runner, unattended PR watcher, automatic
  rollback and global budget/receipt store are **not implemented by AIB**. Current
  recovery is an Agent workflow: retain the exact candidate/phase/receipt, use
  existing `/aib:handoff`, and re-query remote state before replaying a mutation.
  PR creation, version/CHANGELOG and per-delivery retrospective are likewise host
  workflows. Global team productivity/ranking metrics are not applicable to this
  delivery contract; vendor commands/telemetry and duplicate state remain retired.

The audit distinguishes Agent instructions, deterministic runtime gates, and
provider boundaries. A registered capability or a static heading test does not
prove execution. Three real hosts (Claude Code, Codex, Cursor) remain `NOT_RUN`.
The focused behavior run passed 49 tests, including 28 new delivery/evidence/OCR
cases; provider subprocess behavior used a controlled fixture executable. It did
not validate a live OCR installation, project browser, CI account, release or
formal Plane / Agent-OS update.

### Independent cross-review follow-up

The read-only delivery gate now refuses non-PASS delivery outcomes even when the
record is structurally valid. The evidence CLI similarly separates valid failed
observations from handoff readiness. Incremental Review predecessors must be real
Git ancestors, preventing divergent branches from silently replacing the stated
base with a merge-base. Committed/range OCR inventories are checked against the
actual Git set, using upstream rename-aware semantics. Workspace independent
inventory completeness remains `NOT_RUN`. These regressions have explicit positive
controls and negative behavior tests in `delivery-runtime-audit.test.mjs`.

All user/provider JSON uses the shared bounded `parseContractJSON` parser, which rejects duplicate keys (including escaped equivalents) without echoing values. A FAIL label also needs retained execution/interaction observations before it can support diagnosis; an unobserved attempt stays BLOCKED or NOT_RUN.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["ship-structural-contract","ship-canonical-contracts","ship-retained-package","ship-isolation-and-retention","ship-target-approval","ship-candidate-idempotency","ship-pr-and-docs","ship-ci-wait","ship-phase-recovery","ship-detached-phase-runner","ship-rollback","ship-retrospective","ship-global-retro-metrics","ship-vendor-runtime"] -->
<!-- aib-source-ids: ["src-d4ddd16edb84d708","src-640fe9142e05a71d","src-b69d3246ecca5ff2","src-7345b68b4cf29f0f","src-d3e0a00d013b46c4","src-f4a114685ccd5715","src-e9f9a60bae408ff1","src-ae5793bc7e7c18e8","src-483ab309b45b2553","src-3488f46ef184d355","src-13b398730e8f3c68","src-36bef7808bc580dd","src-c5bce43b7d5449c2"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `ship-structural-contract` | adapted | runtime | NOT_RUN |
| `ship-canonical-contracts` | adapted | runtime | NOT_RUN |
| `ship-retained-package` | adapted | runtime | NOT_RUN |
| `ship-isolation-and-retention` | adapted | runtime | NOT_RUN |
| `ship-target-approval` | adapted | runtime | NOT_RUN |
| `ship-candidate-idempotency` | adapted | runtime | NOT_RUN |
| `ship-pr-and-docs` | adopted | agent-workflow | NOT_RUN |
| `ship-ci-wait` | adapted | runtime | NOT_RUN |
| `ship-phase-recovery` | adapted | runtime | NOT_RUN |
| `ship-detached-phase-runner` | replaced | agent-workflow | NOT_RUN |
| `ship-rollback` | adapted | provider-boundary | NOT_RUN |
| `ship-retrospective` | adapted | agent-workflow | NOT_RUN |
| `ship-global-retro-metrics` | not-applicable | agent-workflow | NOT_RUN |
| `ship-vendor-runtime` | retired | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [garrytan/gstack / ship/SKILL.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/ship/SKILL.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `884378d695bbfa4786bf03bca2593ccf0e90d45d` |
| [obra/superpowers / skills/verification-before-completion/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/verification-before-completion/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `7d45333cc4a49c57a80df6c1fe2fa777a207afbc` |
| [garrytan/gstack / ship/DRIVER.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/ship/DRIVER.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `f42ae58e8057986121807a50c7ba298cf7658f19` |
| [garrytan/gstack / qa/sections/scope.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/qa/sections/scope.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `248ba4ab3a8e1e66335e0b1518d0c03898e1065f` |
| [garrytan/gstack / docs/ship-policy.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/docs/ship-policy.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `bdcbf23d3f00fc0f560bb134ac0647f89bc21f78` |
| [garrytan/gstack / docs/writing-prs.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/docs/writing-prs.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `5c7c697ed5e5b20d9187c0e5354e4eb8f6138f4b` |
| [garrytan/gstack / ship/sections/pr-body.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/ship/sections/pr-body.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `74fbaf166051e686d82566c72a0277071f87dd7e` |
| [garrytan/gstack / lib/pr-wait.ts](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/lib/pr-wait.ts) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `9caebe325381b3f00d44420753c9e52f362000f7` |
| [garrytan/gstack / lib/pr-wait-github.ts](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/lib/pr-wait-github.ts) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `95b1862e4309c03b4da10faf3b8be64f6738bb53` |
| [garrytan/gstack / lib/ci-gate.ts](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/lib/ci-gate.ts) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `8e3e2ca16a90f5fe3405984deed8447375118b2b` |
| [garrytan/gstack / lib/ship-phase.ts](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/lib/ship-phase.ts) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `c04fa829b124e85043001791b9902cebb8432b30` |
| [garrytan/gstack / lib/ship-clock.ts](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/lib/ship-clock.ts) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `7a75899554f14b2aeaf91f77d13d320400203f4e` |
| [garrytan/gstack / retro/SKILL.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/retro/SKILL.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `89a355e5ec30717780fbdbdbc4e4606a5990c1c1` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->


## 2026-11-26 adaptive delivery follow-up (approved)

The delivery design was extended after a fresh audit of the current AIB main
candidate `9221b9b30c946e1abaedabcd17674fbb228214b4`, gstack main
(`e6dd567349e85506127c2f4cf69a0392923c032c`) and Superpowers
(`22f0b463e7a5e579904dd6211a520321035526f7`).

### Newly reviewed upstream material

| Source | Revision | Adopted capability |
| --- | --- | --- |
| `garrytan/gstack/land-and-deploy/SKILL.md.tmpl` | current main at audit time | PR/head/base identity, complete CI gate, merge readback, deployment revision matching, staging/canary separation, explicit rollback and independent deploy report |
| `garrytan/gstack/setup-deploy/SKILL.md` | current main at audit time | project-owned deployment configuration, idempotent configuration update and post-write health/status observation |
| `garrytan/gstack/ship/SKILL.md` | current main at audit time | fresh verification, reviewed-tree drift detection, idempotent PR/version handling and every-Ship documentation audit |
| `garrytan/gstack/retro/SKILL.md.tmpl` | current main at audit time | freshness guard, metric snapshot, same-window comparison and follow-through |
| `obra/superpowers/skills/verification-before-completion/SKILL.md` | `22f0b463e7a5e579904dd6211a520321035526f7` | no completion claims without fresh evidence |
| `obra/superpowers/skills/finishing-a-development-branch/SKILL.md` | `22f0b463e7a5e579904dd6211a520321035526f7` | safe integration choice, merged-tree re-verification and non-force cleanup |
| `obra/superpowers/skills/executing-plans/SKILL.md` | `22f0b463e7a5e579904dd6211a520321035526f7` | bounded whole-branch review and critical/important finding closure |

These are capability sources only. Their command names, runtime, telemetry,
global state, detached runner and independent task records are not imported.

### AIB-native delivery contract

New delivery-intent runs use `dev-ship/v2` in the existing canonical
delivery record. The record contains one immutable Delivery Candidate,
candidate-bound operation receipts and provider observations. A deterministic
idempotency key prevents duplicate PR, merge, release, CNB job, artifact,
deployment or rollback operations. Interrupted work resumes by re-querying the
remote target and the existing AIB handoff/checkpoint; it never blindly
replays a mutation.

GitHub remains the PR/merge/release observation provider. CNB may provide
build, test, image, OCI, staging, canary and production execution when the
project policy enables it. AIB remains the sole Review/Ship decision owner,
Plane / Agent-OS remains the formal task authority and Octop Memory only
receives sanitized retrospective pointers.

CI diagnosis is Agent-led but the gate is deterministic. Only one automatic
retry is allowed for a classified transient provider or queue failure; a
second retry needs explicit approval. Unknown, auth, permission, schema and
candidate-drift conditions block. Migration, rollout and rollback receipts
bind the same candidate and artifact; production PASS requires revision
matching and target Smoke. Automatic migration and automatic rollback engines
are intentionally not introduced.

### Capability disposition after this follow-up

- `ship-ci-wait`: adapted to candidate-bound provider observations and
  bounded Agent-led waiting; no background watcher.
- `ship-phase-recovery`: adapted to canonical delivery receipts plus existing
  handoff/checkpoint resume.
- `ship-detached-phase-runner`: intentionally replaced by the AIB receipt and
  resume contract; gstack's detached runtime and global budget store remain
  retired.
- `ship-rollback`: adapted to explicit rollback plans and revision-bound
  evidence; no automatic rollback executor.
- `ship-pr-and-docs`: adopted with idempotent PR lookup, version drift checks
  and an every-Ship documentation audit.
- `ship-retrospective`: adapted to delivery-scoped receipt and sanitized
  Octop Memory learning; no global productivity ledger.

Static and fixture validation can prove the contract only. Real GitHub/CNB
execution, deployment, migration, rollback, Plane/Agent-OS updates and
three-host acceptance remain separate `NOT_RUN` evidence until exercised.
