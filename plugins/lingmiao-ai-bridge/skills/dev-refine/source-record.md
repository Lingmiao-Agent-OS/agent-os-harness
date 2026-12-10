# `dev-refine` source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This record documents the upstream material read while creating the native
`dev-refine` skill. It records adapted guidance and contracts. It does not
copy upstream files into a target repository or create a second runtime.
## Retrieval record

- Retrieval date: 2026-11-21 UTC.
- Retrieval method: shallow Git clones of the public repositories followed by
  complete reads of every file listed below. Commit IDs, commit dates, blob
  IDs, and root license text were verified locally with Git.
- Registry changes: none. No route registry, manifest, installer, hook, or
  shared configuration file was edited for this source pack.
- Target contract: Agent-OS ADR-0006 and the workspace Feature schema. The
  ADR source repository could not be cloned anonymously at retrieval time, so
  its commit and blob identifiers are recorded from the existing staged source
  record without guessing a license.

## Exact sources

| ID | Repository and exact source path | Fixed version and source date | License | Read date | Material used |
| --- | --- | --- | --- | --- | --- |
| AIB-1 | `ripotala2024/lingmiao-marketplace`, `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`, file blob `10f90ff88cdf99cae777e3718319cdf60acb4c61` | `license: not found` at this ref. This is an internal decision record and no source text was redistributed. | 2026-11-21 | Native AIB route boundaries, traceable source packs, one contract per Feature, and separation of refinement from specification, tasking, implementation, verification, and docs. |
| AIB-2 | Current staged contract, `staging/core/contracts/feature/feature.schema.json` | workspace snapshot, no Git commit exposed | project license not exposed in this workspace | 2026-11-21 | Required Feature fields and the single `docsImpact` enum. The schema is a target contract, not third-party source. |
| BMAD-1 | `bmad-code-org/BMAD-METHOD`, `docs/plan/define-requirements-and-a-specification.md` | commit `e435a22574fe55722841086e5566420178b98df3`, commit date `2026-11-12T04:41:46-07:00`, file blob `7cd47536df970b7eb585fc83e8ecb2a8c1440675` | MIT, root `LICENSE` blob `557212d307dbed13aa72e8f158c9e4a626a3243a` | 2026-11-21 | Requirement altitude, stable ticket requirements, explicit boundaries and non-goals, and the distinction between product documents, requirements, architecture, and implementation. |
| BMAD-2 | `bmad-code-org/BMAD-METHOD`, `skills/core-tools/bmad-advanced-elicitation/SKILL.md` | same commit and date, file blob `83b023b690f9db9d5bf33e6abed72774e696383a` | MIT, same root license | 2026-11-21 | Cold-reader pressure tests, method-specific findings, proposed revisions that remain separate until accepted, and edge-case elicitation. |
| BMAD-3 | `bmad-code-org/BMAD-METHOD`, `skills/core-tools/bmad-facilitate/references/guidance-planning.md` | same commit and date, file blob `2665ce2cae5592fa03a9a2d01661e7b717bff553` | MIT, same root license | 2026-11-21 | Stable IDs, testable requirements, explicit assumptions, honest scope, and pushing detail to the level below. |
| BMAD-4 | `bmad-code-org/BMAD-METHOD`, `skills/core-tools/bmad-facilitate/references/rubric-planning.md` | same commit and date, file blob `01ec73df3f0c6c786b7fc1a55f0b227f7789affc` | MIT, same root license | 2026-11-21 | Decision-ready, earned, testable, honest-scope, and downstream-usable review checks. |
| SP-1 | `obra/superpowers`, `skills/brainstorming/SKILL.md` | commit `22f0b463e7a5e579904dd6211a520321035526f7`, commit date `2026-11-03T14:17:07-08:00`, file blob `9eb0edc7fedf26e1d3e2f3f223e5bcc5058aed6a` | MIT, root `LICENSE` blob `abf0390320aa14406af7a520b9b0739fdda9bf08` | 2026-11-21 | Read the project before asking, separate intent from implementation, pressure-test goals and non-goals, play back understanding, surface alternatives, and require an approved design before implementation. |
| MP-1 | `mattpocock/skills`, `skills/engineering/grill-with-docs/SKILL.md` | commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, commit date `2026-11-19T13:34:58Z`, file blob `62b9efb6f991d1b229adee7506962f13ced0c499` | MIT, root `LICENSE` blob `f1dd2c09108dde1a5f56097cee8461b3ea834499` | 2026-11-21 | The repository-bound interview boundary and its explicit dependency on grilling and domain modeling. |
| MP-2 | `mattpocock/skills`, `skills/productivity/grilling/SKILL.md` | same commit and date, file blob `d2f09a18e6a6c65c55f1271ba08dfeaf06f0bed3` | MIT, same root license | 2026-11-21 | Decision-tree frontier, facts resolved by tools, one round of dependent decisions at a time, recommendations with choices, and a shared-understanding completion gate. |
| MP-3 | `mattpocock/skills`, `skills/engineering/domain-modeling/SKILL.md` | same commit and date, file blob `a4438c6879c517d1a08e2b5fbca049b632688dfe` | MIT, same root license | 2026-11-21 | Challenge overloaded terms, stress-test relationships with concrete scenarios, cross-check claims against code, and distinguish glossary work from architecture decisions. |
| MP-4 | `mattpocock/skills`, `skills/engineering/domain-modeling/GLOSSARY-FORMAT.md` | same commit and date, file blob `9c0b4c7a2e8507c23cbb5e0baa66d81699321cc6` | MIT, same root license | 2026-11-21 | Canonical definitions, `_Avoid_` synonyms, domain-only vocabulary, and multi-context glossary mapping. |
| MP-5 | `mattpocock/skills`, `skills/engineering/domain-modeling/ADR-FORMAT.md` | same commit and date, file blob `d7e61f30a9fd8ca70d9ee68f019c2a9ebf2d13f7` | MIT, same root license | 2026-11-21 | The three-part ADR threshold, small decision records, alternatives, consequences, and sequential numbering. |

