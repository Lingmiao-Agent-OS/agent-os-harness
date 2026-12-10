# `dev-review` source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This record lists the Review, OCR, and repository-audit material read for the
native AIB `dev-review` skill. The implementation keeps AIB's review receipt and
formal Plane / Agent-OS state separate. It does not vendor an upstream runtime,
install OCR, or create a second task ledger.
## Retrieval record

- Retrieval date: 2026-11-21 UTC.
- AIB target authority: ADR-0005, ADR-0006, and the current
  `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` route for `dev-review`.
  The AIB route snapshot used during Skill creation was read at commit
  `569b09f5ba69d25d1db5d2216c7e17714bf36595`. The implementation branch decision records were read at commit `47be21f93b86082f10bbc4e206fe906d983d5a45`.
- Upstream material was read from shallow clones at the fixed commits below.
  File blob IDs were verified locally with `git rev-parse HEAD:<path>`.
- No route registry, hook, manifest, installer, Doctor configuration, or shared
  task-state file was edited for this source pack.

## Exact sources

| ID | Repository and exact source path | Fixed commit and source date | License | Material used |
| --- | --- | --- | --- | --- |
| AIB-1 | `ripotala2024/lingmiao-marketplace`, `docs/decisions/0005-skill-and-hook-simplification.md` | `47be21f93b86082f10bbc4e206fe906d983d5a45`, blob `4d23f5248f94bb987c0fd52956836f90ff4d6608`, 2026-11-21 | Internal decision record, license not inferred | Doctor-only component maintenance, one native route, and no competing default workflow. |
| AIB-2 | Same repository, `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | `47be21f93b86082f10bbc4e206fe906d983d5a45`, blob `0477db9eaac14767009ce5db8e1ec35cdb483b0d`, 2026-11-21 | Internal decision record, license not inferred | Feature/Bug/MVP boundaries, one Feature Spec and one Tasks DAG, evidence handoff, and Plane / Agent-OS formal state. |
| AIB-3 | Same repository, `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` | `569b09f5ba69d25d1db5d2216c7e17714bf36595`, 2026-11-21 | Internal protocol, license not inferred | `dev-build → dev-verify → dev-review → dev-ship`, with `dev-review` as the repository-level Review gate and no Feature/Bug/MVP state ownership. |
| OCR-1 | `alibaba/open-code-review`, `skills/open-code-review-delegate/SKILL.md` | `39515dca6161fb7fd176d87704b2b10e5f7a0c36`, blob `78bb26d19f2b2e6f56a16ef8673e208a04251855`, 2026-11-21T16:41:07+08:00 | Apache-2.0 | LLM-free delegation workflow, mode/ref preview, deterministic rule resolution, complete file coverage, finding schema, severity triage, and bounded troubleshooting. |
| OCR-2 | Same repository, `cmd/opencodereview/delegate_cmd.go` | Same commit, reviewed implementation | Apache-2.0 | `schema_version`, `workspace|range|commit` modes, `reviewable_files`/`excluded_files`, same-ref rule calls, and `--format json` compatibility behavior. |
| OCR-3 | Same repository, `internal/delegate/rulegroup.go` | Same commit, reviewed implementation | Apache-2.0 | Grouping by source, matched pattern, and resolved rule text so provenance is not lost. |
| OCR-4 | Same repository, `internal/scan/preview.go` and `internal/config/rules/sniffer.go` | Same commit, reviewed implementation | Apache-2.0 | Read-only preview, no session side effect, ordered rule selection, secret/binary/path filters, and bounded content sniffing. |
| OCR-5 | Same repository, `plugins/open-code-review/plugin.json` | Same commit, blob `bfb9ff10881f7639e3680e658d2b5be9545f7c55` | Apache-2.0 | CLI/skill identity, runtime ownership, and no implicit AIB installation. |
| OCR-6 | Same repository, `pages/src/content/docs/en/cli-reference.md` | Same commit, blob `7ed6ba12a22d8681bdc823a28bf8f24598a354d9` | Apache-2.0 | Supported preview, range, commit, output, audience, exclude, background, timeout, and JSON flags. |
| OCR-7 | Same repository, `pages/src/content/docs/en/review-rules.md` | Same commit, blob `19b6e186df7df68c5603e1687d052317399aec67` | Apache-2.0 | Project/global/system rule priority, include/exclude behavior, first-match semantics, and protected secret paths. |
| OCR-8 | Same repository, `pages/src/content/docs/en/reviewing-requirements.md` | Same commit, blob `8216ce01904304b6c2908552c62702c2469393b7` | Apache-2.0 | Passing concise local acceptance criteria as review background and requirement traceability limits. |
| MP-1 | `mattpocock/skills`, `skills/engineering/code-review/SKILL.md` | `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, blob `83183e0ad36fd0eef25d37c7e483284b7e34c1f0`, 2026-11-19T13:34:58Z | MIT | Fixed-point three-dot diff, standards/spec axes, documented standards plus Fowler smell baseline, and separate reports. |
| MP-2 | Same repository, `skills/engineering/code-review/agents/openai.yaml` | Same commit, blob `9076774ba327f49068db9273feceda03bfe940fa` | MIT | Review display metadata only. No provider-specific runtime was copied. |
| SP-1 | `obra/superpowers`, `skills/requesting-code-review/SKILL.md` | `22f0b463e7a5e579904dd6211a520321035526f7`, blob `68d338a58ecdd8b77bfbb519b781ef223dbbb842`, 2026-11-03T14:17:07-08:00 | MIT | Fresh reviewer context, review before merge, severity triage, and acting on findings. |
| SP-2 | Same repository, `skills/receiving-code-review/SKILL.md` | Same commit, blob `950da7b74bf6dbed6b8726d12ddadd65a9f5fda7` | MIT | Verify feedback against codebase reality, clarify ambiguous findings, test each repair, and reasoned pushback. |
| SP-3 | Same repository, `skills/requesting-code-review/code-reviewer.md` | Same commit, reviewed prompt template | MIT | Read-only reviewer brief, plan/spec alignment, architecture/security/testing checks, file-line evidence, and explicit merge assessment. |
| GS-1 | `garrytan/gstack`, `review/SKILL.md` | `cc0896560abbaeed0b1df4157900fd2f50f76d66`, blob `6d59c741ea14bee39523180d3a2d612ff1fca243`, 2026-11-21T02:23:54-08:00 | MIT | Full-diff pre-landing review, scope drift, gate integrity, specialist/adversarial passes, and report completion discipline. |
| GS-2 | Same repository, `review/checklist.md` | Same commit, blob `074ff3d8208cd5c352b0000aee07d377ffae3ed5` | MIT | Critical versus informational calibration, confidence/evidence gate, sideways sweep, security, state, test, and docs checks. |
| GS-3 | Same repository, `review/sections/adversarial.md` | Same commit, blob `2ab26ed30b5d11359515c09ea8af8aab0e250db9` | MIT | Attacker/chaos review, release-blocking severity floor, and bounded adversarial evidence. |
| GS-4 | Same repository, `review/sections/review-army.md` | Same commit, blob `fa3d1de5b2e03550e587e0dd98230d36deaa5a1e` | MIT | Specialist selection, focused security/performance/state/test reviewers, and bounded aggregation. |
| GS-5 | Same repository, `review/specialists/security.md`, `testing.md`, `state-machines.md`, `targeted.md`, `data-migration.md`, `api-contract.md`, `maintainability.md`, `performance.md`, `red-team.md`, `simplification.md` | Same commit, reviewed in full | MIT | Specialist checklists for auth/secrets, negative-path tests, state-machine round trips, migration/API boundaries, performance, red-team, and simplification. |

