# `dev-verify` source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This record lists the upstream material read for the native AIB verification
skill. It records adapted capabilities without installing an upstream workflow
or creating a second task state.
## Retrieval record

- Retrieval date: 2026-11-21 UTC.
- Historical source pack ref: `ripotala2024/lingmiao-marketplace` main commit
  `b0e6418f24eff06ae2789cf60d119c67cff48edb`.
- No route registry, hook, manifest, installer, or shared configuration was
  edited while reading this source pack.

## Exact sources

| ID | Repository and exact source path | Fixed commit and source date | License | Read date | Material used |
|---|---|---|---|---|---|
| AIB-1 | `ripotala2024/lingmiao-marketplace/docs/decisions/0006-aib-native-prototype-driven-workflow.md` | `b0e6418f24eff06ae2789cf60d119c67cff48edb`, blob `10f90ff88cdf99cae777e3718319cdf60acb4c61`, 2026-11-20 | internal decision record, license not found | 2026-11-21 | Feature, Bug, MVP, evidence and documentation boundaries, one authoritative Feature Spec and Task DAG, and formal task ownership. |
| AIB-2 | `ripotala2024/lingmiao-marketplace/plugins/lingmiao-ai-bridge/protocols/decision-tree.md` | `b0e6418f24eff06ae2789cf60d119c67cff48edb`, blob `4b6daad0291cbb03bf03174c547285bec76b98a9`, 2026-11-20 | internal protocol, license not found | 2026-11-21 | `dev-verify` route, evidence statuses, Playwright provider, docsImpact handoff, and routing boundaries. |
| AIB-3 | `ripotala2024/lingmiao-marketplace/staging/core/contracts/evidence/evidence.schema.json` | workspace source pack, no upstream Git commit | project contract, license not exposed | 2026-11-21 | Required evidence fields and status enum. |
| SP-1 | `obra/superpowers/skills/verification-before-completion/SKILL.md` | `22f0b463e7a5e579904dd6211a520321035526f7`, blob `7d45333cc4a49c57a80df6c1fe2fa777a207afbc`, 2026-11-03 | MIT, root `LICENSE` blob `abf0390320aa14406af7a520b9b0739fdda9bf08` | 2026-11-21 | Fresh evidence before claims, command-specific proof, complete output and exit-code reading, red-green regression proof, requirements checklist, and independent verification of agent work. |
| GS-1 | `garrytan/gstack/qa/SKILL.md` | `e096fa850c028c2b7d637bf843b67a7df5ebe210`, blob `581adba24cd68f878bf10fe8fee5b9eac916054f`, 2026-11-21T07:26:14Z | MIT, root `LICENSE` blob `35029511144443297cad2d26e4bac17d0e352f93` | 2026-11-21 | Surface selection, scoped QA, setup prerequisites, functional and browser evidence, severity and report discipline, and explicit blocked coverage. |
| GS-2 | `garrytan/gstack/qa/sections/scope.md` | same commit, blob `248ba4ab3a8e1e66335e0b1518d0c03898e1065f` | MIT, same root license | 2026-11-21 | Browser versus functional boundary, isolation, ownership, and announcing scope before probes. |
| GS-3 | `garrytan/gstack/qa/sections/system-functional.md` | same commit, blob `50b281ad7b91c35eb53db648c31b41abb76087c8` | MIT, same root license | 2026-11-21 | Contract map for success, invalid input, auth, state, retry, duplicate, concurrency, timeout, and partial-failure probes. |
| GS-4 | `garrytan/gstack/qa/sections/browser-setup.md` | same commit, blob `1541fa4e7ca11874565b4c4cbeb990763f64c7c0` | MIT, same root license | 2026-11-21 | Explicit browser setup, isolated target, credential boundary, untrusted page output, one-flow scripts, and Playwright-compatible evidence expectations. |
| GS-5 | `garrytan/gstack/qa/sections/browser-verify.md` | same commit, blob `b0be1de9275d3b818af71e1fc2c358aedf522c5f` | MIT, same root license | 2026-11-21 | Replaying the original browser defect, adjacent happy path, fresh screenshots, console and snapshot comparison. |
| GS-6 | `garrytan/gstack/qa/sections/qa-patterns.md` | same commit, blob `b9d40e55e099480391ca5acbe7d99b0c19488e4b` | MIT, same root license | 2026-11-21 | Diff-aware scope, baseline and exploratory checkpoints, browser-flow evidence and coverage reporting. |
| GS-7 | `garrytan/gstack/qa/sections/test-bootstrap.md` | same commit, blob `65fa05e5128cf76a71af8b5e5228e7341f01be04` | MIT, same root license | 2026-11-21 | Reusing an existing test framework, documenting command evidence, and refusing a second framework when tests already exist. |