## Capability disposition

### Absorbed

- **AIB Feature contract and route boundary.** The skill emits behavior, rules,
  states, permissions, exceptions, acceptance, and `docsImpact` under
  `dev-refine/v1`. Refinement ends before Feature Spec, task, implementation,
  verification, and release work.
- **BMAD requirements discipline.** Stable IDs, testable statements,
  assumptions, non-goals, honest scope, and downstream pointers are required.
- **BMAD advanced elicitation.** A cold review pressure-tests a draft against
  edge cases and proposes changes before the boundary is marked ready.
- **Superpowers context-first design.** Existing files, code, tests, and
  decisions are read before questions. Goals, non-goals, alternatives, and
  user approval remain distinct from implementation choices.
- **Grilling frontier.** Facts are looked up by tools. A user is asked only
  about a decision whose answer changes the Feature boundary, with dependent
  questions held until their prerequisites settle.
- **Domain modeling.** Ambiguous terms are challenged, scenarios test the
  relationship, and observed code behavior is cross-checked before a rule is
  recorded.
- **Glossary and ADR thresholds.** Canonical terms and rejected synonyms are
  carried in the boundary. ADR impact is reserved for decisions that are hard
  to reverse, surprising without context, and the result of a real trade-off.

### Adapted

- **BMAD ticket and document outputs** become two AIB artifacts,
  `feature-boundary.md` and `docs-impact.md`, with a schema-compatible
  contract block. BMad personas, ticket trees, templates, and `_bmad` scripts
  are not required.
- **BMAD elicitation menus and review methods** become a focused Feature
  pressure pass over behavior, state, permission, exception, and acceptance
  sections. The AIB route asks one key question at the unresolved frontier and
  keeps formal task state outside the skill.
