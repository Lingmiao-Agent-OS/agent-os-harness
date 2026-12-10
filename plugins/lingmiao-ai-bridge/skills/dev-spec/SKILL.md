---
name: dev-spec
description: 将已确认的功能边界、批准的原型基线和项目架构上下文整理为唯一权威的 Feature Spec，包含可检查的验收标准和明确的文档影响。在 dev-tasks 之前使用，也可用于更新或校验现有功能契约。
license: MIT
metadata:
  stage: feature-definition
  outputs: feature-spec
---

# Dev Spec

`dev-spec` is the feature-level contract gate in the native AIB flow.

```text
dev-refine + dev-prototype + project architecture → dev-spec → dev-tasks
```

It turns one feature boundary into one durable contract that implementation,
verification, and documentation work can reference. It defines observable
behavior and its acceptance evidence. It does not implement code, split work
into tasks, redesign the product architecture, or change the approved
prototype.

## Interaction and reference loading

Follow [requirement-clarification.md](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Use natural conversation for open questions; for a real decision, mandatory input or approval, ask one question at a time via the actual host AskUserQuestion or verified equivalent (2–4 meaningful options, recommendation/reason, Other); disclose missing host capability. Routine authorized work needs no repeated approval. Never fake approval or reopen settled decisions without new evidence. Visual Companion is optional when visual explanation improves a decision, with separate consent before launch; it is neither execution evidence nor approval. Retain decision pointers in the existing checkpoint/handoff or canonical artifact, not another ledger.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, the current authoritative contracts, approval or evidence.

## Activation and boundaries

Use this skill when the user asks for a feature specification, acceptance
criteria, a feature contract, or a review of an existing Feature Spec. It also
applies when a refined feature is ready to become a buildable unit.

The skill supports three intents:

- `create` writes a new Feature Spec from the supplied feature boundary.
- `update` amends an existing Feature Spec while preserving its stable feature
  and requirement IDs.
- `validate` reports contradictions, missing coverage, and traceability gaps
  without changing the Feature Spec. Write a report only when the caller gives
  a report destination.

If the caller names an intent, honor it. Otherwise infer `create`, unless an
existing Feature Spec is clearly the subject.

The Feature Spec is the sole authority for the feature contract. Keep one
`feature-spec.md` for one `featureRef`. Do not create a second acceptance
file, implementation plan, ticket tree, issue-state machine, or parallel
specification. Plane / Agent-OS remains the authority for formal task state.

Do not use this skill when the feature boundary itself is unclear. Hand that
work to `dev-refine`. If the requested behavior needs a new visual or
interaction decision, hand it to `dev-prototype`. If it changes a cross-feature
invariant or architecture decision, hand it to `dev-blueprint` or `dev-doc`
with the relevant ADR question. If the evidence for the product outcome is
still unclear, use `dev-discover` first.

## Inputs

Read complete source artifacts before drafting. Prefer files and versioned
references over summaries copied into the prompt.

| Input | Use in the Feature Spec |
| --- | --- |
| Refined feature boundary | Feature identity, outcome, scope, non-goals, actors, and known rules |
| Approved prototype baseline | Exact prototype version, pages, states, events, copy, and interaction behavior |
| Project blueprint and architecture | Existing module boundaries, invariants, data ownership, interfaces, and ADR IDs |
| Existing Feature Spec | Stable IDs and prior decisions on an update or validation |
| Repository and relevant code | Brownfield behavior, existing seams, naming, and implementation facts |
| Glossary, `GLOSSARY-MAP.md`, `CONTEXT.md`, or ADRs | Canonical terms, rejected synonyms, and resolved decisions |
| User constraints and success measures | Scope limits, quality thresholds, rollout needs, and open questions |
| Discovery record and open questions | Approved source decisions, non-goals, blockers and stable question refs |
| Blueprint set and Feature Map | blueprint-set/v1, relevant UJ/FR/RULE/SM/FEAT/AD IDs, dependencies and source version |
| UI fidelity and MVP foundation | ui-fidelity/v1, four target profiles, overlay catalog, platform restrictions and adopted foundation |
| Docs Impact | Existing docs-impact.md, classification, paths, owner and check; keep one impact detail authority |

Identify whether the project is greenfield, brownfield, or hybrid. For a
brownfield feature, inspect the relevant code, configuration, tests, and
entrypoints before asserting current behavior. Record the inspected `sourceCommit`
or version in the spec's traceability section.

The minimum usable input is a stable feature identity, a stated user or system
outcome, and enough boundary information to distinguish in-scope behavior from
non-goals. Ask one focused question when a missing decision would change the
contract. Keep other gaps labelled `[ASSUMPTION]`, `[UNKNOWN]`, or `open`.

If no stable feature identity exists, do not silently invent one. Ask for the
feature reference or use the project's established feature-map identifier.

## Source inheritance and scope reconciliation

Load only the applicable current Feature sources; run their existing read-only gates (boundary set, blueprint contract/set, prototype, UI fidelity and MVP) with actual paths when present. Missing required inputs/blocking OQ or unapproved required baseline block handoff; genuinely absent/inapplicable sources carry a reason. Use the Feature Map to select the relevant slice, not all project requirements. For every load-bearing upstream requirement, decision, state, restriction, success metric and non-goal, map its source-qualified ID/location to active contract IDs or an explicit inherited reference, not-applicable/deferred reason, or blocker. Reverse-check each active contract ID against evidence. Preserve approved terminology and the original BHV/RULE/ST/PERM/EX/AC IDs (including legacy B/R/S/P/E); never normalize names. Keep traceability in the one spec. Avoid re-authoring approved sources. For Docs Impact preserve the canonical enum and use the existing docs-impact.md for complete paths, owners and verification; follow Refine's existing priority security > api > ops > adr > readme > changelog > none. Route substantive change to owner and reconcile before handoff.

## Working rules

1. Preserve the source's facts and terminology. Do not invent users, metrics,
   permissions, states, API details, error codes, or technology choices.
2. Keep evidence, inference, assumptions, and unknowns distinguishable. Every
   non-obvious claim points to a source, code location, prototype version,
   architecture decision, or user decision.
3. Write behavior at the feature contract's altitude. State what a user or
   authorized caller can observe and what must be true. Leave framework,
   folder, ORM, deployment, and transport choices to the adopted architecture.
4. Treat the approved prototype version as the visual and interaction contract.
   Reference its pages, states, events, and copy. Do not add a new layout,
   visual token, interaction, or user-facing promise in the Feature Spec.
5. Treat the adopted architecture as a boundary contract. Reference its module,
   data-ownership, dependency-direction, authorization, consistency, API, and
   operational invariants. Do not replace them with feature-local decisions.
6. If the feature conflicts with the prototype or architecture, stop the
   affected draft at an explicit blocker and route the decision to its owning
   skill. Never resolve a cross-artifact conflict by silently rewriting the
   other artifact.
7. Every acceptance criterion must be observable, deterministic enough to pass
   or fail, and linked to the behavior, rule, state, permission, or exception
   it proves. An acceptance criterion is not a task or a suggested test file.
8. Keep acceptance coverage proportional to risk. Cover the normal path and
   the relevant empty, boundary, permission, retry/conflict, failure,
   deletion, migration, and recovery cases. Mark a scenario `not applicable`
   with a reason when it does not belong to this feature.
9. Keep `docsImpact` explicit. Use `none` only after checking the repository's
   documentation conventions and affected surfaces. Record the exact files or
   sections that must change when impact is `readme`, `changelog`, `adr`,
   `api`, `ops`, or `security`.
10. Do not turn an assumption into a requirement through prose. Resolve it
    with evidence or a user decision, or keep it labelled and block the next
    stage when it changes safety, scope, ownership, compliance, or a
    user-facing promise.

## Domain and decision pass

Before naming behavior or states, read the nearest glossary and relevant ADRs.
Use the repository's convention, whether it uses `GLOSSARY.md`,
`GLOSSARY-MAP.md`, `CONTEXT.md`, or another documented equivalent.

- Challenge overloaded words immediately. Distinguish concepts such as
  `User`, `Customer`, `Account`, `Workspace`, `Project`, `Member`, and
  `Owner` when identity, scope, or lifecycle differs.
- Propose one canonical term and record rejected synonyms under `_Avoid_` in
  the spec's terminology notes. Update the project glossary only when the
  repository convention grants this run that write authority or the user asks
  for it. Otherwise hand the glossary update to `dev-doc`.
- Pressure-test each relationship with concrete scenarios. At minimum consider
  a normal case, first use or empty data, a permission boundary, a retry or
  concurrent change, and deletion or migration when the relationship supports
  it.
- Cross-check important claims against code and tests in a brownfield project.
  Surface contradictions with their source locations rather than normalizing
  the spec to an unverified claim.
- Offer an ADR only when the choice is hard to reverse, surprising without
  context, and the result of a real trade-off. The Feature Spec records the
  dependency and blocker, while `dev-blueprint` or `dev-doc` owns the ADR.

This pass incorporates the bounded interview discipline of `grill-with-docs`.
Look up facts before asking the user, ask one decision question at a time, and
record the answer in the Feature Spec's traceability or decision notes.

## Adaptive contract clarification

Read [requirement-clarification.md](../../protocols/requirement-clarification.md). Use the shared AskUserQuestion / verified equivalent, Other, opt-in visual-companion, decision frontier, evidence-first and recovery rules. Select strategy automatically: `synthesis` for complete inputs (zero interview), `clarification` for a small contract/acceptance ambiguity, `reconciliation` for source conflicts or material missing business decisions. No second discovery interview. Check completeness, consistency, determinacy, verifiability, traceability and compatibility. Resolve facts from sources; a real new rule goes to dev-refine, a new interaction to dev-prototype, a shared invariant to dev-blueprint/dev-doc, a missing product outcome to dev-discover. Keep stable source-qualified OQ IDs and decisions in their authoritative files; cite them rather than repeat. Validate is read-only. Stop when sources are reconciled, active requirements have executable acceptance and no blocking uncertainty remains; obtain approval for the actual final contract. For a clear low-risk Feature a single Agent may run Refine then Spec and obtain combined approval; no build authorization is implied. A material/high-risk change uses a cold independent reader if available (only named artifacts, settled constraints and review focus; no edits; at most five located findings); otherwise label second self-pass, never claim independent review.

## Progressive interaction

Use the smallest interaction that can produce a defensible contract.

1. Read the feature boundary, prototype, architecture, glossary, existing spec,
   and relevant code before asking about facts those sources already answer.
2. Summarize the feature outcome and the boundaries you found. Call out one
   contradiction or unresolved fork if one would change the contract.
3. Ask one focused question at a time. If the user is choosing between real
   alternatives, show the alternatives and their contract-level trade-offs.
   Do not invent options solely to fill a missing detail.
4. For a small, clear feature, draft directly with `[ASSUMPTION]` labels. For a
   larger or ambiguous feature, present the proposed scope and acceptance
   shape before writing the final artifact.
5. After writing, perform the self-review and reconciliation checks below.
   A Feature Spec may be handed to `dev-tasks` only after its blockers are
   resolved and the user or feature owner has approved it.

The approval gate applies to the contract. It does not grant permission to
implement code. Code, tests, migrations, and configuration belong to later
skills.

## Feature Spec contract

Write exactly one `feature-spec.md` per feature. The file starts with a YAML
frontmatter block whose required fields match the native feature contract:

Required YAML: featureRef, title, behavior, rules, states, permissions, exceptions, acceptance, docsImpact, contractVersion dev-spec/v1. Read [Spec format and examples](references/spec-format-and-examples.md) when constructing or updating the contract.
The frontmatter is the machine-readable contract. Keep each array item
prefixed by its stable ID. The body sections expand those same entries and
may not introduce a second, conflicting list. Use an empty array only when the
category is truly not applicable and explain why in the corresponding section.
`acceptance` must contain at least one criterion for any feature that reaches
the handoff.
The allowed `docsImpact` values are `none`, `readme`, `changelog`, `adr`,
`api`, `ops`, and `security`.

Body order: Outcome and scope; Traceability (exact sources/versions, prototype/architecture/glossary/code); Behavior; Rules; States and transitions; Permissions; Exceptions and recovery; Acceptance criteria (only list); Prototype contract; Architecture contract; Data and API boundaries; Non-functional obligations; Documentation impact; Assumptions and open questions; Handoff. Each active stable ID has one narrative definition; no contradictory list.

### Behavior and rule wording

Externally testable actor, trigger, observable result and scope; no arbitrary implementation choices or new architecture.

### Acceptance criteria

One independently checkable outcome per AC, Given/When/Then or equivalent, stable linked requirement IDs and actual evidence route, meaningful denied/failure paths; no vague “works”, file checklist, implementation steps or invented test. Read [Spec format and examples](references/spec-format-and-examples.md) for exact structure and example wording.
### Data, API and non-functional obligations

For applicable behavior, add explicit business data semantics (entities, ownership, uniqueness, precision, lifecycle, retention and consistency), API/event boundary (inputs/outputs, errors, authorization, idempotency and compatibility), and measurable quality constraints (performance, accessibility, security, reliability, operational limits). Reference adopted architecture and exact existing external contracts; do not choose physical schema, stack or implementation. Preserve SM/FR references and measurement context (data volume, concurrency, environment); unresolved thresholds are questions, not invented values. Link each obligation to a stable behavior/rule/exception ID and AC. Prefer existing, highest observable test seams (real API/entrypoint/host rather than implementation mocks); name evidence route, not fabricated test commands. Use compact sections only where applicable.

### Prototype boundary

Read the approved ui-fidelity/v1 contract with the prototype. Inherit pc, mobile-web, wechat-mini-program, dingtalk-mini-program scopes and restrictions; explicitly narrow a Feature only with approved scope and reason. Reference PAGE/STATE/EVENT/OVERLAY IDs and global shell, modal, dialog, drawer, popover, toast, confirm, alert and global-error where relevant. Cover loading/empty/error, focus/return, dismissal, duplicate actions, safe area, navigation and recovery as applicable. No native browser alert/confirm/prompt; platform exception only if approved in the UI contract. Web evidence is not mini-program evidence; AC links declare relevant in-scope profiles, and Verify must provide actual platform evidence. No new visual design here.

Record the exact approved prototype version or commit. Link behavior to its
page, state, event, and copy identifiers. The spec may constrain business
meaning behind those interactions, but it does not introduce new visual
decisions. If the required behavior has no approved prototype state, mark the
gap and hand off to `dev-prototype` before `dev-tasks`.

### Architecture boundary

Reference the blueprint's architecture document and relevant `AD-N` or ADR
IDs. State only feature-specific obligations, such as the owning module,
authorized scope, consistency expectation, or existing interface contract.
Do not define a new service, persistence engine, data schema, framework,
message topology, or deployment model in this file. If satisfying the feature
would change one of those, record an `architecture-blocked` question and route
it to the architecture owner.

### Documentation impact

Set `docsImpact` to the single contract value from the reconciled boundary and existing `docs-impact.md`. Keep full affected paths, owners, secondary categories and verification in that one companion; the Spec's body contains its pointer and concise rationale, not a second editable list. Follow Refine's canonical priority. Use `none` only with the companion's search scope and reason. If newly discovered impact changes classification, return to the boundary/docs-impact owner and reconcile before approval.

## Output location and update policy

Use the repository's established feature-document convention. When none exists,
write:

```text
docs/features/<feature-slug>/feature-spec.md
```

If an existing spec lives in another project-approved location, update that
file in place and preserve its path. A prior brainstorm or design document can
be cited as a source. Once this Feature Spec is adopted, mark the prior design
as a source or superseded companion rather than maintaining two competing
contracts. Do not overwrite unrelated user-authored documents.

On `update`:

- preserve `featureRef` and the meaning of every still-valid `B-N`, `R-N`,
  `S-N`, `P-N`, `E-N`, and `AC-N` ID
- add new IDs without renumbering existing entries
- remove retired behavior/AC IDs from active arrays; preserve the ID, reason, date, source and replacement (if any) in the same file's change notes and linked metadata; never reuse a retired ID
- compare against the prior approved content (Git or explicitly supplied file), including previous retired IDs; identify changed/new/retired IDs, dependent ACs, tasks, evidence, review, prototype/architecture and docs. Review body/source changes even when ID strings do not change. Do not edit task state, Plane, prior evidence or Review records; hand affected references to their owners
- re-check prototype and architecture references after every scope change
- reconcile changed `docsImpact` with the existing companion and boundary owner; keep detailed paths/owners in that companion

On `validate`, do not rewrite the Feature Spec. Report the file, contract
version, missing IDs, untraceable claims, uncovered branches, prototype or
architecture conflicts, docs-impact errors, and the recommended next route.

## Enhanced association contract (compatible dev-spec/v1)

Read [enhanced feature links](references/enhanced-feature-links.md) before writing/updating/validating enhanced Spec. One feature-links/v1 JSON block in Traceability between AIB_FEATURE_LINKS_START and AIB_FEATURE_LINKS_END HTML comments; metadata, never second Spec/status/approval ledger. Bind each actual declared source sha256 of read bytes (no newline normalization); uiFidelity uses featureSourceDigest('uiFidelity', content) for design only, not implementation evidence. Boundary/docsImpact required for this set; map each applicable discovery/blueprint/featureMap/prototype/uiFidelity/mvp/architecture/prd/brief/openQuestions source. Required approved prototype mandatory, missing baseline BLOCKED. Preserve stable active IDs and retired IDs/reasons; upstream disposition mapped/inherited/not-applicable/deferred with reason and active targets as applicable. Unresolved blockers not active requirements. Every active ID has source/decision link and narrative definition; AC covers relevant IDs, evidenceRoute and applicable profile/prototypeRefs. UI top-level approved version, all four profiles and PAGE/STATE/EVENT/OVERLAY refs; each in-scope profile/ref covered by AC; narrowed scope requires approval/reason. No Web-as-mini-program proof or sample/retired IDs counted active.

Run validate-feature.mjs --input <spec> --enhanced --json [--previous <approved spec>], then validate-feature-set.mjs --boundary <boundary> --docs-impact <impact> --spec <spec> with all declared source paths, --json; exact flags in reference. Update compares real approved history, never claim absent comparison. Legacy structural gate readable, not enhanced PASS. Hash complete approved Spec; dev-tasks sourceRefs feature-spec-sha256:<digest>, downstream featureSpecDigest and targetProfile. Changed digest → reconcile DAG and affected evidence, preserve history, never restamp. Mechanical checks do not prove semantics, approval or host execution.
## Reconciliation and verification

Before handing off, run these checks and record their result in `## Handoff`.

Run the installed read-only native validator before semantic reconciliation:

```sh
node "${CLAUDE_PLUGIN_ROOT}/contracts/feature/validate-feature.mjs" --input docs/features/<feature-slug>/feature-spec.md --json
```

Use the host's actual plugin installation path when `CLAUDE_PLUGIN_ROOT` is not
available. A `machine-contract` PASS covers the fixed YAML/JSON structure, version,
stable IDs and references, acceptance and non-applicable-category rules. It does
not prove approval, semantic coverage, source truth or prototype/architecture
agreement; the checks below and real host acceptance remain separate.

### Contract checks

Require exact frontmatter/version/stable Feature and IDs with corresponding body, labels for non-direct evidence, pass/fail AC linked to contract IDs/evidence route, inapplicability reasons.

### Boundary checks

Approved exact prototype version/PAGE/STATE/EVENT and architecture/ADR refs; no new visual/architecture/task/formal state; unresolved conflict blocks at owner.

### Domain and scope checks

Canonical terms/Avoid, normal/empty/permission/retry/conflict/deletion/migration coverage or reason, non-goals, assumptions owner/revisit.

### Documentation and evidence checks

Canonical docsImpact companion, rationale/paths/owner, brownfield source revision, commands/tests/observations recorded, no zero-match or unrun PASS. Missing check BLOCKED/NOT_RUN with reproducible next command. Read [reconciliation checklist](references/reconciliation-checklist.md) before material reconciliation/independent review or troubleshooting coverage.

## Handoff

The normal next route is `dev-tasks` after the Feature Spec is approved and
all blocking assumptions, prototype gaps, architecture questions, and
acceptance ambiguities are resolved. `dev-tasks` must reference this file and
must not recreate its behavior or acceptance contract.

Use these alternate handoffs when needed:

- `dev-refine` when the feature boundary, actors, scope, or business intent is
  still unsettled
- `dev-prototype` when a required visual or interaction state is absent or
  disputed
- `dev-blueprint` or `dev-doc` when an architecture invariant or ADR must
  change
- `dev-discover` when the product evidence or user outcome is insufficient
- `dev-verify` when the requested work is only verification of an existing
  implementation

Report the Feature Spec path, `featureRef`, contract version, content digest, exact input versions, mechanical/association/semantic checks, approval status, docs impact, affected IDs/downstream references, unresolved blockers, and next route. Do not create or edit a
registry, route table, hook, user rule, task board, or implementation file as
part of this skill.
