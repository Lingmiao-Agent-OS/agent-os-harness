# `dev-spec` source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This record documents the exact material read while creating the native AIB
`dev-spec` skill. The skill is a paraphrased contract and workflow. It does not
copy an upstream file, invoke an upstream runtime, or make any upstream package
a dependency.
## Retrieval record

- Retrieval date: 2026-11-21 UTC.
- Source retrieval: pinned repository snapshots and their complete files were
  read directly where available. Public repository metadata was checked for
  commit dates and root licenses. The AIB decision and contract references are
  internal project material and are recorded without guessing a license.
- Registry changes: none. No route table, registry, manifest, hook, installer,
  user rule, or third-party source file was edited.
- Native contract target: ADR-0006's feature-level contract, mirrored by the
  staged AIB feature schema and contract registry. The resulting artifact is
  one Feature Spec per `featureRef` with acceptance criteria in that same file.

## Exact sources read

| ID | Source and exact path | Commit or version and date | License | Read date | Material used |
| --- | --- | --- | --- | --- | --- |
| AIB-1 | Agent-OS ADR-0006, `docs/decisions/0006-aib-native-prototype-driven-workflow.md` in `ripotala2024/lingmiao-marketplace` | `b0e6418f24eff06ae2789cf60d119c67cff48edb`, committed 2026-11-21 06:56 UTC (15:56 UTC+9) | Root `LICENSE` was not exposed by the fetched tree. This is an internal decision record, so no license is inferred. | 2026-11-21 | Native AIB flow, one authoritative artifact per level, prototype as the visual and interaction contract, architecture as a separate boundary, progressive routing, source traceability, and source-pack disposition requirements. |
| AIB-2 | Native feature contract, `staging/core/config/aib-contracts.json` | Staged worktree snapshot, source commit unavailable in this task worktree | No separate license declaration in the staged tree | 2026-11-21 | Feature authority, required field names, `contractVersion`, and `docsImpact` enum. |
| AIB-3 | Native feature schema, `staging/core/contracts/feature/feature.schema.json` | Staged worktree snapshot, source commit unavailable in this task worktree | No separate license declaration in the staged tree | 2026-11-21 | Machine-checkable types and required fields for `featureRef`, `title`, `behavior`, `rules`, `states`, `permissions`, `exceptions`, `acceptance`, `docsImpact`, and `contractVersion`. |
| BMAD-1 | BMad requirements/spec law, `skills/method/bmad-agent-po/references/spec.md` in [BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD) | `e435a22574fe55722841086e5566420178b98df3`, HEAD committed 2026-11-12 04:41:46-07:00 | MIT, repository `LICENSE` at the same commit | 2026-11-21 | Requirements state WHAT plus proof, stable requirement IDs, explicit boundaries, done-when criteria, assumptions/open questions, source and companion traceability, and derivation from an authoritative source. |
| BMAD-2 | BMad coding-agent feature template, `skills/method/bmad-agent-pm/assets/template-agent-spec.md` in BMAD-METHOD | Same `e435a22574fe55722841086e5566420178b98df3` | MIT | 2026-11-21 | Problem, independent user stories, edge cases, requirements, entities, measurable success, out-of-scope, assumptions, implementation context, blocking questions, and Given/When/Then proof per story. |
| BMAD-3 | BMad planning boundary, `docs/plan/define-requirements-and-a-specification.md` in BMAD-METHOD | Same `e435a22574fe55722841086e5566420178b98df3` | MIT | 2026-11-21 | Separation between PRD, ticket requirements, and feature-level specification, plus implementation handoff and requirement ownership. |
| BMAD-4 | BMad story and acceptance mapping, `docs/plan/break-work-into-stories-and-track-it.md` in BMAD-METHOD | Same `e435a22574fe55722841086e5566420178b98df3` | MIT | 2026-11-21 | Requirement-to-story traceability and the rule that downstream work cites the source contract instead of reinterpreting it. |
| BMAD-5 | BMad architecture boundary, `skills/method/bmad-architecture/SKILL.md` in BMAD-METHOD | Same `e435a22574fe55722841086e5566420178b98df3` | MIT | 2026-11-21 | Architecture as a short consistency contract, invariant-first decisions, explicit deferred items, and keeping stack/tree/data shape out of feature requirements. |
| BMAD-6 | BMad UX/architecture coordination, `docs/plan/design-ux-and-architecture.md` in BMAD-METHOD | Same `e435a22574fe55722841086e5566420178b98df3` | MIT | 2026-11-21 | Prototype/design boundary and the separation of interaction decisions from durable architecture decisions. |
| SP-1 | Superpowers brainstorming, `skills/brainstorming/SKILL.md` in [obra/superpowers](https://github.com/obra/superpowers) | `22f0b463e7a5e579904dd6211a520321035526f7`, release v7.0.2, committed 2026-11-03 | MIT, repository `LICENSE` at the same commit | 2026-11-21 | Read context before asking, challenge assumptions, consider alternatives, expose edge cases and anti-goals, play back the design, self-review for ambiguity/scope, and require an approved design before implementation handoff. |
| SP-2 | Superpowers plan handoff, `skills/writing-plans/SKILL.md` in obra/superpowers | Same `22f0b463e7a5e579904dd6211a520321035526f7` | MIT | 2026-11-21 | Passing a reviewed design into a right-sized implementation plan with explicit files, interfaces, tests, dependencies, and review focus. |
| MP-1 | Matt Pocock `grill-with-docs`, `skills/engineering/grill-with-docs/SKILL.md` in [mattpocock/skills](https://github.com/mattpocock/skills) | `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, committed 2026-11-19 13:34:58Z | MIT, repository `LICENSE` at the same commit | 2026-11-21 | Delegation to the grilling and domain-modeling disciplines so a plan is challenged while resolved terms and durable decisions are recorded. |
| MP-2 | Matt Pocock domain modeling, `skills/engineering/domain-modeling/SKILL.md` in mattpocock/skills | Same `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | MIT | 2026-11-21 | Challenge overloaded terms, propose canonical language and `_Avoid_` synonyms, pressure-test concrete scenarios, cross-check claims against code, and offer ADRs only for hard-to-reverse, surprising trade-offs. |
| MP-3 | Matt Pocock spec synthesis, `skills/engineering/to-spec/SKILL.md` in mattpocock/skills | Same `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | MIT | 2026-11-21 | Synthesis from repository context, glossary, ADRs, and test seams into a concise Problem/Solution, user stories, implementation and testing decisions, out-of-scope, and notes without prescribing file paths or code. |

## Capability disposition

### Absorbed

- **ADR-0006 authority and boundaries.** One native Feature Spec owns one
  feature's behavior and acceptance. The approved prototype remains the visual
  and interaction contract. The project architecture remains the source of
  cross-feature invariants. Formal task state remains outside the spec.
- **AIB contract fields.** The native file carries the required schema fields,
  stable IDs, `contractVersion: dev-spec/v1`, and one of the allowed
  `docsImpact` values.
- **BMAD requirements/spec law.** Requirements describe WHAT and how it will
  be proved. Stable IDs, explicit boundaries, done-when checks, assumptions,
  open questions, and source traceability are retained.
- **BMAD coding-agent spec shape.** Problem/outcome, independent stories,
  edge cases, requirements, entities, measurable success, non-goals, and
  Given/When/Then acceptance are represented in the Feature Spec.
- **BMAD architecture and UX separation.** The spec references architecture
  invariants and prototype states instead of redefining them.
- **Superpowers context and design review.** Existing files are read first,
  assumptions are surfaced, alternatives are considered when a real fork
  exists, and a self-review checks scope, contradictions, placeholders, and
  ambiguity before handoff.
- **Grill-with-docs/domain modeling.** Terms are challenged against the
  glossary, relationships are tested with concrete scenarios, code is used to
  check brownfield claims, and ADR candidates are raised only at the stated
  three-part threshold.
- **Matt spec synthesis.** The native skill produces a compact contract that
  names implementation and verification seams without prescribing a file tree
  or code shape.

### Adapted for AIB

- Separate BMAD requirements, agent-spec, and story artifacts are composed
  into one `feature-spec.md`, because ADR-0006 makes this the sole feature
  authority. `dev-tasks` cites it rather than regenerating acceptance.
- BMAD `R<n>` identifiers are adapted to the AIB fields and `B-N`, `R-N`,
  `S-N`, `P-N`, `E-N`, and `AC-N` IDs so behavior, rules, states, permissions,
  exceptions, and acceptance can be traced in one file.
- BMAD's memlog and ticket-tree runtime are not required. The native Feature
  Spec records source paths, versions, commits, assumptions, decisions, and
  evidence directly, while Plane / Agent-OS owns formal task state.
- Superpowers' context-first review, alternatives, edge-case sweep, and design
  approval are kept as a bounded native interaction. Its separate brainstorming
  and writing-plans routing is not invoked by default. `dev-tasks` is the
  native next route after approval.
- `grill-with-docs`'s delegated interview is adapted to one focused question at
  a time, with facts looked up before asking. The Feature Spec captures terms
  and decision blockers. Glossary and ADR writes remain with project-approved
  documentation and architecture owners.
- The domain-modeling scenario sweep is adapted to feature risk. Empty,
  permission, retry/conflict, deletion, and migration cases are included when
  relevant, with explicit not-applicable reasons when they are not.
- The spec synthesis discipline is adapted to preserve the prototype and
  architecture boundaries. Feature-specific implementation context may identify
  an existing seam, but it cannot choose a new framework, route topology,
  persistence model, service boundary, or deployment shape.
- `docsImpact` is a native AIB requirement. It is recalculated from the
  resulting feature and names affected documentation/API/operations/security
  surfaces and owners in the same authority file.

### Retired or deliberately not adopted

- **Old BMAD 11-phase routing and persona authority.** ADR-0006's native
  `dev-*` routes replace the legacy chain. BMAD runtime setup, scripts,
  templates-as-runtime, and persona handoffs are not dependencies.
- **Superpowers' standalone hard gate and skill invocation chain.** Native
  approval and reconciliation remain, but the feature skill does not call
  `superpowers:brainstorming` or `superpowers:writing-plans`, create a second
  design file, or require a worktree as a prerequisite.
- **Superpowers visual companion and HTML keepsake.** Prototype work belongs to
  `dev-prototype`, and a Feature Spec needs traceable references rather than a
  second visual artifact.
- **Matt's direct mutation of glossary/ADR files as an unconditional side
  effect.** AIB records canonical terms and ADR blockers in the Feature Spec
  and routes writes to `dev-doc` or `dev-blueprint` unless project authority or
  the user explicitly permits those writes.
- **Matt's automatic issue-tracker publication and `ready-for-agent` label.**
  AIB keeps one local Feature Spec and leaves formal work state to Plane /
  Agent-OS. The pinned upstream explicitly prohibits file-path/code prescriptions;
  that discipline is adopted, not an upstream feature being retired.
- **Duplicate acceptance lists, story files, ticket state, or generated code.**
  They would create competing authorities and violate ADR-0006's handoff.

## Verification performed

### Source verification

- Confirmed ADR-0006 commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`, its
  source path, and the unavailable-license condition recorded above.
- Confirmed BMAD commit `e435a22574fe55722841086e5566420178b98df3`, its
  2026-11-12 commit date, and MIT `LICENSE`. Read the complete requirements
  law, agent-spec template, story-planning, architecture, and UX/architecture
  source files listed above.
- Confirmed Superpowers commit
  `22f0b463e7a5e579904dd6211a520321035526f7`, its 2026-11-03 date, and MIT
  `LICENSE`. Read brainstorming and writing-plans instructions.
- Confirmed Matt Pocock commit
  `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, its 2026-11-19 date, and MIT
  `LICENSE`. Read grill-with-docs, domain-modeling, and to-spec instructions.
- Cross-checked the required field names and `docsImpact` enum against the
  staged AIB JSON contract and JSON schema. No upstream source was copied into
  the staged skill.

### Skill verification

Static review completed on 2026-11-21:

- `SKILL.md` frontmatter declares `name`, `description`, `license`, stage, and
  output metadata.
- The activation, input, domain pass, progressive interaction, contract,
  output, update, reconciliation, and handoff sections are present.
- The frontmatter contract names every AIB-required field and the exact
  `docsImpact` enum values.
- Acceptance criteria are defined as the sole in-file acceptance list, use
  stable `AC-N` IDs, link to contract IDs, and name evidence routes.
- Prototype and architecture boundaries are explicit, including blockers and
  owning handoffs.
- Create/update/validate behavior preserves one authority and stable IDs.
- The source record includes exact paths, commits, dates, licenses, absorbed,
  adapted, retired, and verification dispositions.
- No registry, route, hook, user rule, task state, or third-party source file
  was edited.

Host installation and live invocation are not available in this staging
workspace. The next integration pass should run the native skill lint and a
dry run that checks a Feature Spec against `staging/core/contracts/feature/feature.schema.json`,
then verifies that prototype and architecture conflicts remain blockers and
that `docsImpact` is preserved through the `dev-tasks` handoff.

## 2026-11-22 executable capability audit

- Re-reading the pinned Matt `to-spec` implementation confirmed it forbids file-by-file implementation prescription. That discipline is adopted. Its automatic issue-tracker publication and `ready-for-agent` handoff are replaced by the native dev-tasks/Plane authority; they are the retired behavior, not the WHAT/proof discipline.
- `contracts/feature/validate-feature.mjs` now provides the actual read-only Feature parser/schema gate, with positive/negative behavior tests in `tests/aib-core/feature-contract.test.mjs`. Machine-contract PASS is separate from semantic source/acceptance/prototype reconciliation and user approval.
- Agent-level spec synthesis, historic ID preservation across approved versions, and actual Claude Code/Codex/Cursor acceptance remain unverified by host sessions (`NOT_RUN`). The Skill does not revive the standalone Superpowers/BMad planning chain or create a second acceptance/task source.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["what-and-proof-spec","feature-validation-gate","boundary-and-source-reconciliation","stable-update-and-single-authority","issue-publication-handoff","retired-upstream-planning-chain"] -->
<!-- aib-source-ids: ["src-b179c6cd1d030fcc","src-e73ef16dd27383ff","src-cf47833b8826bfae","src-7eb1b4cf771cf7d5","src-a7071e1dac796a70","src-283a940905c5822c","src-738a9724e44f3b16","src-30d9947228d6ca16","src-7ac6e0a77a81cd59"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `what-and-proof-spec` | adapted | agent-workflow | NOT_RUN |
| `feature-validation-gate` | adapted | runtime | NOT_RUN |
| `boundary-and-source-reconciliation` | adapted | agent-workflow | NOT_RUN |
| `stable-update-and-single-authority` | adopted | agent-workflow | NOT_RUN |
| `issue-publication-handoff` | replaced | agent-workflow | NOT_RUN |
| `retired-upstream-planning-chain` | retired | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [mattpocock/skills / skills/engineering/to-spec/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/to-spec/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `3f52599ae2a4347aee5a07432c2707518e691a7f` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-agent-pm/assets/template-agent-spec.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-agent-pm/assets/template-agent-spec.md) @ `e435a22574fe55722841086e5566420178b98df3` | `daea0bfe91b9da518d3a6772823924b29285457b` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-agent-po/references/spec.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-agent-po/references/spec.md) @ `e435a22574fe55722841086e5566420178b98df3` | `6ba8230232b24a79536e59c8ce7f1681b90fb141` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-architecture/SKILL.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-architecture/SKILL.md) @ `e435a22574fe55722841086e5566420178b98df3` | `394251cd938ba20d23706ff5d51dc9bd2e7984bf` |
| [obra/superpowers / skills/writing-plans/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/writing-plans/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `4cf0275d88d67aa4ef09f4bbca9970ed6ff74a00` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->


## 2026-11-25 clarification and Spec association increment

Re-read fixed upstream Requirements, agent-spec, Superpowers brainstorming/writing-plans, Matt to-spec and domain-modeling. Supplementary fixed sources for explicit decision frontier and independent review:

- [mattpocock/skills / skills/productivity/grilling/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/productivity/grilling/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, blob `d2f09a18e6a6c65c55f1271ba08dfeaf06f0bed3`; MIT (as previously recorded).
- [mattpocock/skills / skills/engineering/grill-with-docs/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/grill-with-docs/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, blob `62b9efb6f991d1b229adee7506962f13ced0c499`; MIT (as previously recorded).
- [mattpocock/skills / skills/engineering/domain-modeling/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/domain-modeling/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, blob `a4438c6879c517d1a08e2b5fbca049b632688dfe`; MIT (as previously recorded).
- [bmad-code-org/BMAD-METHOD / skills/core-tools/bmad-advanced-elicitation/SKILL.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/core-tools/bmad-advanced-elicitation/SKILL.md) @ `e435a22574fe55722841086e5566420178b98df3`, blob `83b023b690f9db9d5bf33e6abed72774e696383a`; MIT (as previously recorded).

Adopted evidence-first, dependency-ordered minimal clarification, cold review and highest observable test seams. Adapted load-bearing source coverage and stable updates to one v1 Markdown Spec with explicit link metadata, exact source bindings, UI design scope digest, retained retired IDs and content-bound downstream DAG/evidence/Review. Reuse the existing Feature/set/DAG/evidence/delivery validators; no BMAD memlog, second spec, issue publication, persona runtime or new task authority. The route fixture and `tests/aib-core/feature-spec-links.test.mjs` cover machine/association mechanics; source importance, semantic completeness, approved decisions, actual host interactions, recovery and implementation remain NOT_RUN until separately exercised. Candidate CI evidence is not inferred from test files.
