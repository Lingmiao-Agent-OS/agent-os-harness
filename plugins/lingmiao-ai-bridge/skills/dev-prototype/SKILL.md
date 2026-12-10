---
name: dev-prototype
description: 构建或采用高保真原型，让页面、状态、视觉规则和交互在产品与实现决策冻结前可供审阅。在发现阶段之后使用，或在功能存在未解决的视觉与交互问题时使用。
license: MIT
metadata:
  stage: prototype
  contract: dev-prototype/v1
  outputs: prototype-baseline, visual-contract
  scopeModes: product, surface, logic
  reviewLoop: baseline-variant-verdict
---

<!-- aib-routing-start -->
> **[aib]** Prototype entry in the project discovery path.
> The default path is `dev-discover → dev-prototype → dev-blueprint → dev-mvp`.
> The prototype is a visual and interaction contract. It does not replace a PRD,
> architecture record, Feature Spec, Tasks DAG, or implementation.
<!-- aib-routing-end -->

# dev-prototype

`dev-prototype` turns a product question into a runnable, high-fidelity page
experience that a product owner, designer, and engineer can inspect together.
The artifact makes page structure, responsive states, visual tokens, and
interaction outcomes concrete. The accompanying baseline records what was
observed, what was approved, and what remains open so downstream skills can
consume the same decision without reconstructing a conversation.

## Interaction and reference loading

