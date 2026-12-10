# `dev-debug` source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This record documents the upstream material read while creating the native AIB
`dev-debug` skill. The native skill contains adapted method and evidence
contracts. It does not install an upstream runtime, copy an upstream route, or
create a second task or bug tracker. Retrieval and verification were performed
on 2026-11-21 UTC.
## AIB target contract

| Source and exact path | Pinned version and file blob | License | Read date | Material used |
| --- | --- | --- | --- | --- |
| Agent-OS ADR-0006, `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | `ripotala2024/lingmiao-marketplace` commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`; blob `10f90ff88cdf99cae777e3718319cdf60acb4c61` | Repository `LICENSE` was unavailable at this ref, so no license was inferred. Internal decision record, not redistributed source text. | 2026-11-21 | Native AIB route boundaries, evidence traceability, Bug Record handoff, and Plane / Agent-OS ownership of formal work state. |
| AIB contracts, `plugins/lingmiao-ai-bridge/config/aib-contracts.json` | Same implementation ref and commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Same unavailable repository license, not inferred. | 2026-11-21 | Required Bug Record fields, evidence fields, and status vocabulary `PASS`, `FAIL`, `SKIPPED`, `NOT_RUN`, `BLOCKED`. |
| AIB Bug Record schema, `plugins/lingmiao-ai-bridge/contracts/bug/bug-record.schema.json` | Same implementation ref and commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Same unavailable repository license, not inferred. | 2026-11-21 | Shape and required fields for `bugRef`, category, severity, symptom, environment, reproduction, hypotheses, probes, root cause, fix, regression evidence, and remaining risk. |
| AIB evidence schema, `plugins/lingmiao-ai-bridge/contracts/evidence/evidence.schema.json` | Same implementation ref and commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Same unavailable repository license, not inferred. | 2026-11-21 | Evidence item fields and allowed result statuses. |

## Superpowers

| Exact source | Commit, commit date, file blob | License | Read date | Extracted capability |
| --- | --- | --- | --- | --- |
| `obra/superpowers`, `skills/systematic-debugging/SKILL.md` | `22f0b463e7a5e579904dd6211a520321035526f7`; `2026-11-03T14:17:07-08:00`; blob `62fc752aaef59a8bbed5d305f4cadc60f8ae07ed` | MIT, root `LICENSE` blob `abf0390320aa14406af7a520b9b0739fdda9bf08` | 2026-11-21 | The no-fixes-before-root-cause law, four investigation phases, careful error reading, reproducibility, boundary instrumentation, data-flow tracing, working-example comparison, single-variable hypotheses, failing-test-first repair, one change at a time, and architecture review after three failed fixes. |

## Matt Pocock skills

| Exact source | Commit, commit date, file blob | License | Read date | Extracted capability |
| --- | --- | --- | --- | --- |
| `mattpocock/skills`, `skills/engineering/diagnosing-bugs/SKILL.md` | `abeeaf95660ba9e8b7c753eb38f441ca707a8823`; `2026-11-19T13:34:58Z`; blob `d039541ddd1c46e6ddbd662fe99d49b686fc5e12` | MIT, root `LICENSE` blob `f1dd2c09108dde1a5f56097cee8461b3ea834499` | 2026-11-21 | Tight red-capable feedback loops, the test/curl/CLI/browser/replay/harness/fuzz/bisect/differential ladder, reproduction-rate raising for flakes, minimization, ranked falsifiable hypotheses, tagged debug probes, measured performance branch, correct regression seams, and cleanup/post-mortem gates. |
| `mattpocock/skills`, `skills/engineering/tdd/SKILL.md` | Same commit and date; blob `01eadaa34e7c9a63a67d6dc3cce1cc81b0e49985` | MIT, same root license blob | 2026-11-21 | Public behavior seams, pre-agreed test boundaries, independent expected values, implementation-coupled and tautological test warnings, vertical red-green slices, and keeping refactoring outside the test loop. |