## Capability disposition

### Absorbed

- Fixed-point review of workspace, commit, and branch-range changes with a
  complete changed-file inventory after the `dev-verify` evidence gate.
- OCR's deterministic file selection, rule provenance, protected-path filtering,
  and requirement background shape.
- Independent Standards and Contract/Spec axes with separate findings.
- Evidence-first findings anchored to changed file/line, confidence calibration,
  severity, and a clear result/next route.
- Adversarial checks for authorization, secrets, input boundaries, state
  transitions, retries, destructive effects, spend limits, and test gaps.
- Review coverage ledger, explicit skipped/excluded reasons, and no silent
  omission of files.
- Reviewer feedback discipline, including verification before repair and a
  bounded handoff to the implementation owner.
- Documentation, migration, API, and unchanged-caller impact checks.

### Adapted

- OCR delegation becomes the preferred deterministic front end after
  `dev-verify` and before `dev-ship`. AIB does not
  create OCR sessions, call a second provider, expose credentials, or auto-install
  the CLI. Doctor/host owns component installation and provider repair.
- Matt Pocock's two axes become AIB report sections. The Spec axis consumes the
  Feature Spec, Bug Record, MVP contract, or explicit requirements and may be
  `NOT_RUN` when no contract exists. The Standards axis includes repository
  standards and Fowler smells as judgement calls.
