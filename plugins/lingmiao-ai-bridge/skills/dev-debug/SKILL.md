---
name: dev-debug
description: 诊断已确认的缺陷、回归、CI 失败、浏览器故障、生产事故或性能回归，生成可追溯的 Bug Record、诊断证据，并在获得授权时实施最小根因修复。
license: MIT
metadata:
  stage: diagnosis-and-repair
  contract: dev-debug/v2
  outputs: bug-record, diagnosis-evidence, fix-commit
---

# Dev Debug

`dev-debug` is the native diagnosis gate for a confirmed technical failure.

```text
dev-verify / incident report / CI failure → dev-debug → dev-build → dev-verify → dev-review → dev-ship
```

It builds a red-capable feedback loop, reproduces and minimizes the reported
symptom, tests ranked hypotheses, identifies the root cause, and records the
result in one Bug Record with replayable evidence. It covers application bugs,
regressions, CI and build failures, browser behavior, production incidents,
integration failures, and performance regressions.

For a CloudCLI ZenTao dispatch, first load [ZenTao work items](references/zentao.md).
That specific binding selects ZenTao as the sole tracker for this Bug. All tracker
references and authority defaults below apply to unbound work. Keep the full
v2 evidence and review gates for both paths.

Formal bug identity, assignment, workflow state, comments, and history remain in
Plane / Agent-OS. This skill writes local records and evidence pointers. It
never creates a second tracker or silently changes formal tracker state.

## Interaction and reference loading