## gstack QA evidence

| Exact source | Commit, commit date, file blob | License | Read date | Extracted capability |
| --- | --- | --- | --- | --- |
| `garrytan/gstack`, `qa/SKILL.md` | `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8`; `2026-11-21T07:30:51Z`; blob `581adba24cd68f878bf10fe8fee5b9eac916054f` | MIT, root `LICENSE` blob `35029511144443297cad2d26e4bac17d0e352f93` | 2026-11-21 | Surface selection, caller-owned authority, explicit isolation, report preservation, browser/functional separation, replay after repairs, and fix/regression evidence handoff. |
| `garrytan/gstack`, `qa/sections/scope.md` | Same commit and date; blob `248ba4ab3a8e1e66335e0b1518d0c03898e1065f` | MIT, same root license blob | 2026-11-21 | Target and surface selection, owned fixtures, permission boundaries, announced scope, and safe artifact handling. |
| `garrytan/gstack`, `qa/sections/exploratory.md` | Same commit and date; blob `1364afdb9c5ffdf31be4f58cd09bcd754df63ddb` | MIT, same root license blob | 2026-11-21 | Per-probe charters and checkpoints, exact command/output/state capture, replay from the same initial state, superseded evidence, explicit limits, and no unsupported pass claims. |
| `garrytan/gstack`, `qa/sections/system-functional.md` | Same commit and date; blob `50b281ad7b91c35eb53db648c31b41abb76087c8` | MIT, same root license blob | 2026-11-21 | Repository-native functional probes, contract maps for success, invalid input, authorization, state transitions, retry, idempotency, concurrency, timeout, and partial failure, with retained exit/status and durable state. |
| `garrytan/gstack`, `qa/sections/browser-verify.md` | Same commit and date; blob `b0be1de9275d3b818af71e1fc2c358aedf522c5f` | MIT, same root license blob | 2026-11-21 | Re-run of the original browser interaction plus an adjacent happy path with fresh screenshots, DOM/console/network/timing comparisons. |
| `garrytan/gstack`, `qa/templates/qa-report-template.md` | Same commit and date; blob `c3d88b74b494e532ace779d33b301305dc5f9762` | MIT, same root license blob | 2026-11-21 | Structured defect fields, severity/category, repro steps, before/after evidence, fix status, regression tests, deferred tests, and ship-readiness summary. |
| `garrytan/gstack`, `qa/templates/functional-report-template.md` | Same commit and date; blob `294e5cbc99f76e9f813202bcb4da584e55df5d95` | MIT, same root license blob | 2026-11-21 | Contract outcomes, exact probes, expected-versus-observed results, diagnosis without speculative fixes, checkpoints, native tests, coverage limits, and cleanup. |

## Capability disposition

### Absorbed

- Superpowers' root-cause-first investigation, four-phase ordering, data-flow
  tracing, pattern comparison, one-variable hypotheses, failing-test-first
  repair, single-change discipline, and architecture escalation.
- Matt Pocock's tight red-capable loop gate, minimization, falsifiable ranked
  hypotheses, tagged instrumentation, performance measurement and bisect,
  correct regression seams, and cleanup requirements.
- Matt Pocock's public-interface testing, independent expectations, vertical
  red-green slices, and warnings against implementation-coupled,
  tautological, and horizontal tests.
- gstack's surface selection, isolated fixtures, exact replayable evidence,
  checkpoint trail, separate browser and functional records, adjacent-path
  verification, explicit blocked or untested coverage, and before/after report
  structure.
- ADR-0006 and AIB contracts' local Bug Record and evidence outputs, stable
  status vocabulary, source traceability, and Plane / Agent-OS formal-state
  boundary.

### Adapted

- The upstream phases become one native `dev-debug/v1` route for confirmed
  defects, regressions, CI, browser, production, integration, and performance
  failures. AIB adds `bugRef`, `planeRef`/`agentOsRef`, source revision, and
  evidence status fields required by its contracts.