Follow [requirement-clarification.md](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Use natural conversation for open questions; for a real decision, mandatory input or approval, ask one question at a time via the actual host AskUserQuestion or verified equivalent (2–4 meaningful options, recommendation/reason, Other); disclose missing host capability. Routine authorized work needs no repeated approval. Never fake approval or reopen settled decisions without new evidence. Visual Companion is optional when visual explanation improves a decision, with separate consent before launch; it is neither execution evidence nor approval. Retain decision pointers in the existing checkpoint/handoff or canonical artifact, not another ledger.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, the current authoritative contracts, approval or evidence.

## Activation and boundaries

Use this skill when the user wants a high-fidelity prototype, page or screen
states, a visual direction, interaction exploration, a design-system preview,
or a reviewable existing prototype. It is also appropriate when a `dev-refine`
run finds that a feature's UI state or interaction is still ambiguous.

Do not use it to settle product requirements, business rules, service
boundaries, persistence, authentication, API shape, task ordering, or a browser
bug in an already-built experience. Route those needs to `dev-discover`,
`dev-blueprint`, `dev-refine`, `dev-spec`, or `dev-debug`. A backend is not a
prototype dependency unless the question explicitly concerns a data boundary.

The prototype may use a read-only existing route and representative fixtures.
Mutations, network calls, and persistence are stubbed unless the user asks to
evaluate a real integration. A prototype is evidence for a decision and stays
clearly marked as prototype work.

Before creating a prototype, run the **prototype necessity gate**: write the
unresolved decision in one sentence and check whether an approved baseline,
existing implementation, or a short conversation already settles it. If the
answer is settled, adopt the existing source and record an evidence update. If
it is not settled, choose the smallest scope mode below. Do not recommend a
prototype merely because a page could be made more attractive.

## Contract

The contract version is `dev-prototype/v1`. Formal task state remains owned by
Plane / Agent-OS. This skill produces two linked outputs.

### `prototype-baseline`

The runnable prototype or an adopted existing prototype, with a stable version
or commit, route or file entry point, known fixture data, and captured review
artifacts. Existing repository conventions win for the location. When none
exist, use `docs/prototypes/<slug>/` for the baseline record and a clearly
named prototype route or `prototype/<slug>/` artifact. A Feature-specific baseline may be co-located under its established Feature directory; link to the single global visual contract rather than copying it. Follow `../../protocols/runtime-storage.md`.

### `visual-contract`

The reviewable contract that downstream work follows. It contains the page
inventory, state matrix, event map, responsive behavior, visual tokens,
accessibility expectations, source references, approval status, and open
questions. Keep the contract in the same prototype workspace or in the
repository's established design documentation location. Do not create a second
PRD or Feature Spec.

Baseline records contractVersion, projectRef/revision, prototypeVersion, question, entryPoint/command, pages/states/events/responsive/visual, evidence/date, approval and next. New/revised baselines include scope, decisionFrontier and review history; old may be adopted with explicit enrichment. [UNKNOWN]/[ASSUMPTION] stay labelled; missing approval PENDING, rendering/screenshot never approval. Read [baseline format](references/baseline-format.md) when constructing/updating metadata.

## Choose the prototype shape

State the question before writing code. Pick the smallest shape that can answer
it. The route remains `dev-prototype`; scope is metadata and workflow, not a
new task authority.

### Scope gate

| Scope | Use when | Minimum artifact | Stop condition |
| --- | --- | --- | --- |
| `product` | A bounded end-to-end product experience crosses pages or needs continuity between entry, primary action, and recovery | A runnable slice with the smallest page set that proves the journey, shared shell, representative fixtures, and cross-page state handoff | The decision frontier is answered; do not model the whole product or add unrelated features |
| `surface` | The question is visual hierarchy, layout, content density, or interaction treatment on one existing or new surface | One page or embedded section with three structurally different variants and required states | A reviewer can compare the information hierarchy and choose or reject a direction |
| `logic` | The question is a state machine, business interaction, or edge-case outcome | A self-contained in-memory demo with pure transition logic, guided walkthroughs, free play, and rejected-action feedback | Happy path, meaningful edge case, and illegal action are observable |

A `product` prototype is still decision-led: it may contain multiple pages,
but all pages must serve one decision frontier. Record `scope` in the baseline
and explain why a smaller `surface` or `logic` scope could not answer it.

### Existing-route visual exploration

Prefer actual route/shell/data/auth/layout, structurally distinct ?variant= options; dev-only keyboard-operable switcher removed before promotion.

### New-page visual exploration

Only if no sensible existing host; project route convention, marked prototype, same variant/evidence rules.

### Logic and state exploration

Self-contained in-memory HTML/pure transition logic, guided walkthroughs and free play; observable full state and domain language, happy/edge/rejected action. Three structurally distinct variants by default, >5 noise. Composition records adopted parts and new prototypeVersion; re-render and approve whole state/viewport matrix, never infer compatibility. Read [prototype shapes](references/prototype-shapes.md) before variants, logic demos or composition.
## High-fidelity page and state contract

Before building, map stable PAGE/STATE/EVENT IDs; read [state and visual matrices](references/state-and-visual-matrices.md) when designing detailed matrices.

### Page map

Each PAGE-N: purpose, actor, route/entry/exit, primary/secondary actions, linked journey/Feature, shared shell/navigation/modal/global layers; new/existing/embedded.

### State matrix

Each STATE-N: trigger, visible content, actions, focus, navigation, fixture. Cover loading, empty/first use, populated/max density, pending/duplicate protection, success, validation/domain error, permission/unavailable, stale/not-found, offline/dependency failure and recovery as applicable; omissions explicit with reason.

### Event map

Each EVENT-N: gesture/keyboard, precondition, immediate feedback, state, side effect/stub, required audit, reversibility. Applicable pointer, focus, submit, cancel, back, retry, escape, deep-link. Primary action requires loading/success/failure/recovery evidence.

### Responsive matrix

Existing breakpoints or named mobile/tablet/laptop/wide desktop; navigation, columns/content order/overflow, touch/focus/type. Clipped controls or unreachable primary action not approved.

## Visual contract

Hierarchy and semantic tokens (color, typography, spacing, surfaces, icon/motion), component anatomy/variants/states, actual content constraints, keyboard/focus/hover/disabled/error/reduced motion, named icon controls and labeled fields, accessibility contrast/reflow/touch/announcements. Prefer existing tokens; new token reason/owner. Approved visual/interaction contract only; product rules, permissions, data/API/NFR stay upstream/downstream authority.

## Execution sequence

### 1. Establish the decision frontier

Read the discovery record, existing prototype, project context, glossary,
approved design tokens, relevant ADRs, and the target repository. Identify the
one unresolved question and run the prototype necessity gate. Record the
inspected commit, runtime, package scripts, route convention, viewport
assumptions, scope (`product`, `surface`, or `logic`), and any constraints that
already bind the page. If the question is already decided by an approved
baseline, adopt it and produce an evidence update instead of creating a
competing prototype. If the question is not settled, record why the selected
scope is the smallest one that can answer it.

### 2. Inspect the host surface

Find the nearest existing page and shared shell. Check how data, auth, route
parameters, styles, icons, and tests are handled. Prefer an embedded prototype
against the real shell and representative data. If a new route is necessary,
record why an existing page could not host it. Keep prototype code close to the
surface it explores and mark it `PROTOTYPE` in its path or UI.

### 3. Plan the baseline

Write the page map, state matrix, event map, responsive matrix, and visual
token seed before filling in details. For `product`, map only the pages needed
to prove the journey and identify the cross-page handoff. For `surface`, choose
three structurally different UI variants. For `logic`, choose the guided demo
and its transition scenarios. Define the review walkthrough and the evidence
that will distinguish the options. Keep an explicit hypothesis when the project
uses a baseline and variant comparison.

### 4. Select design guidance

Project's existing design system/tokens first; optional UUPM local fallback only when useful. Read [design provider](references/design-provider.md) before query/persist; full installed script path, smallest query, one narrower retry, zero/off-topic result unverified, never overwrite authoritative MASTER or add runtime dependency. Record version/query/output/freshness.
### 5. Build the prototype

Make the artifact trivial to run using the repository's task runner or a
single self-contained HTML file. Keep state in memory and use fixtures or
stubs. For visual variants, keep the route shareable with `?variant=` and make
the switcher distinguishable from the evaluated page. For a `product` scope,
keep the smallest cross-page journey shareable from one entry point. For a
logic demo, separate the pure reducer, state machine, or function set from the
page shell. Render the full relevant state after each action or variant switch.
When a review adopts parts from multiple variants, expose a reproducible
composition descriptor (for example `?compose=layout:B,nav:C,color:A`) or a
checked-in equivalent, and preserve it with the baseline evidence.

Do not add production persistence, API contracts, elaborate abstractions,
background jobs, or broad component libraries to the prototype. Do not add
tests solely to make throwaway code appear production-ready. Preserve the
validated state logic or design decision for the downstream implementation.

### 6. Exercise every required state

Drive the page through the walkthrough from a clean start. Check loading,
empty, populated, pending, success, validation error, permission, not-found,
offline, retry, cancel, back, and deep-link states when they are in scope.
Check the exact labels and action outcomes against the event map. Capture
screenshots at every required viewport and at representative content lengths.
For UI variants, compare structure and information hierarchy. Color-only
changes do not count as distinct variants.

### 7. See and review the rendered result

Run node <plugin-root>/contracts/ui/validate-prototype.mjs --input <baseline.json> before browser review; mechanical PASS not visual approval. Read [browser audit](references/browser-audit.md) before rendering/audit. Open real route/HTML; use skills/dev-prototype/scripts/prototype-audit.mjs --url <url> --out <evidence-dir> or project equivalent; capture standard viewport tiers, overflow, accessible names/focus/touch/console/contrast leads, human review flows and hierarchy; re-render after fixes. No screenshot-only approval; optional TAS guidance is not required.
### 8. Record approval and hand off

For high-fidelity Web UI, [the prototype-to-code fidelity loop](../../protocols/prototype-visual-fidelity.md) is mandatory: before handoff, run the existing browser audit and project-owned Playwright state replay, capture first-screen/full-page PNGs and geometry at every required PAGE/STATE/profile/viewport, inspect the actual images, and freeze the approved manifest. Record its exact SHA-256 in the existing `approval.visualManifestSha256` only after the owner approves that render evidence and version. Missing source/browser/evidence blocks the UI handoff; supplement old approved prototypes without redesign, never synthesize approval. Preserve the source, fixture, image pointers and approved scope in the same baseline.

Ask the smallest focused question needed to resolve the decision frontier. A
high-risk or irreversible product choice remains an explicit user choice. A
reviewer approves a specific `prototypeVersion`, page set, and state set, or
leaves the baseline `PENDING`. Record the verdict, rejected options, evidence
paths, and open questions in the baseline. For each review iteration, record the
baseline version, candidate variants, selected parts or rejection reason, and
next patch. A composed result is a new version and must be reviewed as a whole.
Keep the prototype as a primary source on a throwaway branch or versioned
artifact when the repository uses branches. Promote only the validated visual
or interaction decision.

Return pointers for the next skill. Use `dev-blueprint` when the project needs
the product, feature, and architecture spine. Use `dev-refine` when one
feature's rules, permissions, or exceptions remain unclear. Use
`artifact-draw` or `artifact-diag` when the next artifact is visual media or a
diagram. Use `dev-discover` when the question itself is still unformed.

## Review gates

Complete the stage only when the applicable gates have evidence.

| Gate | Evidence |
| --- | --- |
| Contract | `validate-prototype.mjs` returns `PASS` for the baseline and reports its machine scope |
| Question | One unresolved question and its scope are written in the baseline |
| Runnable | A normal command or direct HTML open path works from a clean start |
| Pages | Every page has a stable ID, route, purpose, and primary action |
| States | Required states are reachable and visible from a known starting point |
| Events | Primary interactions show feedback, resulting state, and recovery |
| Responsive | Mobile, tablet, laptop, and desktop behavior is captured or explicitly out of scope |
| Visual | Tokens, hierarchy, content constraints, components, and motion are recorded |
| Accessible | Keyboard, focus, names, labels, contrast, reflow, and touch evidence are reviewed |
| Evidence | Screenshots, commands, URLs, source versions, and observed dates are recorded |
| Approval | An owner approved a specific version or the unresolved decision is marked `PENDING` |
| Handoff | `next` points to one safe downstream route and no duplicate authority was created |

If a gate cannot run in the current environment, mark it `BLOCKED` or
`NOT_RUN`, include the exact command or missing prerequisite, and avoid calling
the prototype approved.

## Evolution and cleanup

The prototype is a primary source for the decision and a throwaway artifact for
implementation. Keep it versioned outside the production path when the answer
is settled. Fold the winning visual direction, validated state model, and
relevant tokens into the real implementation and its Feature Spec. Remove the
switcher and losing variants from production. Keep the baseline pointer so a
later review can find the original evidence.

Do not let a prototype become a second source of requirements. If a later
decision changes a page, create a new `prototypeVersion`, append a new approval
record, and update downstream artifacts through their own authority.

## Completion report

Report the prototype path or URL, `prototypeVersion`, question answered, page
and state coverage, visual and interaction contract path, viewport evidence,
review and approval result, unresolved questions, and the selected `next`
route. State every blocked or unrun gate and the command that would verify it.


## Target surfaces and global interaction inventory

A prototype that may be implemented for more than one client must declare all
four target profiles, even when some are explicitly out of scope:

- `pc`
- `mobile-web`
- `wechat-mini-program`
- `dingtalk-mini-program`

Each profile records `in-scope`, `planned`, or `out-of-scope`, its viewport
classes, capabilities, and restrictions. Mini-program profiles must state the
page-stack navigation model, the absence of arbitrary Web DOM/history assumptions,
platform API and permission differences, safe-area behavior, and the fallback
when a capability is unavailable. A Web Playwright result never proves a
WeChat or DingTalk host result.

The same `PAGE/STATE/EVENT` contract is shared across profiles. A profile may
adapt layout, navigation, storage, focus, sharing, upload, and platform APIs,
but it must not silently invent a different user journey. Platform variants are
recorded in the UI fidelity contract and are reviewed with the same state and
event matrix.

Every prototype must declare an overlay catalog covering:

- `modal`
- `dialog`
- `drawer`
- `popover`
- `toast`
- `confirm`
- `alert`
- `global-error`

Each entry records its stable `OVERLAY-*` ID, trigger, visible state,
dismissal and recovery path, focus or return behavior, token source, and
profile-specific rendering. A family may be marked `not-used`, but it must
be declared explicitly. The catalog includes the application shell and global
error surface, not only the current page.

The product UI uses the project's styled overlay host and platform adapter.
Browser `alert()`, `confirm()`, and `prompt()` are forbidden in prototypes
and production implementation. Native mini-program feedback APIs require an
explicit platform exception and must not become the default product dialog,
confirmation, or error treatment.

## Explanation Diagram Boundary

An `aib.visualization/v1` explanation artifact may provide an accepted user path, state model, or event relationship to this skill. It is an input hint and traceability pointer, not a prototype approval or a replacement for the prototype contract. Promote only the validated `prototypeVersion` and its own state/event/responsive/accessibility evidence. Use the existing Visual Companion when the user must interactively compare visual directions; inline Mermaid/SVG alone never implies that approval.