Follow [requirement-clarification.md](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Use natural conversation for open questions; for a real decision, mandatory input or approval, ask one question at a time via the actual host AskUserQuestion or verified equivalent (2–4 meaningful options, recommendation/reason, Other); disclose missing host capability. Routine authorized work needs no repeated approval. Never fake approval or reopen settled decisions without new evidence. Visual Companion is optional when visual explanation improves a decision, with separate consent before launch; it is neither execution evidence nor approval. Retain decision pointers in the existing checkpoint/handoff or canonical artifact, not another ledger.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, the current authoritative contracts, approval or evidence.

## Contract and authority

New records use `dev-debug/v2` (ADR-0015); historical `dev-debug/v1` stays readable. The original native fields remain:

Canonical fields: bugRef, category, severity, symptom, environment, reproductionEvidence, minimalRepro, hypotheses, probes, rootCause, fixCommit, regressionEvidence, remainingRisk. Read [record examples](references/record-examples.md) when constructing or troubleshooting record/evidence format.
Keep one JSON projection of this contract inside `bug-record.md`, between
`<!-- AIB_BUG_RECORD_START -->` and `<!-- AIB_BUG_RECORD_END -->` in a `json`
fence. Include `contractVersion`, `statusAuthority`, `sourceCommit`, `createdAt`
and `status` from the record metadata. This is the same Bug Record, not a second
state file. Run `node "<plugin-root>/contracts/bug/validate-bug-record.mjs" --file "<bug-record.md>"`
before handoff. It reuses `validate-evidence.mjs`, binding reproduction to `sourceCommit` and
regression to `fixCommit`, and rejects duplicate
projections and credential-bearing fields, and distinguishes diagnosis-only
from repair evidence. Its `validationScope: machine-contract` does not rerun
the cited tests; `liveVerificationStatus` remains `NOT_RUN`.

`rootCause` and `fixCommit` remain `null` when diagnosis or repair is not yet
complete. Do not fill them with a guess. Every evidence item follows the native
schema:

Evidence includes evidenceId, kind, exact commandOrUrl, status, observedAt, full sourceRevision, observed exitCode for PASS command, reason for non-PASS and safe artifact paths.
The local record must include `statusAuthority: Plane / Agent-OS`, the existing
`planeRef` or Agent-OS reference when one exists, the source revision inspected,
and a local evidence status snapshot. `PASS` means the cited evidence was
actually observed. `FAIL`, `SKIPPED`, `NOT_RUN`, and `BLOCKED` preserve the
reason and do not count as a passing gate.

When no project convention exists, use:

```text
docs/bugs/<bug-slug>/
  bug-record.md
  diagnosis-evidence.md
.aib-runtime/evidence/debug-<run-id>/
  artifacts/
```

Keep the Bug Record and compact diagnosis index under version control. Resolve
the current worktree root using `../../scripts/lib/project-storage.mjs` and keep
raw captures, screenshots, traces, profiles, and command output in the ignored
`.aib-runtime/evidence/debug-<run-id>/artifacts/` directory. Before a team handoff,
publish any essential evidence to the project's durable artifact location and
update the index; a local-only path is not a delivered attachment. Follow
`../../protocols/runtime-storage.md`. Redact credentials, tokens, cookies, personal data,
private payloads, and secret-bearing environment values before saving or
quoting them. Name environment variables without printing their values.

## Activation and inputs

Use this skill only when the defect is confirmed by a supplied observation,
existing test or CI result, browser reproduction, incident signal, or a command
that has already failed. A raw unconfirmed report first needs a safe reproduction
attempt. If the user asks for a broad quality audit, route to `dev-verify` or a
QA workflow. If the request is a planned behavior change, route to `dev-spec`.

Read the complete bug report, linked evidence, Feature Spec or acceptance
references, project context, glossary, relevant ADRs, current code and tests,
workflow or deployment configuration, and the source revision being diagnosed.
For a brownfield project, record the commit and runtime matrix used. Preserve
uncommitted user changes and do not reset, stash, overwrite, or clean them
without an explicit decision.

Minimum input is a symptom plus one of:

- a `bugRef` from Plane / Agent-OS
- a failing test, command, CI job, browser replay, log, trace, or profile
- a known-good comparison revision or performance baseline

If a missing decision changes the test seam, environment, permission, data
safety, or scope, ask one focused question. Otherwise record the missing source
as `BLOCKED` and continue with independent evidence gathering.

## The diagnosis law

**Do not propose or apply a fix before root-cause investigation.** A guard,
retry, timeout, snapshot update, or test deletion that only hides the symptom is
not a diagnosis. The first repair is evidence-backed and addresses the source
of the bad behavior.

A valid run moves through these gates in order:

1. a named command or interaction has gone red on the reported symptom
2. the repro is confirmed and minimized
3. risk-appropriate ranked, falsifiable hypotheses are recorded (quick may use one)
4. each probe tests one prediction and preserves its output
5. a correct public seam is identified for the regression test
6. the root-cause fix is applied one change at a time
7. the original repro, regression test, adjacent behavior, and cleanup pass

Do not skip a gate silently. If a gate cannot be met, record why and keep the
Bug Record `BLOCKED`, `NOT_RUN`, or `FAIL` as appropriate.

## Workflow

### 1. Establish authority and baseline

Record the `bugRef`, Plane / Agent-OS reference, formal status as observed,
category, severity, caller, source revision, branch, runtime, and permitted
writes. Read the repository's domain terms and decisions before naming a cause.
Create the output directory and an evidence index without overwriting a prior
run. Keep browser evidence separate from functional or production evidence in
mixed runs.

Capture the original report and the exact command, request, URL, job, or
interaction that produced the signal. Redact the capture before publication.
Record status using only `PASS`, `FAIL`, `SKIPPED`, `NOT_RUN`, or `BLOCKED`.

### 2. Build a tight feedback loop

Prefer the smallest deterministic real public seam, isolated HTTP/CLI or browser replay; use trace/harness, fuzz, bisect, differential comparison or structured human replay as needed. Run once red on the exact symptom before theorizing. Record invocation, output/status, initial/final state and artifact. For flaky failures increase controlled reproduction. No red-capable loop → stop hypothesizing, report attempts and missing prerequisite. Read [diagnostic probes](references/diagnostic-probes.md) before nontrivial reproduction/hypothesis work.
### 3. Reproduce and minimize

Confirm that the loop fails for the symptom the user reported. Replay the exact
original command or interaction from the same initial fixture state before
changing source, fixtures, or configuration. Capture the error text, wrong
output, browser state, CI step, production signal, or measured timing.

Minimize one input, caller, configuration value, dependency, dataset, or step at
a time. Re-run the same loop after each cut. Keep only load-bearing elements.
The phase is complete when removing any remaining element makes the loop pass,
or when a documented external condition prevents further minimization.

Write `minimalRepro` as an exact setup, command or interaction, expected result,
observed result, and reset procedure. Do not call a nearby failure the reported
bug.

### 4. Form and rank hypotheses

Standard/strict record 3–5 initial ranked falsifiable hypotheses before probes; quick may use one evidenced hypothesis. Each names a prediction; consult user if domain knowledge changes ranking.

### 5. Probe one variable at a time

Record hypothesis, variable, prediction, exact probe, observed output/status and conclusion. Trace boundaries/call stack back to first bad state, compare known-good and failing inputs. Prefer debugger/REPL then targeted tagged [DEBUG-...] logs, no secrets; remove instrumentation. For performance freeze workload/baseline before changes. Logs alone are not causal proof.
### 6. Write the regression test at a real seam

Name the public boundary before writing the test and record what it catches and
what it cannot catch. Use the smallest native unit or integration seam that
exercises the real bug pattern. Use an end-to-end or browser test only when a
smaller seam misses the journey. Mock only unrelated external services.

Write one failing regression test before the fix and watch it fail for the right
reason. Expected values must come from an independent source such as a known-good
literal, a worked example, the Feature Spec, or the documented contract. Do not
mock internal modules, assert private calls, query a database as a side channel,
or derive the expectation using the implementation under test.

If no correct seam exists, record that as a finding with the missing boundary,
false-confidence risk, and a `dev-doc` or architecture handoff. Do not write a
shallow test just to fill `regressionEvidence`.

### 7. Apply one root-cause fix

Only after a hypothesis is confirmed and the failing regression test is captured,
apply the smallest single change that addresses the root cause. Do not bundle
refactoring, unrelated cleanup, dependency upgrades, snapshot refreshes, or
multiple hypotheses. Preserve the red test until the repair makes it green.

If the first repair fails, return to root-cause investigation with the new
observation. After three failed repair attempts, stop and question the
architecture, shared state, coupling, or boundary instead of attempting a
fourth. Record the failed attempts and ask for an architecture decision when the
next action is hard to reverse or changes scope.

A fix commit is optional when the user requested diagnosis only or when the run
is blocked. When a commit exists, `fixCommit` names its exact SHA and the commit
or handoff states which hypothesis was confirmed.

### 8. Verify, clean up, and close the record

Re-run the original, unminimized feedback loop. Run the regression test, focused
suite, full repository checks, and the adjacent happy path or boundary that
could regress. For browser defects, replay the original interaction and an
adjacent happy path while retaining fresh screenshots, DOM or console output,
network evidence, and timing. For CI, rerun the same job or the nearest local
command and compare each affected boundary. For production, use a safe replay,
read-only observation, or a canary/staging check unless an explicitly authorized
change permits more.

For performance, repeat the fixed workload and compare against the baseline with
the same warmup, sample count, environment, and measurement method. Record
outliers and explain unrun production load tests.

Remove all `[DEBUG-...]` instrumentation and delete or quarantine throwaway
harnesses. Grep for the tag and record the cleanup status. Preserve evidence
before cleaning only-owned processes or fixtures. Do not overwrite prior reports.

Complete `bug-record.md` and `diagnosis-evidence.md` only from observed results.
List unresolved risk, blocked checks, unavailable seams, redaction limits,
leftover owned processes or state, and any evidence invalidated by later
changes. Formal status remains in Plane / Agent-OS. The local record points to
the formal reference and reports only its evidence snapshot.

## Specialized evidence branches

Read [specialized observations](references/specialized-observations.md) before CI/build/signing/integration, browser, production, performance, intermittent, migration, concurrency, timeout or partial-failure work. CI pins job/step/runner/last green; browser records exact interaction, fixture, viewport/DOM/console/network/timing; production starts read-only with safe isolated/staging replay, no mutation or private payload replay without explicit scoped authorization; performance compares same workload/baseline/conditions and repeated samples. Keep surfaces separate. Missing comparable evidence → BLOCKED, not a repair claim.
## Output contract

`bug-record.md` starts with frontmatter containing `bugRef`, `contractVersion`,
`statusAuthority`, `planeRef` or `agentOsRef` when available, `category`,
`severity`, `sourceCommit`, `createdAt`, and `status`. Its body contains the
native required fields in this order:

1. Symptom and environment
2. Reproduction evidence
3. Minimal reproduction
4. Ranked hypotheses and predictions
5. Probes and observations
6. Root cause
7. Fix commit or diagnosis-only disposition
8. Regression and adjacent evidence
9. Remaining risk and next route

`diagnosis-evidence.md` is an index, not a claim of success. For each evidence
item include:

For the diagnosis index use the example in [record examples](references/record-examples.md); include expected vs observed, reproduction/reset, revision/runtime and redaction/coverage limits.
Use local relative links for artifacts. A status of `PASS` needs the observed
artifact and command. A status of `NOT_RUN`, `SKIPPED`, or `BLOCKED` needs a
reason and does not satisfy a gate. Keep current evidence separate from
superseded captures and link each probe to the hypothesis it tested.

## Handoff and routing

Return the Bug Record path, evidence index, `bugRef`, Plane / Agent-OS reference,
source revision, formal status observed, root-cause conclusion, fix SHA if any,
verification statuses, and remaining risks.

- `dev-build` when a code or configuration repair is authorized and not yet
  implemented.
- `dev-verify` when the repair exists and needs broader or release verification.
- `dev-review` after broader verification has produced current candidate-bound
  evidence. A low-risk skip still needs an explicit valid `WAIVED` record.
- `dev-ship` only after `dev-verify` and a valid candidate-bound `PASS` or `WAIVED`
  Review Record, with release work authorized. A Bug Record cannot waive Review.
- `dev-doc` when the root cause exposes a glossary, ADR, architecture, or
  runbook gap that needs a project-owned documentation change.

Do not mark a Plane / Agent-OS bug closed from the local report. If an authorized
tracker integration is available, update the formal record through its normal
workflow and preserve its ID and history. Otherwise leave a precise handoff.

## Review gates

Before handoff, check:

- `bugRef`, category, severity, symptom, environment, and source revision are
  recorded
- the exact original repro went red, or the blocker is explicit
- the repro is minimized and resettable, or the reason is documented
- risk-appropriate falsifiable hypotheses and one-variable probes are recorded
- root cause is evidence-backed, or remains `null`
- a valid public seam and failing regression test are recorded, or seam absence
  is explicit
- only one root-cause fix was applied per attempt and failed attempts are listed
- original repro, regression, focused/full checks, and adjacent behavior have
  fresh statuses
- temporary debug tags and throwaway artifacts are removed or accounted for
- browser, functional, CI, production, and performance evidence is separated
  where relevant
- every evidence status uses `PASS`, `FAIL`, `SKIPPED`, `NOT_RUN`, or `BLOCKED`
- Plane / Agent-OS remains the formal bug and task authority
- no secret, private payload, or unsupported pass claim is present
- no registry, route table, hook, or second tracker state was created

## Adaptive diagnosis and immutable v2 receipts (ADR-0015)

These rules refine the earlier gates, not a separate workflow. Choose and record
diagnosisProfile and profileReason before edits: quick for obvious compile or
assertion errors; standard for ordinary bugs; strict for high/critical,
production, security/data, performance, migration, concurrency, timeout,
intermittent and partial failure. Upgrade when facts increase risk; do not
downgrade to bypass a gate. Quick can combine original/minimal/red/probe into
one observed failure and one confirmed hypothesis. Standard/strict require
three to five initial falsifiable hypotheses, minimize the real failing
scenario and use independent review where risk warrants. No red signal or
credible root-cause probe means incomplete diagnosis; never fill a placeholder
PASS. A safe mitigation is separate from root repair, needs appropriate
authorization and retains original failure.

### One record, explicit identities

Read [immutable v2 receipts](references/immutable-v2-receipts.md) before constructing/reconciling a v2 Bug Record, regression receipt, repair history or candidate handoff. Keep one JSON projection, repositoryId/formalRef and actual failureOwnership; deduplicate against existing tracker/record, not fingerprint alone.

- sourceCommit (immutable failing SHA), fixCommit (actual root-cause fix SHA or null) and candidateSha (frozen final SHA or null) are distinct; verify source → fix → candidate ancestry. Never restamp old proof or make an evidence-only commit the candidate. Rewritten history requires explicit verified chain.
- originObservationRef binds the original direct failure or retained verify-ci receipt including indexRef, handoffDigest, repo/provider/base/candidate/run/time/snapshot/check; preserve actual original FAIL, not retry outcome.
- hypotheses/probes link confirmedHypothesisId to observed single-variable causal proof; unknown stays null. regressionPairs bind test/replay definition digest (test/fixture/expectation/reset), red/green IDs and actual observed failureFingerprint or failureEquivalence; same scenario/command/kind definition. Replay alternative requires reason/limits, not blanket waiver. Preserve red even when green missing. debug.roles retain original/minimal/red/probe/green/replay/adjacent/cleanup/attempt. Reproduction binds source, regression binds fix, attemptEvidence retains actual revision. Required regression and original replay/cleanup; standard/strict adjacent proof. Optional inapplicability explicit.
- Append repairAttempts with actor/revision/hypothesis/time/outcome/evidence; never fabricate SHA, renumber or drop history. After three consecutive failed repairs stop with architecture-review resumeAction; require independent dev-review/dev-doc report bytes/digest and scoped approved replan in architectureReviews before further repair. Provider/probe retries are not repairs.
- candidateEvidenceRefs point to the single existing Verify index; replay every required scenario with matching definition on actual candidate, fresh IDs on changed SHA; exact fix-SHA proof only reused when still current. No stale rebinding. Preserve resumeAction.

Run validate-bug-record.mjs --file plus --origin-index for Verify CI origin; machine-contract PASS is not live execution. Final candidate uses dev-verify regression, validate-evidence.mjs --file <index> --candidate <SHA> --bug-record <bug-record.md> [--origin-index <original-index>]; single Verify handoff binds bugDigest and current evidence, Review/Ship same tuple. New dev-ship/v2 Bug delivery requires dev-debug/v2; historical v1 readable, not bypass. No direct Ship route for incomplete repair.
### Specialized observation context

Use debug.context.surface with required observed fields per [specialized observations](references/specialized-observations.md). For intermittent use repeated trials, migration schema/dry-run/recovery, concurrency controlled orders/invariants, timeout deadline/cancellation/durable state, partial failure interruption/replay/no duplicates. Transport success or one non-reproduction is not proof; incomparable production replay stays BLOCKED.
### Failure ownership, recovery and bounded retry

Use verify-contract.mjs classifyVerificationRetry: only explicit transient
provider/queue FAIL or ERROR receives one automatic retry per candidate.
Unknown result first inspect remote effects; polling pending is not retry.
Authentication, policy, head drift, migration/security/code/test and unknown
route to owning stage/approval. Keep initial/latest observation and retryHistory
in existing Verify receipt; record attempt/fromRunId/fromObservedAt/toRunId/
toObservedAt/errorClass/automatic and approval identity/time for manual retry.
Historical failure ownership needs observed base comparison, not a guess
from changed filenames; do not waive gates.

Resume via existing /aib:handoff --recover and worktree checkpoint. Read
canonical Bug Record, source/fix/candidate, actual Git diff/status, previous
evidence/attempt IDs, original CI receipt and formal tracker. Do not create
duplicate Bug or rerun a write when matching observed result exists.
If uncertain remote effects query before retry; conflicts or ambiguous
project/Bug identity BLOCKED. Continue from first invalid or missing gate;
reuse valid same-input receipts, re-run affected checks on drift. Record
explicit resumeAction and stage in existing checkpoint, no new state file.
For authorized external mutations use canonical digest of
repositoryId/bugRef/candidate/operation/inputDigest as idempotency identity
where supported; otherwise inspect existing result and stop on unknown.
Preserve receipts and use atomic record update under current worktree;
compare prior record digest before overwriting, never overwrite another
session's work.

### Retrospective and formal-state closure

Plane / Agent-OS owns formal Bug, owner, priority, status and history.
Update only through existing authorized integration, re-query stable formal
identity, retain external receipt; otherwise report NOT_RUN/BLOCKED.
Local repair PASS is not closed Bug or successful delivery.

Automatically select reusable verified, sanitized project-scoped learning at handoff (root cause, misleading hypothesis, probe, preventive regression, architecture); recall is hypothesis hint not proof. Read [memory closure](references/memory-closure.md) before configured providers/octop-memory/save.mjs; check project identity, scope, stable bugRef/summaryDigest receipt and idempotency; no raw logs, credentials, private data or chat. Cross-project sharing only authorized. Unknown outcome inspect, never duplicate; record actual receipt or NOT_RUN/BLOCKED/SKIPPED with reason. Memory failure never blocks repair/delivery.
## Source disposition

The exact upstream sources and the absorbed, adapted, retired, and verified
material are recorded in `source-record.md`. Upstream names are source pointers,
not current route names or installation requirements.

## ADR-0016 documentation/context handoff

ADR-0016: pass verified root-cause, affected docs categories and source/evidence refs to dev-doc maintain/context record when a runbook, glossary, architecture boundary or recurring pitfall needs correction. Keep existing ADR-0015 sanitized project-first Octop receipt; avoid duplicate memory writes.

## Visual Diagnosis Projection

For a standard or strict diagnosis involving multiple hypotheses, boundaries, retries, or an unclear causal chain, read [visual-reasoning.md](../../protocols/visual-reasoning.md) and emit a `purpose=debug` causal or sequence artifact. The diagram must follow `symptom → evidence → hypothesis → minimal probe → fix candidate → regression`; every fact points to evidence and every unconfirmed cause remains a hypothesis. The artifact supports understanding and correction only. It never replaces the Bug Record, a probe, a regression receipt, or a live verification gate. Mark it stale when source/fix/candidate SHA, environment, or evidence window changes.