- Superpowers' reviewer subagent pattern becomes an optional host capability.
  Native AIB emits one review receipt and routes fixes to `dev-build`, so no
  parallel task ledger, issue board, or second review state is created.
- gstack's specialist army, telemetry, Aside, question tuning, browser setup,
  and command contracts become bounded review checks and evidence fields. Fresh
  execution proof remains `dev-verify`.
- OCR severity (`critical|high|medium|low`) is retained for findings while AIB
  run result uses `PASS|FAIL|BLOCKED|NOT_RUN`. Formal project and bug statuses
  remain Plane / Agent-OS owned.
- OCR's JSON manifest is normalized into `review.json` with AIB contract and
  next-route fields. Upstream rule files are read-only inputs.

### Retired

- OCR native provider mode, `ocr review` model calls, independent provider keys,
  and automatic npm installation from a Skill invocation.
- Upstream `/review`, `/code-review`, `open-code-review`, gstack command names,
  telemetry, Aside, question-tuning, external browser fallback, and vendor
  onboarding. Compatibility aliases, if any, are owned by the AIB route registry.
- Automatic edits, commits, merges, PR comments, releases, and direct updates to
  Feature/Bug/Task status. Findings route to `dev-build`; proof routes to
  `dev-verify`.
- A second task checklist, issue tracker, review session database, or hidden
  workflow state. The review directory is an evidence receipt only.
- Severity-only or heuristic findings without a changed-code anchor, source
  requirement, confidence, and recommendation.

## Verification performed

- Shallow-cloned OCR, Superpowers, Matt Pocock, and gstack at the fixed commits
  above and verified each commit/date and listed blob ID locally.
- Read the complete OCR delegation Skill, delegate command, rule grouping,
  preview/filter implementation, plugin manifest, CLI reference, rule guide, and
  requirements guide.
- Read the complete Matt Pocock review Skill and agent metadata, Superpowers
  requesting/receiving/reviewer files, and gstack review Skill, checklist,
  adversarial/review-army sections, and the listed specialist checklists.
- Confirmed the native Skill has `dev-review/v1`, the latest main route order
  `dev-build → dev-verify → dev-review → dev-ship`, explicit read-only boundaries,
  workspace/commit/range handling, OCR JSON fallback behavior, complete coverage
  accounting, separate axes, security/state/test/docs checks, and AIB next routes.
- Confirmed both staged copies are byte-identical and contain no route, hook,
  manifest, installer, or project-status mutation.

Host installation, OCR availability, live review execution, and full repository
CI remain integration concerns. A later integration pass should run the native
skill validator and one dry-run preview in a real Git checkout.


## Native adapter closure

- `providers/ocr/review-provider.mjs` is the AIB read-only adapter for the OCR delegation contract. It resolves the Doctor-owned binary or an explicitly selected executable, removes credential-like environment variables, sets `OCR_NO_UPDATE=1`, invokes only `delegate preview` or `delegate rule`, validates `schema_version`, and returns PASS/BLOCKED JSON without editing the candidate.
- `contracts/task/task-dag.schema.json` and `contracts/delivery/delivery-record.schema.json` define the machine contracts consumed by implementation planning and shipping evidence.
- `contracts/task/validate-task-dag.mjs` validates the single `tasks.md` JSON contract block, dependency graph, acceptance coverage, risk gates, and status evidence.
- `contracts/delivery/validate-delivery.mjs` validates the delivery record authority, candidate SHA, Review result, approval, evidence, and terminal status.