- **Superpowers approval gate** becomes a readiness status and handoff to
  `dev-spec`. The host may continue an explicitly approved user request, while
  implementation remains a downstream route.
- **Grilling rounds** become a compact evidence-first loop. The AIB decision
  tree's one-question limit wins when the question is required for routing or
  boundary safety. Concrete options and a recommendation are retained.
- **Domain modeling's inline glossary and ADR writes** become documented
  glossary or ADR impact. The default run does not mutate project-owned docs,
  and `dev-doc` owns an explicit documentation update.
- **Documentation impact** is normalized to the AIB schema's single enum. When
  several document classes apply, the highest category is canonical and the
  full set remains in `docs-impact.md`.

### Retired

- **BMAD personas, party mode, `_bmad` configuration, memlogs, ticket board,
  and engine dispatch.** They would create a second workflow state and are
  outside the native AIB contract.
- **Superpowers' mandatory `writing-plans` successor.** AIB has the explicit
  `dev-spec → dev-tasks` route and formal Plane or Agent-OS task authority.
- **Superpowers' browser visual companion and visual mockups.** Visual and
  interaction decisions belong to `dev-prototype`.
- **Matt Pocock's direct glossary and ADR mutations.** A refinement artifact
  records terms and impact while preserving project document ownership.
- **Any upstream implementation, test, scaffold, dependency, or commit
  action.** `dev-refine` has no code-writing or repository mutation contract.
- **Generic requirement padding, invented metrics, invented policy, and
  unresolved hand-waving such as "handle errors."** These fail the AIB
  evidence and exception contract.

## Verification performed

### Source verification

- Cloned each public repository at the pinned HEAD commit shown above.
- Confirmed commit IDs and ISO commit dates with
  `git show -s --format='%H%n%ad' --date=iso-strict`.
- Confirmed the exact source blobs with `git rev-parse HEAD:<path>`.
- Read the complete listed files, including the full Superpowers brainstorming
  skill, BMAD planning and elicitation guidance, Matt Pocock's grill and domain
  modeling files, and the glossary and ADR formats.
- Confirmed the three repositories publish MIT root license text at the pinned
  commits. The AIB decision record's license remains `not found` as recorded
  above.

### Skill verification

- Confirmed frontmatter declares `name`, `description`, `license`, stage,
  outputs, and `dev-refine/v1`.
- Confirmed the contract names every field required by
  `staging/core/contracts/feature/feature.schema.json` and restricts `docsImpact` to the
  seven schema values.
- Confirmed the workflow covers business behavior, rules, states, permissions,
  exceptions, acceptance, source traceability, domain terms, assumptions,
  handoff, and documentation impact.
- Confirmed state, permission, exception, and acceptance checks are explicit
  and include first-use or empty data, authorization, retries or conflicts,
  and destructive or migration cases when relevant.
- Confirmed absorbed, adapted, and retired guidance is named for every source
  family and that upstream runtimes and second task state are not required.
- Confirmed no registry, route table, hook, manifest, or user rule was edited.

Live host installation and invocation were not available in the staging
workspace. A later integration pass should run the native skill lint, validate
one generated contract against the Feature schema, and verify that an
ambiguous term and an unresolved permission produce a visible question or
`BLOCKED` handoff.

## 2026-11-22 executable capability audit