- The upstream test/curl/browser/replay ladder becomes a repository-native
  feedback-loop choice. Existing commands and test runners win, and the skill
  does not require an upstream harness or browser installation.
- gstack exploration checkpoints and report sections become
  `diagnosis-evidence.md` plus owned evidence artifacts. Browser, functional,
  CI, production, and performance evidence remain separated where their
  contracts differ.
- Matt's seam confirmation is recorded before a regression test. The native
  route asks one focused question only when the seam, authorization, safety, or
  scope cannot be resolved from sources.
- The performance branch uses the same Bug Record with baseline, workload,
  method, and threshold fields instead of a separate performance tracker.

### Retired

- Upstream command names, install instructions, telemetry, generated runtime
  scripts, and repository-specific browser or QA engines are not native AIB
  dependencies.
- gstack's whole-app health score, multi-fix QA loop, and broad audit mode are
  outside a single confirmed Bug Record. `dev-verify` owns broad verification.
- Superpowers' external sub-skill routing and fixed process assumptions are not
  prerequisites. AIB's `dev-build`, `dev-verify`, and `dev-ship` routes own
  implementation, verification, and release transitions.
- Matt Pocock's direct repository or tracker mutations are not performed by
  default. Formal bug and task state remains in Plane / Agent-OS.
- No source's claim of success, hidden status, or unredacted secret-bearing
  output is retained as evidence.

## Verification performed

- Cloned `obra/superpowers` and detached at
  `22f0b463e7a5e579904dd6211a520321035526f7`. Read the complete
  `skills/systematic-debugging/SKILL.md`; confirmed commit date, file blob, and
  MIT root license with `git show -s` and `git rev-parse HEAD:<path>`.
- Cloned `mattpocock/skills` and detached at
  `abeeaf95660ba9e8b7c753eb38f441ca707a8823`. Read the complete
  `skills/engineering/diagnosing-bugs/SKILL.md` and
  `skills/engineering/tdd/SKILL.md`; confirmed commit dates, file blobs, and
  MIT root license with Git commands.
- Cloned `garrytan/gstack` and detached at
  `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8`. Read `qa/SKILL.md`, the scope,
  exploratory, functional, and browser verification sections, and both report
  templates. Confirmed commit date, file blobs, and MIT root license.
- Cross-checked the native required Bug Record and evidence fields against
  `staging/core/config/aib-contracts.json`,
  `staging/core/contracts/bug/bug-record.schema.json`, and
  `staging/core/contracts/evidence/evidence.schema.json`.
- Verified that the new implementation is limited to
  `staging/skills/dev-debug/SKILL.md` and this `source-record.md`. No registry,
  route table, hook, manifest, project file, or Plane / Agent-OS state was
  edited.

Live invocation against an adopted project was not available in this staging
workspace. A later integration pass should run the native skill lint, generate
one Bug Record with a real failing command, validate its evidence items against
the AIB schemas, and verify that formal tracker status remains in Plane /
Agent-OS.

## 2026-11-22 implementation audit

Audit baseline: AIB main `2afa5f9e6297dbbc09801ffec79922bd731889ee`. The following files were fetched at their fixed commits and their Git blob hashes were recomputed locally; source verification does not count as live host validation.