## Review contract verification

- absorbed: repository-level Review after objective verification, fixed base/head/commit scope, complete coverage ledger, evidence-first findings, OCR/manual/host Provider choices, and explicit PASS/WAIVED/FAIL/BLOCKED/NOT_RUN results.
- adapted: AIB Review Record fields, Doctor-managed OCR with delegation preferred, previous-record and changed-since references for incremental re-review, and a read-only provider boundary that returns fixes to dev-build.
- retired: duplicate full Review inside dev-build or dev-verify, implicit provider installation, automatic code edits, and any second formal task state.

Verification covers the route registry, Review Record schema, Provider ownership, Doctor component handling, and Node contract tests.

## 2026-11-21 installed-runtime repair

- Source: current native Skill and ADR-0005/0006 on main `5fdca8bd19142c22b8bea0680750f3a61bdb0cd4`, read 2026-11-21.
- Aligned the JSON example, finding fields, WAIVED handling and outputs with the existing schema.
- Existing upstream versions, licenses and absorbed/adapted/retired records above remain the provenance authority; no new upstream material was introduced.

## 2026-11-22 provider and review-gate audit

Re-read the actual upstream delegation command, preview inventory and rule-group
implementations, alongside the pinned two-axis and specialist review workflows:

| Upstream implementation | Fixed commit | Verified Git blob |
|---|---|---|
| `alibaba/open-code-review/cmd/opencodereview/delegate_cmd.go` | `39515dca6161fb7fd176d87704b2b10e5f7a0c36` | `d38150c9fe7fb20aee8b77c3df2ed38d67cf024f` |
| `alibaba/open-code-review/internal/scan/preview.go` | `39515dca6161fb7fd176d87704b2b10e5f7a0c36` | `95badfbba306de92b654a13710f38175b60c5b03` |
| `alibaba/open-code-review/internal/delegate/rulegroup.go` | `39515dca6161fb7fd176d87704b2b10e5f7a0c36` | `3e7d8ba80ec4f455e95dc91d6e2df4cad6bc8daf` |

- Hardened `providers/ocr/review-provider.mjs`: pin requested refs, validate returned
  repository/mode/refs and complete inventory, preserve `(path, status)` workspace
  identity, validate exact rule paths and provenance, delimit argv paths, disable
  updates and pass only a narrow environment allowlist. An explicit project root
  cannot be replaced by inherited `AIB_PROJECT_ROOT`.
- `validate-review.mjs` now accepts an actual Git candidate inventory for ledger
  validation. `validate-delivery.mjs` computes that inventory for the retained
  current and prior Review Records, so coverage counts alone cannot pass.
  Existing incremental no-drop/no-downgrade rules remain; retained WAIVED is
  checked separately from the candidate/target delivery approval.
- Positive and negative behavior lives in
  `tests/aib-core/delivery-runtime-audit.test.mjs` and `review-record.test.mjs`:
  wrong repo/ref, missing/duplicate files, unsafe rule paths, secret environment
  variables, incomplete chains, stale candidates and expired waivers.
- Standards/spec axes and specialist/adversarial passes are host Agent review
  workflows. Record validity does not measure reviewer reasoning quality. An old
  OCR text fallback stays explicit manual work and cannot yield adapter PASS.
  Missing providers do not trigger installation or a second review session store.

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

Additional exact upstream code read: `alibaba/open-code-review/internal/diff/git.go` at `39515dca6161fb7fd176d87704b2b10e5f7a0c36`, blob `5d60263a1f4bc075484f279a125a870ea20a2bbb`; `alibaba/open-code-review/internal/agent/preview.go` at `39515dca6161fb7fd176d87704b2b10e5f7a0c36`, blob `2873ed7e4a542261115ea19791c7976e11a6e686`.

