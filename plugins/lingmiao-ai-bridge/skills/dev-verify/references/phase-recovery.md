# phase recovery

**Load trigger:** Read for unusual checks, interrupted runs or delivery/CI handoff.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

## Upstream capability closure

The verification run follows a bounded phase contract adapted from Superpowers
verification and gstack QA. The phase is part of the evidence record and does
not create task state.

| Phase | Required result | Resume rule |
|---|---|---|
| `preflight` | source revision, scope, contract, environment, and selected surfaces are recorded | missing contract or target is `BLOCKED` and routes to the owning Skill |
| `setup` | repository-native commands, fixtures, browser target, and credentials boundary are confirmed | missing dependency is `NOT_RUN` or `BLOCKED` with an exact setup command |
| `static` | formatter, lint, type, schema, route, and configuration checks that apply are executed | failed check routes to `dev-build` |
| `functional` | success, invalid, denied, retry, duplicate, timeout, recovery, and durable-state probes that apply are observed | unreproduced or root-cause-unclear failure routes to `dev-debug` |
| `browser` | the original flow and an adjacent happy path are replayed against an isolated target with fresh screenshots and console evidence | sign-in, browser, or target failure stays `BLOCKED` or `NOT_RUN` |
| `integration` | external boundaries, health, storage, authentication, and API contracts that apply are checked | unavailable service records the exact endpoint and owner |
| `ci` | the workflow run is bound to the candidate SHA and its final conclusion is captured | pending checks use bounded polling; unavailable access is never treated as PASS |
| `report` | every acceptance and docsImpact item maps to evidence IDs, including skipped and blocked items | incomplete mapping prevents a PASS result |
| `handoff` | the same candidate SHA and evidence index are passed to `dev-review` | changed candidate returns to `dev-build` or starts an incremental verification run |

For CI waiting, record the provider, workflow or check name, run identifier,
candidate SHA, first observed status, poll count, last observation, and the
bounded stop condition. A pending run may be reported as `BLOCKED` with a
resume command or `NOT_RUN` when the provider is unavailable. Never infer
success from a created workflow, a green historical run, or a partial job list.

For browser verification, keep setup, target, account or fixture scope, flow
steps, expected result, observed result, screenshot or trace path, console
result, and cleanup in the same evidence record. Use the project Playwright
provider and Doctor-managed installation state. A missing CLI or browser
remains `BLOCKED`; the Skill must not silently install or download it.

The report keeps gstack's exploratory checkpoints and complete coverage ledger
in AIB form. Each check has an attempt number, phase, status, acceptance IDs,
command or URL, source revision, artifact paths, and next owner. A later
verification run references the prior run only for an explicit regression
comparison and records what changed.

---

## 2026-11-26 Verify implementation contract

This contract consumes the approved Feature Spec, Bug Record, MVP contract, Task
DAG, and UI fidelity contract. It derives a temporary verification matrix for
the current run; it never writes a second Spec, DAG, task ledger, or completion
state.

### Derived Verification Matrix

Before the first probe, derive an in-memory matrix from the canonical contracts,
changed paths, candidate revision, and selected profile. Each row names the
acceptance, regression or MVP reference; candidate SHA; Feature Spec and Task
Plan digests; surface and profile; exact probe; expected result and durable state;
owner; evidence ID and artifact path; attempt number; next route; and any omitted
surface with its reason. Keep the matrix in the report and evidence index only
when the project convention requires durable retention. A matrix row is complete
only after its observation is bound to the same candidate and the expected
durable state is checked. It is a derived view, never a new authority or schema.

### Baseline, candidate, and scope freeze

Freeze and record this tuple before setup:

- base and candidate commit SHA, including the changed-since range
- Feature Spec digest, Task Plan digest, Bug/MVP contract digest, and UI fidelity
  baseline digest when applicable
- selected verification profile, target surfaces, command policy, environment
  and provider versions, fixture or account scope, and prior-evidence comparison
  pointer. Bind the command-policy hash to the candidate worktree: a registered
  worktree may share the repository command policy, while an unregistered
  directory may not inherit trust.

Re-read the tuple immediately before the first check and before handoff. A
candidate, base, contract, target, or policy drift invalidates the affected
evidence and starts an incremental run from the changed frontier; it never
relabels old evidence. Keep the original tuple in the report so a resumed Agent
can determine whether an observation is reusable.

### Adaptive verification profiles

First use diff-aware scope selection to identify changed and adjacent behavior; it is not a second verification pass. Then choose the smallest profile that covers the contract and changed boundary, and record the choice and omitted surfaces in the matrix. Profiles are guidance for
the Agent, not a second policy source:

| Profile | Use when | Minimum coverage |
|---|---|---|
| `quick` | documentation/config-only or a tiny isolated change with no runtime path | static/schema/route checks and the directly affected contract |
| `targeted` | a bounded implementation change with known seams | targeted static plus unit/functional probes, affected integration boundary, and required acceptance rows |
| `full` | cross-layer, auth, persistence, UI, migration, or high-risk change | all applicable static, unit, functional, build, integration, browser/visual and CI surfaces |
| `regression` | a repaired defect or explicit comparison with prior evidence | original failing probe, repaired result, adjacent happy path, and changed-boundary regression; same-surface prior baseline is required |

Escalate when a lower profile cannot cover an acceptance, risk boundary, or
negative path. Do not run the full repository suite merely because a task is
large; select impacted suites and run full coverage only when the contract or
risk requires it. A profile may omit a surface only with a concrete reason such
as “no changed runtime path”, “target unavailable”, or “policy does not require
CI”; `BLOCKED` or `NOT_RUN` remains visible when the surface is applicable.

### CI observation protocol without a watcher

The host Agent performs a bounded, read-only observation protocol; AIB does not
install a watcher, scheduler, telemetry collector, or status ledger. At each
observation, re-read the repository head, base, required-check policy, and
candidate SHA, then inspect the complete check inventory for that exact head.
Classify the observation as `PASS`, `PENDING`, `FAIL`, `NO_CHECKS`, or
`ERROR` before mapping it to the AIB evidence status.

- `PASS` requires a completed successful run for the current head, every
  required check, and a complete inventory; a changing provider inventory
  requires two identical completed successful observations.
- `PENDING` records run ID, first and last observation, poll count, interval,
  and bounded stop condition. It remains `BLOCKED` or `NOT_RUN` with a
  concrete resume command.
- `FAIL` preserves failed check names, logs, and routes to the owning repair or
  debug path; it never hides a previous failed attempt. If a cancelled attempt
  with the same check name is demonstrably superseded by a newer attempt for
  the same head and provider, retain both run IDs but do not count the replaced
  cancellation as the current failure; uncertainty stays `BLOCKED`/`ERROR`.
- `NO_CHECKS` and `ERROR` are `BLOCKED`/ `NOT_RUN` with provider and
  access details, never an inferred PASS.
- Bind the observation to the expected base branch/ref as well as the head;
  a base/ref mismatch is `BLOCKED` until the owning delivery policy is resolved.
- If the head or base changes, discard the snapshot and restart for the new
  tuple. A resume pointer may continue an observation only when the immutable
  tuple is unchanged.

### Browser, host, and retry lifecycle

Write the report and matrix before browser or host setup. Select only the
surfaces required by the matrix, use an isolated fixture or account, and keep
setup, cleanup, URL, console, network, viewport, and artifact paths in the same
evidence record. Do not silently install tools, sign in, or broaden scope.
For a reproduced browser defect, retain the original failing attempt, the
repaired replay, and one adjacent happy path with fresh screenshots or traces
and console/network evidence.

Every retry is a numbered attempt with a reason. Classify the outcome as a
stable product defect, stable environment/setup defect, transient provider
failure, or incomplete observation. A retry can clarify a transient or
incomplete observation; it cannot erase the first failure or turn missing
evidence into PASS.

### Resume and handoff integrity

On interruption, context compaction, cross-device handoff, or a new Agent turn,
load the run pointer, immutable tuple, derived matrix, prior evidence index,
artifact locations, and last completed row before doing work. Reuse a PASS only
when candidate, base, Spec/DAG/contract digests, profile, surface, environment,
fixture, and policy all match; otherwise mark it stale and rerun the affected
frontier. The handoff to `dev-review` includes the same candidate SHA, report
and evidence index, acceptance/profile coverage, blocked and omitted surfaces,
docsImpact result, retry history, and the next route. Do not mutate formal Task,
Bug, Spec, or review state during Verify.

### Failure and return matrix

| Observation | Return or owner |
|---|---|
| reproducible implementation or test defect | `dev-build` with failing evidence and affected task/paths |
| unknown, intermittent, or unreproduced defect | `dev-debug` with attempts, hypotheses, and resume pointer |
| contract, profile, permission, architecture, or Task changed | return to the owning Spec/Task/Build stage; invalidate affected evidence |
| missing browser, host, service, credential, or CI access | `BLOCKED`/`NOT_RUN`, record the exact prerequisite and owner |
| docsImpact change requiring edits | `dev-doc` with affected paths and evidence |
| complete unchanged candidate with adequate coverage | `dev-review` using the same candidate and evidence index |