| Repository | Commit | Implementation path | Verified blob |
| --- | --- | --- | --- |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/systematic-debugging/SKILL.md` | `62fc752aaef59a8bbed5d305f4cadc60f8ae07ed` |
| `mattpocock/skills` | `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `skills/engineering/diagnosing-bugs/SKILL.md` | `d039541ddd1c46e6ddbd662fe99d49b686fc5e12` |
| `mattpocock/skills` | `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `skills/engineering/tdd/SKILL.md` | `01eadaa34e7c9a63a67d6dc3cce1cc81b0e49985` |
| `garrytan/gstack` | `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `qa/SKILL.md` | `581adba24cd68f878bf10fe8fee5b9eac916054f` |
| `garrytan/gstack` | `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `qa/sections/scope.md` | `248ba4ab3a8e1e66335e0b1518d0c03898e1065f` |
| `garrytan/gstack` | `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `qa/sections/exploratory.md` | `1364afdb9c5ffdf31be4f58cd09bcd754df63ddb` |
| `garrytan/gstack` | `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `qa/sections/system-functional.md` | `50b281ad7b91c35eb53db648c31b41abb76087c8` |
| `garrytan/gstack` | `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `qa/sections/browser-verify.md` | `b0be1de9275d3b818af71e1fc2c358aedf522c5f` |
| `garrytan/gstack` | `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `qa/templates/qa-report-template.md` | `c3d88b74b494e532ace779d33b301305dc5f9762` |
| `garrytan/gstack` | `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `qa/templates/functional-report-template.md` | `294e5cbc99f76e9f813202bcb4da584e55df5d95` |

Added `contracts/bug/validate-bug-record.mjs` and strengthened the native Bug schema. One bounded JSON projection lives inside the same bug-record.md. The validator reuses `validate-evidence.mjs`, binds reproduction and regression evidence to their respective source/fix revisions, rejects guessed or evidence-free PASS, duplicate projections/IDs and obvious credential-bearing fields, and never echoes malformed JSON contents. Diagnosis-only and repair-evidence completeness are separate; a non-PASS Bug snapshot cannot become a completed repair merely because its current regression entries pass, and machine-contract PASS never means a live test was rerun. Positive/negative CLI/API fixtures are in `tests/aib-core/bug-record-contract.test.mjs`. The handoff includes dev-verify → dev-review → dev-ship; the Bug Record cannot bypass the Review gate.

**Host boundary:** Claude Code, Codex and Cursor live workflow execution is `NOT_RUN`; deterministic Node contract tests do not prove host invocation, tracker writes, subagent isolation, visual/browser interaction, or production delivery.