## Capability disposition

### Absorbed

- **Evidence before claims.** Every PASS is backed by a fresh command or
  interaction, complete output or exit status, and a contract mapping.
- **Verification surface selection.** Static, unit, functional, build, browser,
  visual, integration, and CI checks are selected independently from the actual
  target and project instructions.
- **Functional contract coverage.** The probes cover invalid input, auth,
  transitions, retries, duplicates, concurrency, cancellation, and partial
  failure when the contract requires them.
- **Browser repair replay.** A fixed browser defect is replayed with the exact
  original steps and one adjacent happy path, with fresh console and visual
  evidence.
- **Evidence and blocker reporting.** Unrun prerequisites remain BLOCKED or
  NOT_RUN with a reason and affected acceptance IDs. They do not become passes.
- **Existing framework reuse.** Repository-native commands and installed
  Playwright/Test tooling are used before any new test setup is considered.

### Adapted

- **AIB evidence contract.** Upstream QA reports become one `evidence.json`
  record per check using the repository's five statuses and schema. Evidence is
  indexed by Feature acceptance, Bug regression, or MVP contract.
- **AIB lifecycle boundary.** QA's broad workflow becomes `dev-verify`, with
  repairs routed to `dev-build` or `dev-debug`, documentation routed to
  `dev-doc`, and release work routed to `dev-ship`.
- **Browser runtime.** gstack's browser fallback and vendor-specific Aside
  setup are replaced by the AIB default Playwright CLI / Playwright Test
  provider and its repository-hosted setup.
- **Report artifacts.** gstack's report, screenshot, and baseline ideas become
  a project-scoped `.aib-runtime/evidence/<run-id>` directory with sanitized
  artifacts and an acceptance matrix.
- **Safety and isolation.** Upstream browser consent, credential, page-content,
  and cleanup rules are retained as AIB scope and evidence rules without
  copying gstack telemetry, onboarding, or external agent execution.
- **Task and issue state.** Upstream QA mode labels and health scores are
  adapted into evidence statuses and remaining-risk records. Plane / Agent-OS
  remains the formal state authority.

### Retired

- gstack's `qa` and `qa-only` command names, preamble telemetry, question
  tuning, Aside dependency, `$B` daemon, external browser fallback, and
  automatic issue-fixing workflow.
- Any QA framework bootstrap that installs a second test stack or writes project
  configuration without an explicit project request.
- Superpowers' wording that treats absence of a fresh run as a violation is
  retained as a gate rule, not as a user-facing accusation or a second hook.
- Upstream report health-score categories and vendor-specific templates are not
  AIB acceptance state. AIB records contract evidence and risk instead.
- Automatic browser or external-service mutation, credential handling, and
  unbounded retry.

## Verification performed

- Fetched every exact source path listed above at its pinned commit.
- Confirmed source blob IDs from the GitHub file responses and root MIT license
  blobs for both upstream repositories.
- Re-read the AIB decision tree and ADR-0006 route and evidence sections.
- Reviewed the full Superpowers verification skill and the full gstack QA
  sections listed above, including browser setup, browser repair verification,
  functional contract probes, scope, QA patterns, and test bootstrap.
- Checked that this skill declares `dev-verify/v1`, emits the AIB evidence
  schema fields, preserves PASS/FAIL/SKIPPED/NOT_RUN/BLOCKED, and routes repair,
  docs, and release work to their authoritative skills.
- No plugin registry, hook, manifest, installer, or shared configuration was
  edited.

Host installation and live browser/CI execution remain an integration concern.
The repository's native validator and a sample evidence-schema validation should
run before the branch is reported ready.

## 2026-11-21 installed-runtime repair

- Source: current native Skill and ADR-0005/0006 on main `5fdca8bd19142c22b8bea0680750f3a61bdb0cd4`, read 2026-11-21.
- Closed the direct-to-ship prose bypass; executable evidence hands off to dev-review.
- Existing upstream versions, licenses and absorbed/adapted/retired records above remain the provenance authority; no new upstream material was introduced.


## 2026-11-22 upstream capability closure

