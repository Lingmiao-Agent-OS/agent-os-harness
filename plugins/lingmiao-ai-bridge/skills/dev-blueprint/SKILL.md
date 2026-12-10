---
name: dev-blueprint
description: 将已确认的发现证据和原型基线整理为可追溯的产品简报、PRD、功能地图和总体架构，供 AIB 研发流程使用。在 dev-discover 或 dev-prototype 之后使用，或在既有项目需要形成完整项目蓝图后、进入 dev-mvp 之前使用。
license: MIT
metadata:
  stage: product-discovery
  outputs: product-brief, prd, feature-map, architecture, blueprint-set-contract
  intents: create, update, validate
  validationScope: blueprint-set-mechanics
---

# Dev Blueprint

`dev-blueprint` is the project-level planning gate in the discovery path

```text
dev-discover → dev-prototype → dev-blueprint → dev-mvp
```

It turns evidence into four linked artifacts. It does not write application
code, split work into tasks, or create a second feature specification.
`dev-mvp` consumes the resulting files. A user can enter with a complete set
of inputs, an earlier artifact to update, or a rough idea that still needs a
small amount of clarification.

## Interaction and reference loading

Follow [requirement-clarification.md](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Use natural conversation for open questions; for a real decision, mandatory input or approval, ask one question at a time via the actual host AskUserQuestion or verified equivalent (2–4 meaningful options, recommendation/reason, Other); disclose missing host capability. Routine authorized work needs no repeated approval. Never fake approval or reopen settled decisions without new evidence. Visual Companion is optional when visual explanation improves a decision, with separate consent before launch; it is neither execution evidence nor approval. Retain decision pointers in the existing checkpoint/handoff or canonical artifact, not another ledger.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, the current authoritative contracts, approval or evidence.

## Activation and boundaries

Use this skill when the user wants a product brief, PRD, feature map, overall
architecture, or a coherent set of those documents. It also applies when a
confirmed prototype needs a product and technical spine before implementation.

Do not use it for a single feature's delivery contract. Route that work to
`dev-refine` and `dev-spec`. Do not use it for implementation, debugging,
testing, release work, or a visual prototype. Route those requests to the
corresponding `dev-*` skill.

The skill supports three intents:

- `create` builds a new blueprint set.
- `update` amends an existing set while keeping stable IDs and preserving
  decisions that remain true.
- `validate` reports gaps and contradictions without changing the artifacts.

If the user gives a direct intent, honor it. Otherwise infer `create` unless
an existing blueprint is clearly the subject.

The four durable documents and the versioned blueprint-set/v1 manifest are one linked blueprint set. A `create` run establishes the
set and its stable IDs, an `update` run preserves those IDs while appending or
retiring decisions with evidence, and a `validate` run reports mechanical gaps
and contradictions without changing any document. Do not treat a single
architecture file as a complete blueprint.

## Inputs

Read the complete source files before drafting. Prefer paths and versioned
artifacts over summaries copied into the prompt.

| Input | How it is used |
| --- | --- |
| Product idea, meeting notes, interview notes, or research | Evidence for the problem, audience, timing, and constraints |
| Confirmed prototype version | Baseline for pages, states, interactions, visual tokens, and approval history |
| Existing product brief or PRD | Prior decisions to preserve, challenge, or retire |
| Existing feature list, process map, or domain notes | Candidate capabilities, journeys, terms, and dependencies |
| Existing project and codebase | Brownfield conventions, integrations, data ownership, deployment constraints, and real behavior |
| User constraints and success measures | Scope boundaries, quality thresholds, rollout needs, and open questions |

Identify whether the project is greenfield, brownfield, or hybrid. For a
brownfield project, inspect the relevant code and configuration before making
an architecture claim. Record the source commit or version used for that
inspection.

When an input is missing, continue with a labelled `[ASSUMPTION]` only when it
does not block the next decision. Record the assumption and a condition for
revisiting it. If it changes scope, safety, ownership, compliance, or a
user-facing promise, ask one focused question and wait for the answer.

## Working rules

1. Preserve evidence and terminology. Do not invent market size, quotes,
   metrics, user behavior, technology versions, or requirements to fill a
   section.
2. Keep the four artifacts linked. A claim has one home and is referenced by
   the other artifacts rather than copied with drift.
3. Separate altitude. The brief explains why, the PRD states what, the feature
   map shows how capabilities relate, and the architecture fixes the few
   cross-feature technical decisions that must remain consistent.
4. Keep decisions reversible where possible. Architecture records only a
   non-obvious choice with a real trade-off that independently built units
   could otherwise make incompatibly. Put the rest in `Deferred` or
   `Open questions`.
5. Use progressive interaction. Resolve facts from files and tools first. Ask
   one key clarifying question when the frontier is unclear. Use
   `AskUserQuestion` for a high-risk, irreversible, or explicit user choice.
6. Never silently convert an assumption into a requirement. Keep
   `[ASSUMPTION]`, `[CONFIRMED]`, `[INFERRED]`, and `[UNKNOWN]` labels until
   evidence or a user decision changes the state.
7. Keep the prototype contract visible. A prototype governs approved visual
   and interaction behavior. Business rules, permissions, exceptions,
   interfaces, and non-functional requirements belong in the PRD and
   architecture.

## Domain language pass

Before naming features or boundaries, read the nearest `GLOSSARY.md`,
`GLOSSARY-MAP.md`, `CONTEXT.md`, or `CONTEXT-MAP.md` and relevant ADRs. Keep
the repository's existing convention. If none exists, use the convention the
project has adopted for domain vocabulary and create a file only when a term
or decision is actually resolved.

- Challenge overloaded words immediately. Distinguish concepts such as
  `User`, `Customer`, `Account`, `Workspace`, or `Project` when they carry
  different identity, ownership, or lifecycle rules.
- Propose one canonical term and list rejected synonyms under `_Avoid_` in the
  glossary after the user confirms the meaning.
- Stress-test relationships with concrete scenarios, including a normal case,
  an empty or first-use case, a permission boundary, a retry or conflict, and
  a deletion or migration case when relevant.
- Cross-check important claims against the codebase. Surface a contradiction
  instead of rewriting the glossary to match an unverified statement.
- Offer an ADR only when the choice is hard to reverse, surprising without
  context, and the result of a real trade-off. Keep implementation details
  out of the glossary.

## Synthesis sequence

Draft in this order. After each artifact, check that the next artifact can
refer to it without reinterpreting its claims.

### 1. Product brief

Write product-brief.md: problem/cost, audience, solution and alternative (including doing nothing), measurable success, first-version scope/non-goals, evidence and unresolved premises. Keep it concise, not a PRD.

### 2. Product requirements document

Write prd.md: stable UJ-N journeys, FR-N capabilities linked to journey/evidence, RULE-N cross-capability rules, SM-N measures linked to FRs, OQ-N with owner/blocked decision. Include scope, non-goals, MVP, quality, relevant integrations/data/compliance/platform/rollout. Observable requirements, not framework or database choices.

### 3. Feature map

Write feature-map.md with stable FEAT-N, UJ/FR, approved prototype version/PAGE/STATE/EVENT, domain ownership, interfaces, dependencies, MVP/deferred/unknown state and future acceptance evidence. Show relationships, not another PRD/Spec/DAG.

### 4. Overall architecture

Write architecture.md under ADR-0006; preserve adopted paradigm and decisions, report conflicts as open questions. Each AD-N has Binds, Prevents, Rule, Status [ADOPTED]/[PROPOSED]/[DEFERRED], alternatives/trade-off as applicable. Cover context, dependency direction, data/state ownership, integration, deployment, security/privacy/reliability/performance/cost, prototype/interface, migration/rollback and deferred choices. For greenfield/hybrid without stronger policy carry the dev-mvp baseline: modular monolith/single process/local PostgreSQL, hexagonal boundaries, module-owned persistence, tenant-scoped auth, /api/v1 REST, stable health/error envelopes and authenticated real DB write/read. Defer gateway, messaging, gRPC, BFF and extraction until evidence warrants; preserve different existing adopted baseline. Verify technology versions, keep physical details as seeds.

Read [artifact composition](references/artifact-composition.md) before drafting or materially updating the relevant artifact.
## Output contract

Use an existing project documentation convention when one is present.
Otherwise use the shared formal-document policy in `../../protocols/runtime-storage.md`:

```text
docs/product/<slug>/product-brief.md
docs/product/<slug>/prd.md
docs/product/<slug>/feature-map.md
docs/architecture/<slug>/architecture.md
```

Keep stable links between the product and architecture documents. Update existing authoritative blueprints in place, including the legacy `docs/blueprints/<slug>/` convention; do not create a competing copy.

The four files are validated as a set. The set validator accepts explicit paths
for `product-brief.md`, `prd.md`, `feature-map.md`, and `architecture.md`; when
paths are omitted, resolve the default paths above or the repository's existing
blueprint convention. An optional prototype baseline path (`--prototype` or
`--prototype-baseline`) enriches cross-reference checks but does not become a
second authority.

The blueprint artifacts are durable project documents and may be committed.
Working memory for decisions, constraints, versions, assumptions, directions,
questions, and completion events belongs in
`.aib-runtime/blueprint/<slug>/memlog.md`, resolved from the current project
root through `protocols/runtime-storage.md`. It is local process data and is
ignored by Git. It is not a second requirements or task system. Existing source
files, prototype artifacts, glossary files, ADRs, and evidence are referenced by
path and version instead of copied into the run folder.

For an update, preserve stable IDs and append new decisions. For validation,
write a report only when the caller supplied a report destination. Never
overwrite unrelated files or a user-authored document without an explicit
update intent.

## Blueprint set contract

Alongside the four Markdown artifacts, write a small `blueprint-set.json` manifest (or the repository's established equivalent) with `contractVersion: blueprint-set/v1`. It records the stable `blueprintRef`, source commit, four artifact paths, whether a prototype is present, the approved prototype version and baseline reference, all four target profiles (`pc`, `mobile-web`, `wechat-mini-program`, `dingtalk-mini-program`) and the Overlay IDs when a prototype exists, plus the current status and the safe next route. A prototype-less blueprint must say `prototype.status: not-provided` and give a reason.

The manifest is provenance and handoff metadata; it does not replace the Markdown documents or claim semantic product approval. Run `validate-blueprint-contract.mjs` before the set validator. When `ui-fidelity/v1` is available, copy its prototype version, baseline reference, target profiles and overlay IDs into the manifest and summarize platform restrictions in the PRD, feature map and architecture. Keep implementation references, visual evidence and host acceptance in `dev-build`/`dev-verify`.

## Reconciliation and validation

Run installed read-only validate-blueprint-contract.mjs, validate-blueprint-set.mjs and validate-blueprint.mjs using actual four paths, manifest and optional prototype; read [validation commands](references/validation-commands.md) before invoking them. Create omits --previous-root; update requires committed complete previous set, missing/partial previous baseline blocks. Validate writes a report only when explicitly requested, never modifies source.

Require stable linked IDs, valid four nonempty artifacts and prototype references. Architecture AD-N heading/fields, explicit Stack Name/Technology and Version when present, no placeholders, repeated IDs or unpinned versions. Mechanical PASS (blueprint-set-mechanics, blueprint-contract-mechanics, architecture-mechanics) is not semantic review or host acceptance; hostVerification: NOT_RUN until exercised.

Before handoff check evidence/assumptions, FR→UJ/constraint and journey coverage, non-goals, glossary, FEAT mappings, justified ADs/deferred/OQs, prototype pages/states/events/profiles/approval, sources and blockers. No duplicate Spec/DAG or tracker. Missing required facts or validator failure blocks. Material/high-risk architecture gets independent cold reviewer where supported; verify findings against sources, report self-pass as such if unavailable, obtain approval from decision owner.

## Handoff to `dev-mvp`

For adopted high-fidelity Web UI, carry the approved rendered manifest digest and evidence references alongside the existing prototypeVersion, PAGE/STATE/EVENT and profile scope. Verify source and render evidence availability under [the fidelity loop](../../protocols/prototype-visual-fidelity.md); do not pass a missing visual baseline as a READY UI handoff. Preserve the prototype as visual/interaction authority without copying images or duplicating the contract.

Return pointers to the four artifacts, the source commit or prototype version
they describe, the current blueprint status, the set-validator report,
unresolved questions, and the next safe action. `dev-mvp` should be able to choose a backend and module
shape from these pointers without re-reading a copied conversation. Keep
formal task and bug status in Plane or Agent-OS and long-term experience in
Octop Memory. This skill records only blueprint state and evidence pointers.