The final contract audit also rejects duplicate JSON keys (including escaped aliases), excessive nesting and oversized inputs through the shared bounded parser, retaining the fixed `BUG_RECORD_JSON_INVALID` diagnostic. A reproduction labelled FAIL must retain artifacts and an observed execution result or interaction observation through the shared Evidence validator; a placeholder FAIL cannot establish a root cause or complete a repair.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["root-cause-and-minimal-repro","public-seam-regression","bug-machine-contract","redaction-and-malformed-input","surface-specific-replay","review-and-ship-boundary","whole-app-qa-and-native-trackers","bounded-repair-and-ci-origin","project-scoped-retrospective"] -->
<!-- aib-source-ids: ["src-33d25d0581ebca3f","src-e1cb4320c3259980","src-7c2f5d16696100bb","src-e64ec8f9d27f20d2","src-8983e21d6991f98b","src-8537249ebc46b558","src-725c778f37de73da","src-51b5b2d42199c13c","src-da9f46a5c3d7864a","src-38056309f54c2247","src-c5bce43b7d5449c2","src-8bb11425a728f911","src-640fe9142e05a71d"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `root-cause-and-minimal-repro` | adapted | agent-workflow | NOT_RUN |
| `public-seam-regression` | adapted | agent-workflow | NOT_RUN |
| `bug-machine-contract` | adapted | runtime | NOT_RUN |
| `redaction-and-malformed-input` | adapted | runtime | NOT_RUN |
| `surface-specific-replay` | adapted | agent-workflow | NOT_RUN |
| `review-and-ship-boundary` | replaced | agent-workflow | NOT_RUN |
| `whole-app-qa-and-native-trackers` | retired | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [obra/superpowers / skills/systematic-debugging/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/systematic-debugging/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `62fc752aaef59a8bbed5d305f4cadc60f8ae07ed` |
| [mattpocock/skills / skills/engineering/diagnosing-bugs/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/diagnosing-bugs/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `d039541ddd1c46e6ddbd662fe99d49b686fc5e12` |
| [mattpocock/skills / skills/engineering/tdd/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/tdd/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `01eadaa34e7c9a63a67d6dc3cce1cc81b0e49985` |
| [garrytan/gstack / qa/sections/browser-verify.md](https://github.com/garrytan/gstack/blob/ffdd5354b89ce42e1688c78fedfaa366f4e46fe8/qa/sections/browser-verify.md) @ `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `b0be1de9275d3b818af71e1fc2c358aedf522c5f` |
| [garrytan/gstack / qa/templates/qa-report-template.md](https://github.com/garrytan/gstack/blob/ffdd5354b89ce42e1688c78fedfaa366f4e46fe8/qa/templates/qa-report-template.md) @ `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `c3d88b74b494e532ace779d33b301305dc5f9762` |
| [garrytan/gstack / qa/templates/functional-report-template.md](https://github.com/garrytan/gstack/blob/ffdd5354b89ce42e1688c78fedfaa366f4e46fe8/qa/templates/functional-report-template.md) @ `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `294e5cbc99f76e9f813202bcb4da584e55df5d95` |
| [garrytan/gstack / qa/sections/exploratory.md](https://github.com/garrytan/gstack/blob/ffdd5354b89ce42e1688c78fedfaa366f4e46fe8/qa/sections/exploratory.md) @ `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `1364afdb9c5ffdf31be4f58cd09bcd754df63ddb` |
| [garrytan/gstack / qa/sections/scope.md](https://github.com/garrytan/gstack/blob/ffdd5354b89ce42e1688c78fedfaa366f4e46fe8/qa/sections/scope.md) @ `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `248ba4ab3a8e1e66335e0b1518d0c03898e1065f` |
| [garrytan/gstack / qa/sections/system-functional.md](https://github.com/garrytan/gstack/blob/ffdd5354b89ce42e1688c78fedfaa366f4e46fe8/qa/sections/system-functional.md) @ `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `50b281ad7b91c35eb53db648c31b41abb76087c8` |
| [garrytan/gstack / qa/SKILL.md](https://github.com/garrytan/gstack/blob/ffdd5354b89ce42e1688c78fedfaa366f4e46fe8/qa/SKILL.md) @ `ffdd5354b89ce42e1688c78fedfaa366f4e46fe8` | `581adba24cd68f878bf10fe8fee5b9eac916054f` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->

## 2026-11-26 ADR-0015 专项复核

AIB 审查基线 9fad7a901bfa5adbc8ef61b391a61d73825421b7；保留历史审计基线和来源。重新读取 systematic-debugging、diagnosing-bugs、QA sections 以及以下固定源（gstack 两个文件在审查 pin ffdd5354b89ce42e1688c78fedfaa366f4e46fe8 与已登记 pin 的 blob 一致）：

- garrytan/gstack retro/SKILL.md @ e096fa850c028c2b7d637bf843b67a7df5ebe210, blob 89a355e5ec30717780fbdbdbc4e4606a5990c1c1; https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/retro/SKILL.md
- garrytan/gstack ship/sections/tests.md @ e096fa850c028c2b7d637bf843b67a7df5ebe210, blob 990c35c9f72e5e45f6d0c5a22227bce2809be483; https://github.com/garrytan/gstack/blob/e096fa850c028c2b7d637bf843b67a7df5ebe210/ship/sections/tests.md
- obra/superpowers skills/verification-before-completion/SKILL.md @ 22f0b463e7a5e579904dd6211a520321035526f7, blob 7d45333cc4a49c57a80df6c1fe2fa777a207afbc; https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/verification-before-completion/SKILL.md

吸收 fresh verification、同一场景 red-green、失败归属、独立复审、经验回顾；适配 source/fix/candidate、现有 Verify CI Handoff、Git 祖先校验、原生 checkpoint 和 Octop Memory。Retire /investigate、gstack telemetry、独立状态库与自动执行器。行为测试见 debug-v2-contract.test.mjs，真实宿主及 Provider NOT_RUN。