The source pack now records the AIB equivalents for the upstream QA execution
phases and CI/browser evidence gates above. The implementation intentionally
keeps gstack's `qa` command and telemetry out of the runtime, while retaining
its scope, isolated-target, replay, checkpoint, and complete-coverage behavior.
AIB's phase records, evidence IDs, bounded CI wait, and explicit
`BLOCKED`/`NOT_RUN` resume rules are the required replacement.

## 2026-11-22 runtime evidence audit

Re-read the pinned Superpowers verification workflow, gstack QA scope and
functional/browser procedures, and the implementation behind gstack's CI helper.
The following files identify implementation code, rather than wrapper names:

| Upstream implementation | Fixed commit | Verified Git blob |
|---|---|---|
| `garrytan/gstack/lib/pr-wait.ts` | `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `9caebe325381b3f00d44420753c9e52f362000f7` |
| `garrytan/gstack/lib/ci-gate.ts` | `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `8e3e2ca16a90f5fe3405984deed8447375118b2b` |
| `garrytan/gstack/lib/checks.ts` | `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `729753b5de718c3b77f3d0ef68c35d43e692e157` |

- Added `contracts/evidence/validate-evidence.mjs` and strengthened the installed evidence
  schema: full source revision, observation time, actual exit/timeout status,
  nonempty retained artifacts, reasons for non-PASS or optional checks, and
  complete candidate-bound required CI check observations.
- `tests/aib-core/delivery-runtime-audit.test.mjs` exercises positive and negative
  evidence, stale/failed/pending CI, missing acceptance, escaping artifacts and
  malformed credential-bearing JSON. Delivery independently loads retained
  artifacts and the canonical Feature/Bug contract; self-reported evidence IDs
  cannot replace those inputs.
- Surface selection, exploratory probes, browser replay, phase execution and
  bounded CI polling remain Agent workflows. The deterministic validator checks
  supplied observations; it does not execute tests, discover branch-protection
  policy, poll CI or authenticate an external artifact URL. Remote-only artifact
  access remains `NOT_RUN` and needs a sanitized retained local observation.
- Upstream browser runtimes remain replaced by Doctor-managed Playwright.
  Automatic fixing stays in dev-build/dev-debug. Vendor telemetry, global QA
  score state and a second test framework remain intentionally retired.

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

<!-- aib-capability-ids: ["verify-evidence-gate","verify-surface-selection","verify-browser-provider","verify-status-and-errors","verify-ci-proof","verify-ci-watcher","verify-ci-observation-receipt","verify-canonical-acceptance","verify-retained-evidence","verify-repair-routing","verify-vendor-scoring","ui-fidelity-replay-and-platform-evidence","adaptive-verification-profile","candidate-baseline-resume","ci-observation-protocol","verify-handoff-scope-routing"] -->
<!-- aib-source-ids: ["src-640fe9142e05a71d","src-f627832f710bc07c","src-659f5247c070ae7e","src-7345b68b4cf29f0f","src-bac6388ab9d3d2ee","src-e8c537f38b452097","src-ae5793bc7e7c18e8","src-3488f46ef184d355","src-483ab309b45b2553","src-72d82a354ce3c8ac","src-55138e60a69506e9","src-d432706aad87fa4b"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `verify-evidence-gate` | adapted | runtime | NOT_RUN |
| `verify-surface-selection` | adopted | agent-workflow | NOT_RUN |
| `verify-browser-provider` | replaced | provider-boundary | NOT_RUN |
| `verify-status-and-errors` | adapted | runtime | NOT_RUN |
| `verify-ci-proof` | adapted | runtime | NOT_RUN |
| `verify-ci-watcher` | missing | agent-workflow | NOT_RUN |
| `verify-ci-observation-receipt` | adapted | runtime | NOT_RUN |
| `verify-canonical-acceptance` | adapted | runtime | NOT_RUN |
| `verify-retained-evidence` | adapted | runtime | NOT_RUN |
| `verify-repair-routing` | replaced | agent-workflow | NOT_RUN |
| `verify-vendor-scoring` | retired | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [obra/superpowers / skills/verification-before-completion/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/verification-before-completion/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `7d45333cc4a49c57a80df6c1fe2fa777a207afbc` |
| [garrytan/gstack / qa/SKILL.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/qa/SKILL.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `581adba24cd68f878bf10fe8fee5b9eac916054f` |
| [garrytan/gstack / qa/sections/system-functional.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/qa/sections/system-functional.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `50b281ad7b91c35eb53db648c31b41abb76087c8` |
| [garrytan/gstack / qa/sections/scope.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/qa/sections/scope.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `248ba4ab3a8e1e66335e0b1518d0c03898e1065f` |
| [garrytan/gstack / qa/sections/browser-setup.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/qa/sections/browser-setup.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `1541ca4e7ca11874565b4c4cbeb990763f64c7c0` |
| [garrytan/gstack / qa/sections/browser-verify.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/qa/sections/browser-verify.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `b0be1de9275d3b818af71e1fc2c358aedf522c5f` |
| [garrytan/gstack / lib/pr-wait.ts](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/lib/pr-wait.ts) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `9caebe325381b3f00d44420753c9e52f362000f7` |
| [garrytan/gstack / lib/ci-gate.ts](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/lib/ci-gate.ts) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `8e3e2ca16a90f5fe3405984deed8447375118b2b` |
| [garrytan/gstack / lib/pr-wait-github.ts](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/lib/pr-wait-github.ts) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `95b1862e4309c03b4da10faf3b8be64f6738bb53` |
| [garrytan/gstack / qa/sections/test-bootstrap.md](https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/qa/sections/test-bootstrap.md) @ `e096fa850c028c2b7d637bf843b67a7df5ebe210` | `65fa05e5128cf76a71af8b5e5228e7341f01be04` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->


## 2026-11-26 adaptive evidence follow-up

This follow-up was reviewed against merged main 746bdacc6a71ac760df7e89f43b4d714396c2243 and the current upstream review heads: Superpowers verification 22f0b463, gstack QA e6dd567, and the current gstack CI/check sources. The pinned source table remains historical and reproducible; the current heads were inspected for drift and no runtime wrapper was imported.

The follow-up keeps one authoritative Feature Spec, Task DAG, evidence index, and delivery plane. It adds only Agent-consumed workflow rules: a derived verification matrix, immutable candidate/base/Spec/DAG/profile tuple, adaptive quick/targeted/full/regression profiles, bounded CI observation without a watcher, browser retry lifecycle, and resume-safe handoff and return routing. The gstack Aside/saveArtifact wrapper and telemetry/health state remain excluded; retained report and artifact paths are sufficient. Current gstack check observation also replaces an older cancelled same-name attempt only when the newer attempt is provably for the same head/provider; otherwise the observation remains blocked or errored. Matt Pocock, BMAD, and OpenSpec implementation guidance remains owned by dev-build/dev-spec and is consumed here only through their approved outputs.

| Capability | Disposition | Host acceptance |
|---|---|---|
| adaptive-verification-profile | adapted agent workflow | NOT_RUN |
| candidate-baseline-resume | adapted agent workflow | NOT_RUN |
| ci-observation-protocol | adapted agent workflow | NOT_RUN |
| verify-handoff-scope-routing | adapted agent workflow | NOT_RUN |

The two gstack source records already present in the exact-source table (src-55138e60a69506e9 for QA patterns and src-d432706aad87fa4b for check inventory/trust) are now included in the capability and source markers. Verification command-policy trust is bound to the candidate worktree; registered worktrees may share it, while unregistered directories cannot inherit it. Real browser, host, CI, cross-device, and multi-agent acceptance remain NOT_RUN.


## 2026-11-26 candidate-bound CI observation receipt follow-up

This follow-up is based on merged main
`746bdacc6a71ac760df7e89f43b4d714396c2243`. It rechecked the current gstack
QA/check observation material at `e6dd567349e85506127c2f4cf69a0392923c032c`
and Superpowers verification-before-completion and executing-plans at
`22f0b463e7a5e579904dd6211a520321035526f7`.

The absorbed behavior is deliberately narrow: identify the exact candidate,
run the complete command or provider observation, read the final status and
output, preserve failed attempts, and refuse stale or partial proof. The
existing `verificationHandoff` remains the sole evidence authority. It now
accepts an optional `ciObservation` receipt with candidate-bound run IDs,
complete check inventories, canonical snapshot digests, bounded polling metadata
and a concrete resume action. Two identical successful observations are
required for a PASS receipt.

Only transient provider and queue failures receive one automatic retry. The
helper classifies the retry but never executes it, preserving the Agent-driven
workflow and the existing AIB boundary. No background watcher, scheduler,
telemetry collector or second CI state system is introduced. The
`verify-ci-watcher` capability remains missing by design; the new
`verify-ci-observation-receipt` capability records deterministic validation of
the Agent/provider receipt.

Real GitHub/CNB polling, authenticated provider access, cross-device resume,
browser/host execution and three-host acceptance remain NOT_RUN.