All user/provider JSON uses the shared bounded `parseContractJSON` parser, which rejects duplicate keys (including escaped equivalents) without echoing values. A FAIL label also needs retained execution/interaction observations before it can support diagnosis; an unobserved attempt stays BLOCKED or NOT_RUN.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["review-provider-scope","review-workspace-identity","review-rule-provenance","review-delegation-isolation","review-two-axes","review-adversarial-specialists","review-file-ledger","review-incremental-chain","review-waiver","review-provider-absence","review-upstream-mutations","review-adaptive-binding","review-native-manifest","review-cnb-execution"] -->
<!-- aib-source-ids: ["src-2f6cd4d48047f2d3","src-c8abb924827d7f92","src-38f66b9245bc8612","src-697c02451ce2c2ec","src-123f7b163c5e96b5","src-912009c0f99e86f9","src-c8b3e544694cfb62","src-74c45d712a79075b","src-cdd9d50a11b3259f","src-3a05a591c6e20e9a","src-0f78c2603fe6204e","src-ba049365e8a3dddf","src-c95d4b0c16545357","src-review-ocr-manifest-20261126","src-review-ocr-resolver-20261126","src-review-ocr-native-20261126","src-review-gstack-adversarial-20261126","src-review-gstack-main-20261126"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `review-provider-scope` | adapted | runtime | NOT_RUN |
| `review-workspace-identity` | adopted | runtime | NOT_RUN |
| `review-rule-provenance` | adapted | runtime | NOT_RUN |
| `review-delegation-isolation` | adapted | runtime | NOT_RUN |
| `review-two-axes` | adopted | agent-workflow | NOT_RUN |
| `review-adversarial-specialists` | adapted | agent-workflow | NOT_RUN |
| `review-file-ledger` | adapted | runtime | NOT_RUN |
| `review-incremental-chain` | adapted | runtime | NOT_RUN |
| `review-waiver` | adapted | runtime | NOT_RUN |
| `review-provider-absence` | adapted | provider-boundary | NOT_RUN |
| `review-upstream-mutations` | retired | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [alibaba/open-code-review / cmd/opencodereview/delegate_cmd.go](https://github.com/alibaba/open-code-review/blob/39515dca6161fb7fd176d87704b2b10e5f7a0c36/cmd/opencodereview/delegate_cmd.go) @ `39515dca6161fb7fd176d87704b2b10e5f7a0c36` | `d38150c9fe7fb20aee8b77c3df2ed38d67cf024f` |
| [alibaba/open-code-review / internal/scan/preview.go](https://github.com/alibaba/open-code-review/blob/39515dca6161fb7fd176d87704b2b10e5f7a0c36/internal/scan/preview.go) @ `39515dca6161fb7fd176d87704b2b10e5f7a0c36` | `95badfbba306de92b654a13710f38175b60c5b03` |
| [alibaba/open-code-review / internal/diff/git.go](https://github.com/alibaba/open-code-review/blob/39515dca6161fb7fd176d87704b2b10e5f7a0c36/internal/diff/git.go) @ `39515dca6161fb7fd176d87704b2b10e5f7a0c36` | `5d60263a1f4bc075484f279a125a870ea20a2bbb` |
| [alibaba/open-code-review / internal/agent/preview.go](https://github.com/alibaba/open-code-review/blob/39515dca6161fb7fd176d87704b2b10e5f7a0c36/internal/agent/preview.go) @ `39515dca6161fb7fd176d87704b2b10e5f7a0c36` | `2873ed7e4a542261115ea19791c7976e11a6e686` |
| [alibaba/open-code-review / internal/delegate/rulegroup.go](https://github.com/alibaba/open-code-review/blob/39515dca6161fb7fd176d87704b2b10e5f7a0c36/internal/delegate/rulegroup.go) @ `39515dca6161fb7fd176d87704b2b10e5f7a0c36` | `3e7d8ba80ec4f455e95dc91d6e2df4cad6bc8daf` |
| [alibaba/open-code-review / skills/open-code-review-delegate/SKILL.md](https://github.com/alibaba/open-code-review/blob/39515dca6161fb7fd176d87704b2b10e5f7a0c36/skills/open-code-review-delegate/SKILL.md) @ `39515dca6161fb7fd176d87704b2b10e5f7a0c36` | `78bb26d19f2b2e6f56a16ef8673e208a04251855` |
| [mattpocock/skills / skills/engineering/code-review/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/code-review/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `83183e0ad36fd0eef25d37c7e483284b7e34c1f0` |
| [obra/superpowers / skills/requesting-code-review/code-reviewer.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/requesting-code-review/code-reviewer.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `6d358b5d7d450c83cacbe450b7dbd4e673b694ad` |
| [garrytan/gstack / review/SKILL.md](https://github.com/garrytan/gstack/blob/cc0896560abbaeed0b1df4157900fd2f50f76d66/review/SKILL.md) @ `cc0896560abbaeed0b1df4157900fd2f50f76d66` | `6d59c741ea14bee39523180d3a2d612ff1fca243` |
| [garrytan/gstack / review/sections/adversarial.md](https://github.com/garrytan/gstack/blob/cc0896560abbaeed0b1df4157900fd2f50f76d66/review/sections/adversarial.md) @ `cc0896560abbaeed0b1df4157900fd2f50f76d66` | `2ab26ed30b5d11359515c09ea8af8aab0e250db9` |
| [garrytan/gstack / review/sections/review-army.md](https://github.com/garrytan/gstack/blob/cc0896560abbaeed0b1df4157900fd2f50f76d66/review/sections/review-army.md) @ `cc0896560abbaeed0b1df4157900fd2f50f76d66` | `fa3d1de5b2e03550e587e0dd98230d36deaa5a1e` |
| [obra/superpowers / skills/requesting-code-review/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/requesting-code-review/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `68d338a58ecdd8b77bfbb519b781ef223dbbb842` |
| [obra/superpowers / skills/receiving-code-review/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/receiving-code-review/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `950da7b74bf6dbed6b8726d12ddadd65a9f5fda7` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->

## 2026-11-26 source recheck and approved adaptation

Superpowers requesting/receiving code review stays at 22f0b463e7a5e579904dd6211a520321035526f7. gstack review/checklist.md and review/sections/review-army.md retained the previous blob; review and adversarial changed. OCR official v1.14.4 release metadata and actual source at d4f568f71d3a9d5c5ec972791b1509e40cd31ad1 reviewed (Apache-2.0). Do not copy upstream vendor runtime, session authority, auto-fixes or telemetry.

- alibaba/open-code-review, internal/session/manifest.go, revision d4f568f71d3a9d5c5ec972791b1509e40cd31ad1, blob 9152093c04935b8d6bdc46b20b99051ebd44d8f2 — https://github.com/alibaba/open-code-review/blob/d4f568f71d3a9d5c5ec972791b1509e40cd31ad1/internal/session/manifest.go
- alibaba/open-code-review, internal/llm/resolver.go, revision d4f568f71d3a9d5c5ec972791b1509e40cd31ad1, blob 93b09ad701a02819f429c27ad221179048e790c0 — https://github.com/alibaba/open-code-review/blob/d4f568f71d3a9d5c5ec972791b1509e40cd31ad1/internal/llm/resolver.go
- alibaba/open-code-review, cmd/opencodereview/review_cmd.go, revision d4f568f71d3a9d5c5ec972791b1509e40cd31ad1, blob a5d822f7282f380140a84770fd177aecf4493da1 — https://github.com/alibaba/open-code-review/blob/d4f568f71d3a9d5c5ec972791b1509e40cd31ad1/cmd/opencodereview/review_cmd.go
- garrytan/gstack, review/sections/adversarial.md, revision e6dd567349e85506127c2f4cf69a0392923c032c, blob 84cbdfc14063f2bf03096029b63e76227796ce11 — https://github.com/garrytan/gstack/blob/e6dd567349e85506127c2f4cf69a0392923c032c/review/sections/adversarial.md
- garrytan/gstack, review/SKILL.md, revision e6dd567349e85506127c2f4cf69a0392923c032c, blob b498887e7d91fe0d9cdc17039ef59be527f98b9b — https://github.com/garrytan/gstack/blob/e6dd567349e85506127c2f4cf69a0392923c032c/review/SKILL.md

AIB adds immutable Verify/Review range, profile/axis and claim receipts, native OCR manifest partition validation, and optional trusted CNB executor. Real OCR and CNB/host acceptance NOT_RUN; CNB CLI inspection/cancellation and actual deployment remain target environment verification. Upstream source registry is provenance, not proof of runtime success.
