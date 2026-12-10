---
name: dev-refine
description: 将已有 Feature 深化为可追溯的业务边界，明确行为、规则、状态、权限、例外、验收场景和文档影响。当 Feature 目标已知但交付契约仍存在重要业务歧义时使用。
license: MIT
metadata:
  stage: feature-discovery
  outputs: feature-boundary, docs-impact
  contract: dev-refine/v1
  validationScope: feature-boundary-set-mechanics
---

# Dev Refine

`dev-refine` is the AIB feature-boundary gate. It turns a named Feature and the project's current context into a decision-ready business boundary for `dev-spec`. The boundary records the decisions and evidence that the sole approved Feature Spec must preserve; downstream implementation consumes that Spec, not a competing contract. It also tells verification and shipping which project
documents need attention.

The route is:

```text
dev-blueprint or dev-mvp → dev-refine → dev-spec → dev-tasks → dev-build
                                      └──────────────→ dev-prototype
```

Use it for one Feature at a time. The Feature may be new or an update to an
existing one. A Feature can be a user-facing capability, an internal workflow,
or a bounded cross-module behavior when its business owner and boundary are
clear.

## Interaction and reference loading

Follow [requirement-clarification.md](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Use natural conversation for open questions; for a real decision, mandatory input or approval, ask one question at a time via the actual host AskUserQuestion or verified equivalent (2–4 meaningful options, recommendation/reason, Other); disclose missing host capability. Routine authorized work needs no repeated approval. Never fake approval or reopen settled decisions without new evidence. Visual Companion is optional when visual explanation improves a decision, with separate consent before launch; it is neither execution evidence nor approval. Retain decision pointers in the existing checkpoint/handoff or canonical artifact, not another ledger.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, the current authoritative contracts, approval or evidence.

## Activation and boundaries

Activate this skill when a Feature has a stable goal or reference but leaves a
material question about behavior, business rules, lifecycle, authorization,
failure handling, or the documents that must change.

Read the repository and named artifacts before asking questions. Inputs can
include a Feature entry, PRD or feature map, discovery record, existing Feature
Spec, prototype baseline, project context pack, glossary, ADRs, code, tests,
configuration, API contracts, and user-provided constraints. A brownfield
Feature must include the source commit or version inspected.

Route the work elsewhere in these cases:

- Use `dev-discover` when the problem, audience, or Feature itself is still
  unclear.
- Use `dev-blueprint` when several Features need a shared product or
  architecture decision.
- Use `dev-prototype` when the unresolved question is primarily visual or
  interaction design.
- Use `dev-spec` after the business boundary is settled and a single Feature
  Spec is needed.
- Use `dev-tasks` after the Feature Spec exists and work must be ordered.
- Use `dev-build` for implementation, tests, migrations, or configuration
  changes.
- Use `dev-doc` for a project context pack or a standalone documentation
  maintenance run.

`dev-refine` owns a business boundary. It does not create a PRD, prototype,
Feature Spec, Task DAG, issue state, implementation plan, code, or test suite.
Plane or Agent-OS remains the formal task authority. AIB owns the local
artifact pointers and verification evidence.

## Contract

The contract version is `dev-refine/v1`. The machine-readable Feature object
must satisfy the repository's `contracts/feature/feature.schema.json` and contain these
required fields:

Required fields: featureRef, title, behavior, rules, states, permissions, exceptions, acceptance, docsImpact, contractVersion dev-refine/v1. Read [boundary formats](references/boundary-formats.md) when constructing the machine projection.
The example is a shape, not content to copy. Every array entry carries a
stable local ID and a concise statement. Empty arrays are allowed only when
the artifact explains why the category has no applicable item. The permitted
`docsImpact` values are `none`, `readme`, `changelog`, `adr`, `api`, `ops`,
and `security`.

Use stable IDs across updates. Preserve an existing Feature reference and IDs
when their meaning remains the same. Retire an ID with a dated note and a
replacement pointer instead of silently reusing it.

## Output contract

Follow the repository's documentation convention when it exists. Otherwise
follow `../../protocols/runtime-storage.md` and use the same Feature directory as its canonical spec (default `docs/features/<feature-slug>/`) with:

```text
feature-boundary.md
docs-impact.md
```

`feature-boundary.md` is the authoritative human-readable boundary. Its
frontmatter or contract block identifies `featureRef`, `title`,
`contractVersion`, `sourceRefs`, `sourceCommit` or source version, and status.
It contains the exact Feature object described above in a machine-readable
contract block, followed by the explanatory sections. A repository that
requires a separate JSON file may export that block to
`feature-boundary.json`. The JSON remains a projection of the boundary and
must never become a second independently edited authority.

The two files are one linked boundary set. Keep `featureRef`, `contractVersion`, and `docsImpact` identical in both files. The `docs-impact.md` contract block must also carry an `owner`, a checkable `verification`, and either `affectedPaths` for a non-`none` impact or a search scope and reason when the impact is `none`.

For docs-impact.md machine frontmatter example see [boundary formats](references/boundary-formats.md); featureRef/contractVersion/docsImpact/owner/affectedPaths or search scope/verification remain mandatory.
The boundary remains the authoritative source of business decisions; after adoption the Feature Spec is the sole implementation and acceptance contract. `docs-impact.md` records the documentation consequence and does not become a second Feature contract.

`docs-impact.md` records the selected enum, its reason, affected documents,
owners, timing, and verification. If `docsImpact` is `none`, state the search
performed and why no update is required. When several categories apply, use
the highest-impact category for the canonical enum in this order:

```text
security > api > ops > adr > readme > changelog > none
```

List the other affected categories and files in `docs-impact.md`. This keeps
the schema's single enum useful while preserving the complete impact set.

### Boundary sections

Use ordered sections: Intent and actors; Scope/non-goals/dependencies; Behavior (BHV-N preconditions/trigger/result/effects); Business rules (RULE-N invariant/source/violation); State model (ST-N entry/actions/guards/exit/terminal/ownership, concurrency/idempotency); Permissions (PERM-N actor/resource/scope/allow/deny/audit); Exceptions/recovery (EX-N trigger/response/retry/idempotency/recovery); Acceptance scenarios (AC-N Given/When/Then or equivalent and evidence); Open questions/assumptions (OQ-N owner/source/impact/revisit, OBSERVED/REPORTED/ASSUMPTION/UNKNOWN); Handoff/verification. docs-impact.md records canonical enum, rationale/search for none, affected paths/contracts, owner/timing, links and check/status. Read [boundary formats](references/boundary-formats.md) for detailed section expectations.
## Source and domain pass

Resolve facts from files, tools, and the codebase before asking the user. Read
the nearest `GLOSSARY-MAP.md`, `GLOSSARY.md`, or `CONTEXT.md`, then relevant
ADRs and the code and tests that implement the claimed Feature. Preserve the
repository's vocabulary. A term that carries two meanings is an unresolved
boundary, not a synonym to smooth over.

When terminology is vague or overloaded:

1. Name the competing meanings and a candidate canonical term.
2. Test each meaning with a concrete normal, empty, permission, retry or
   conflict, and delete or migration scenario when the Feature needs it.
3. Cross-check the proposed meaning against code, configuration, tests, and
   existing docs at the recorded source version.
4. Record the accepted term and rejected synonyms in the boundary. Record a
   glossary follow-up in `docs-impact.md` when the repository's document owner
   must update it.

Keep glossary definitions free of implementation details. Do not modify a
project glossary or ADR during a default refinement run. An explicit document
update request may be handed to `dev-doc`. Offer an ADR impact only when the
decision is hard to reverse, surprising without context, and the result of a
real trade-off. Record the decision and its alternatives in this boundary
until the document owner accepts the ADR.

## Adaptive clarification (shared protocol)

Read [requirement-clarification.md](../../protocols/requirement-clarification.md) before asking. The shared interaction rules are authoritative; Refine owns only business decisions for one stable Feature. Automatically combine the following strategies, not new route modes or mandatory steps:

| Strategy | When | Action |
| --- | --- | --- |
| quick | Known behavior, low risk | Read evidence, inherit stable IDs, draft with zero redundant questions |
| socratic | Ambiguous rules or roles | Challenge assumptions and ask one material decision at the current frontier |
| scenario | Multiple roles, states or systems | Walk concrete examples from trigger to effects, compare normal and exceptional outcomes |
| adversarial | Authorization, money, concurrency, recovery or irreversible change | Probe denied, duplicate, stale, partial-failure and compensation cases; use the existing cold reviewer proportionate to risk |
| research | Existing code or integration facts missing | Inspect code, tests, contracts, configuration or authoritative sources before asking |

Recompute the decision frontier after each answer: prerequisites first, remove irrelevant branches, do not invent decisions in dependent questions. For each material uncertainty identify its evidence, options/trade-offs, recommendation and why the answer changes the boundary. Natural language for open questions; native AskUserQuestion or verified equivalent for real options (2–4, recommended reason, Other). Reuse the shared opt-in visual-companion for state diagrams, process, role matrices and logic examples; route new visual decisions to dev-prototype. A missing tool is a scoped BLOCKED capability, not a fabricated selection. User-confirmed decisions and explicitly authorized Agent choices remain distinguishable.

Record stable source-qualified OQ IDs, dependency, source, decision, rationale, authority, affected references, blockers and status in the existing boundary/decision sections; inherit upstream decisions by pointer. On resume read boundary, prior spec and handoff, not the entire chat; reopen only on new evidence or a user correction. Stop at a settled business boundary; unresolved high-impact rules remain BLOCKED, nonblocking deferred items carry owner/revisit. For a clear low-risk Feature, continue into dev-spec in one Agent run if the user's scope authorizes both, preserving both artifacts and one combined contract approval. A validate run stays read-only. High-risk business decisions are confirmed before Spec.

## Refinement workflow

### 1. Establish the Feature

Identify the Feature reference, current intent, requested change, stakeholder,
repository or project scope, and whether the run is `create`, `update`, or
`validate`. Locate the existing boundary or Feature Spec. Treat a named source
file as authoritative until a conflicting source is found. Record all inputs in
`sourceRefs` with path, version or commit, location, and read date.

If the Feature goal itself is missing, stop with a `BLOCKED` handoff to
`dev-discover`. Ask one focused question only when its answer changes the
boundary. A question that can be answered from the repository is a research
task, not a user question.

### 2. Inspect current behavior

For a brownfield Feature, inspect the relevant entry points, domain objects,
handlers, persistence, authorization checks, tests, API or UI contracts, and
configuration. Record what is observed and what was not found. Do not infer a
business rule from a class name alone. Name the source commit or version in
the output.

For a greenfield Feature, separate confirmed constraints from proposals. Do
not invent policy thresholds, compliance obligations, actors, or success
metrics to fill an empty section.

### 3. Build the behavior map

From user outcome map actor/scope/precondition/normal path/observable result, ownership changes, repeatability/reversibility/terminal action and consumer boundaries; ambiguous alternatives become OQ-N.

### 4. Pressure-test states and rules

Smallest lifecycle with initial/visible/terminal states, guards, legal transitions and recovery. Test empty/first use, duplicate/retry/conflict/concurrent/stale/cancel/delete/migration where applicable; reason for omissions. Challenge rules with violating examples. Read [business scenario matrices](references/business-scenario-matrices.md) before complex lifecycle/permission/recovery analysis.

### 5. Make permissions and exceptions executable

Matrix for each sensitive operation: allowed/denied case, scope source, check before access, audit and observable denial. Distinguish invalid/unauthenticated/unauthorized/not-found/conflict/duplicate/dependency/timeout/partial failure; recovery, retry and idempotency, no generic “handle error”.
### 6. Ask and record decisions

Use evidence first. When a user decision is necessary, ask one question at a
time at the unresolved frontier, explain what it changes, and recommend an
option when the choices are concrete. Do not reopen a settled decision without
new evidence. A user-provided answer becomes `[CONFIRMED]` and receives a
source reference to the conversation or decision record. Explicitly authorized Agent choices record their authorization and rationale; they are not user-confirmed facts. Follow the shared protocol for decision ownership and recovery.

Keep a compact rationale for each meaningful choice. If the question exposes a
larger product or architecture decision, stop at the Feature boundary and
route the larger decision to `dev-blueprint` or `dev-doc` rather than solving
it by assumption.

### 7. Classify documentation impact

After behavior stable: none (searched paths and coverage), readme (usage/setup), changelog (release/user-visible), adr (durable trade-off), api (public API/event/CLI/schema/integration), ops (deploy/migrate/monitor/runbook), security (auth/privacy/secrets/compliance). Retain secondary categories, API/security compatibility and verification owner, ADR alternatives. Detailed matrix in [business scenario matrices](references/business-scenario-matrices.md).
### 8. Produce and review the boundary

Read both output files as cold implementer/reviewer; reconcile source conflicts and synchronized contract/body. For material/high-risk permission or recovery, independent read-only reviewer when supported (only named sources, settled constraints, one pressure angle, at most five located findings); verify claims, return changed premise to owner. Otherwise label self-pass, not independence.

Read [boundary validation](references/boundary-validation.md) before installed read-only validate-feature-set.mjs --boundary <boundary> --docs-impact <impact> [--feature-map <file>] [--prototype-baseline <file>] --json, then validate-feature.mjs --input <boundary> --json. Resolve installed root on each host. Require stable IDs/nonempty acceptance/reasons for inapplicability, cross-file docsImpact, optional Feature/PAGE/STATE/EVENT links. Record separate mechanical results (feature-boundary-set-mechanics/machine-contract), hostVerification: NOT_RUN, semantic approval and source consistency separately. validate intent read-only. PASS/FAIL/BLOCKED/NOT_RUN with scope/command. Blocked behavior/state/permission/data/security/recovery prevents ready; never substitute mechanical PASS for approval.
## Handoff

Return pointers to `feature-boundary.md` and `docs-impact.md`, the Feature
reference, source commit or prototype version, current status, unresolved
`OQ-N` items, and the next safe route.

- `dev-spec` is ready when the Feature object validates, the business
  boundary is settled, and all required prototype states are known or
  explicitly deferred.
- `dev-prototype` is next when the business boundary is clear but a visual or
  interaction state still determines the Feature behavior.
- `dev-discover`, `dev-blueprint`, or `dev-doc` is next when an unresolved
  question exceeds this Feature's boundary or requires project-level context.
- `dev-verify` and `dev-ship` consume `docs-impact.md` after implementation.

Do not mark a Feature ready because a user-facing path looks complete while a
permission, state transition, retry, or exception remains undefined.

## Completion checks

Before finishing, confirm:

- the Feature goal and owning boundary are identified
- all source paths, versions or commits, and read dates are recorded
- existing code behavior and proposed behavior are distinguished
- behavior, rules, states, permissions, exceptions, and acceptance arrays are
  present and cross-referenced by stable IDs
- state transitions include guards and observable outcomes
- each sensitive operation has an allow and deny case
- each relevant exception states recovery, retry, and idempotency behavior
- normal, empty or first-use, permission, retry or conflict, and destructive
  or migration scenarios are covered or marked not applicable with reasons
- assumptions and unknowns remain labelled
- `docsImpact` is one permitted enum with a rationale and affected paths
- the contract validates against the Feature schema
- no PRD, prototype, Feature Spec, Task DAG, code, or second task state was
  created
- the handoff names the next route and every blocker