- `contracts/feature/validate-feature.mjs` now enforces the native Feature machine contract before handoff: supported contract version, nonempty required categories, stable/unique IDs, explicit reasons for inapplicable categories, and fail-closed JSON/fixed YAML-subset parsing. `tests/aib-core/feature-contract.test.mjs` contains positive and negative behavior evidence.
- Machine PASS does not prove semantic coverage, permission correctness, prototype agreement or approval. The Skill retains source inspection, progressive boundary questions, and explicitly bounded independent review for material/high-risk cases. Inline self-review is not labeled independent; real host reviewer/question behavior remains `NOT_RUN`.
- Full BMAD elicitation catalogs/persona rotations and an upstream requirements/task engine are intentionally not imported. Useful pressure-testing methods stay native Agent work, and durable document/task changes route through their approved AIB owners.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["behavior-boundary","domain-pressure-and-frontier","feature-machine-contract","cold-boundary-review","elicitation-catalog-and-personas","document-and-task-boundary"] -->
<!-- aib-source-ids: ["src-cf47833b8826bfae","src-e73ef16dd27383ff","src-283a940905c5822c","src-738a9724e44f3b16","src-30d9947228d6ca16","src-7ac6e0a77a81cd59"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `behavior-boundary` | adapted | agent-workflow | NOT_RUN |
| `domain-pressure-and-frontier` | adapted | agent-workflow | NOT_RUN |
| `feature-machine-contract` | adapted | runtime | NOT_RUN |
| `cold-boundary-review` | adapted | agent-workflow | NOT_RUN |
| `elicitation-catalog-and-personas` | not-applicable | agent-workflow | NOT_RUN |
| `document-and-task-boundary` | replaced | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-agent-po/references/spec.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-agent-po/references/spec.md) @ `e435a22574fe55722841086e5566420178b98df3` | `6ba8230232b24a79536e59c8ce7f1681b90fb141` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-agent-pm/assets/template-agent-spec.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-agent-pm/assets/template-agent-spec.md) @ `e435a22574fe55722841086e5566420178b98df3` | `daea0bfe91b9da518d3a6772823924b29285457b` |
| [mattpocock/skills / skills/productivity/grilling/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/productivity/grilling/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `d2f09a18e6a6c65c55f1271ba08dfeaf06f0bed3` |
| [mattpocock/skills / skills/engineering/grill-with-docs/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/grill-with-docs/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `62b9efb6f991d1b229adee7506962f13ced0c499` |
| [mattpocock/skills / skills/engineering/domain-modeling/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/domain-modeling/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `a4438c6879c517d1a08e2b5fbca049b632688dfe` |
| [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-advanced-elicitation/SKILL.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-advanced-elicitation/SKILL.md) @ `e435a22574fe55722841086e5566420178b98df3` | `83b023b690f9db9d5bf33e6abed72774e696383a` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->


## 2026-11-25 boundary-set contract implementation update

- Added `contracts/feature/validate-feature-set.mjs`, a read-only checker for the linked `feature-boundary.md` and `docs-impact.md` artifacts.
- The checker reuses the native Feature contract parser, checks matching `featureRef`, `contractVersion`, and `docsImpact`, requires documentation-impact owner/paths or a `none` rationale, and optionally checks the Feature Map and prototype `PAGE`/`STATE`/`EVENT` references.
- Added `tests/aib-core/feature-boundary-set-contract.test.mjs` for valid sets, impact/map/prototype drift, `none` rationale, missing files, explicit paths, read-only behavior, and non-leaking diagnostics.
- The `dev-refine` route now declares `create`, `update`, and `validate`, one-question interaction, stable-ID preservation, a read-only validator, and `dev-spec-or-dev-prototype` handoff.
- The set report uses `validationScope: feature-boundary-set-mechanics` and `hostVerification: NOT_RUN`; semantic completeness, prototype/architecture agreement, independent review, and user approval remain separate gates.

## 2026-11-25 clarification increment

Re-read the pinned Matt grilling, grill-with-docs, domain-modeling and BMAD advanced elicitation sources. Preserve one-question frontier, prerequisite order and cold review; adapt to quick/socratic/scenario/adversarial/research, the shared `../../protocols/requirement-clarification.md`, native-or-equivalent choices, opt-in visual companion, decision authority, source-qualified OQ IDs, recovery and convergence. No persona/catalog runtime; actual question and recovery behavior on Claude Code/Codex/Cursor remains NOT_RUN. Static route tests are not host verification.
