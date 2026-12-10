# `dev-blueprint` source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This record explains which upstream material informed the native AIB skill and
what was retained, changed, or retired. It records source retrieval on
2026-11-21. The skill contains adapted guidance and contracts, not copied
upstream text.
## Sources read

| Source and exact path | Pinned version | License | Read date | What was extracted |
| --- | --- | --- | --- | --- |
| [AIB ADR-0006](https://github.com/ripotala2024/lingmiao-marketplace/blob/b0e6418f24eff06ae2789cf60d119c67cff48edb/docs/decisions/0006-aib-native-prototype-driven-workflow.md), `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | `ripotala2024/lingmiao-marketplace` commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Repository license was not exposed by the fetched tree. This is an internal decision record, not redistributed source code. | 2026-11-21 | The discovery chain, four blueprint outputs, prototype contract, progressive routing, source traceability, and boundaries between planning and implementation. |
| [BMAD product brief template](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-agent-analyst/assets/template-brief.md), `skills/method/bmad-agent-analyst/assets/template-brief.md` | `bmad-code-org/BMAD-METHOD` commit `e435a22574fe55722841086e5566420178b98df3` on `main` | MIT, BMad Code, LLC 2025. License and trademark notice were read from [`LICENSE`](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/LICENSE). | 2026-11-21 | Brief purpose, evidence-first problem and differentiation, named audience, measurable success, tight scope, and a short executive summary. |
| [BMAD PRD template](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-agent-pm/assets/template-prd.md), `skills/method/bmad-agent-pm/assets/template-prd.md` | Same BMAD commit `e435a22574fe55722841086e5566420178b98df3` | MIT | 2026-11-21 | Capability-level requirements, named user journeys, glossary, rules, non-goals, MVP scope, success metrics, constraints, risks, integrations, and open questions. |
| [BMAD requirements planning](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/docs/plan/define-requirements-and-a-specification.md), `docs/plan/define-requirements-and-a-specification.md` | Same BMAD commit | MIT | 2026-11-21 | The separation between a brief, a PRD, architecture, and story-level work. The PRD answers what and why while architecture answers how. |
| [BMAD organization planning](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/docs/plan/plan-inside-an-organization.md), `docs/plan/plan-inside-an-organization.md` | Same BMAD commit | MIT | 2026-11-21 | One owned PRD as the product authority, with downstream UX, architecture, and delivery artifacts deriving from it without reinterpretation. |
| [BMAD UX and architecture planning](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/docs/plan/design-ux-and-architecture.md), `docs/plan/design-ux-and-architecture.md` | Same BMAD commit | MIT | 2026-11-21 | The coordination test for architecture, the distinction between UX and architecture, and the prototype/design boundary. |
| [BMAD architecture skill](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-architecture/SKILL.md), `skills/method/bmad-architecture/SKILL.md` | Same BMAD commit | MIT | 2026-11-21 | Architecture as a short consistency contract. Decision inclusion test, stable decision IDs, inherited constraints, deferred items, coaching and fast paths, brownfield investigation, and reviewer reconciliation. |
| [BMAD research guidance](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/docs/plan/research-a-decision.md), `docs/plan/research-a-decision.md` | Same BMAD commit | MIT | 2026-11-21 | Cited decision-grade research, primary sources, freshness, research notes that a brief or PRD can consume, and codebase research tied to a commit. |
| [Matt Pocock research skill](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/research/SKILL.md), `skills/engineering/research/SKILL.md` | `mattpocock/skills` commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823` on `main` | MIT, Matt Pocock 2026. License was read from [`LICENSE`](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/LICENSE). | 2026-11-21 | High-trust primary-source research, fresh background work, one cited Markdown result, and source-following for every claim. |
| [Matt Pocock domain modeling skill](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/domain-modeling/SKILL.md), `skills/engineering/domain-modeling/SKILL.md` | Same Matt Pocock commit | MIT | 2026-11-21 | Challenge overloaded terms, use concrete edge-case scenarios, cross-check claims against code, update a glossary inline, and offer ADRs only for hard-to-reverse, surprising trade-offs. |
| [Matt Pocock glossary format](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/domain-modeling/GLOSSARY-FORMAT.md), `skills/engineering/domain-modeling/GLOSSARY-FORMAT.md` | Same Matt Pocock commit | MIT | 2026-11-21 | Canonical term definitions with `_Avoid_` synonyms, tight domain-only definitions, lazy file creation, and multi-context glossary mapping. |
| [Matt Pocock ADR format](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/domain-modeling/ADR-FORMAT.md), `skills/engineering/domain-modeling/ADR-FORMAT.md` | Same Matt Pocock commit | MIT | 2026-11-21 | Small decision records, sequential IDs, optional context and consequences, and the three-part ADR threshold. |
| [Matt Pocock package metadata](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/.claude-plugin/plugin.json), `.claude-plugin/plugin.json` | Package version `1.3.2`, commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | MIT | 2026-11-21 | Confirmed the source package identity and MIT license metadata. |

## Capability disposition

### Absorbed

- **Brief discipline from BMAD.** Start from observed problems and evidence,
  name a real primary user, make differentiation explicit, quantify success
  where possible, and keep the first version bounded.
- **PRD discipline from BMAD.** Keep the PRD as the canonical what-and-why
  document. Use named journeys, stable requirement IDs, a glossary, rules,
  non-goals, metrics, constraints, risks, integrations, and open questions.
- **Architecture spine from BMAD.** Record cross-capability invariants,
  dependency and boundary rules, state mutation, shared-data ownership,
  deployment constraints, and stable decision IDs. Use the incompatible-choice
  test before adding a decision. Preserve `Deferred` and inherited constraints.
- **Research discipline from BMAD and Matt Pocock.** Follow claims to primary
  sources, pin the source commit or version, record freshness, and leave one
  cited evidence artifact that later documents can consume.
- **Domain modeling from Matt Pocock.** Read the existing glossary and ADRs,
  challenge overloaded terms, test relationships with concrete scenarios,
  check claims against code, keep glossary definitions free of implementation
  details, and use `_Avoid_` synonyms.
- **Prototype boundary from ADR-0006 and BMAD UX guidance.** Treat the
  approved prototype version as the visual and interaction contract, while
  putting business rules, permissions, exceptions, interfaces, and
  non-functional requirements in the PRD and architecture.

### Adapted for AIB

- The separate brief, PRD, feature map, and architecture flows are composed
  into one `dev-blueprint` run with a single traceable handoff to `dev-mvp`.
- The output filenames are intentionally normalized to
  `product-brief.md`, `prd.md`, `feature-map.md`, and `architecture.md` inside
  the AIB blueprint workspace. Existing repository naming conventions still
  win, and the source names (`brief-<slug>.md`, `prd-<slug>.md`, and
  `architecture-<slug>.md`) are recorded in the source pointers when they are
  used.
- AIB uses `UJ-N`, `FR-N`, `RULE-N`, `SM-N`, `OQ-N`, `FEAT-N`, and `AD-N` IDs so
  the four artifacts can cross-reference one another without a second spec or
  task system.
- The feature map is an AIB contract that makes capability topology,
  prototype states, domain terms, owned data, dependency edges, and later
  verification evidence explicit. BMAD does not provide this exact artifact.
- BMAD's coaching and fast paths become AIB progressive interaction. Facts are
  resolved from files and tools first. One focused question is used for an
  unresolved frontier, and `AskUserQuestion` is reserved for high-risk,
  irreversible, or explicit user choices. Assumptions remain labelled.
- BMAD memlog and configuration scripts are represented by the lightweight
  `.aib-runtime/blueprint/<slug>/memlog.md` contract. AIB records pointers and status while Plane /
  Agent-OS own formal work state and Octop Memory owns long-term experience.
- The architecture output carries the ADR-0006 `dev-mvp` baseline forward for
  greenfield and hybrid work when no stronger constraint exists. That includes
  a modular monolith, hexagonal boundaries, module-owned persistence,
  tenant-scoped authorization, versioned REST, stable health and error
  contracts, and a first authenticated tenant-scoped write/read loop. Gateway,
  distributed messaging, gRPC, and BFF choices remain evidence-gated
  `Deferred` items.
- Brownfield work records the inspected source commit and current behavior.
  Greenfield work records only confirmed constraints and keeps undecided
  technology as a seed or open question.
- Domain terms are updated in the repository's existing glossary convention.
  AIB does not force the older `CONTEXT.md` name when a project uses
  `GLOSSARY.md` or `GLOSSARY-MAP.md`.
- Source references and prototype approval evidence are returned as pointers,
  so downstream skills can load the original artifacts instead of receiving a
  copied conversation.

### Retired or deliberately not adopted

- **BMAD agent roster and handoffs.** AIB has native `dev-*` skills and a
  lightweight router. It does not dispatch Mary, John, Winston, Sofia, or
  other persona agents as workflow authorities.
- **BMAD setup and path-specific scripts.** `_bmad` configuration, `uv run`
  memlog commands, BMad output folders, and BMad-specific menus are not
  runtime dependencies of this skill.
- **BMAD story breakdown, ticket board, and implementation flow.** The
  blueprint ends before `dev-tasks`, `dev-build`, and formal task tracking. It
  does not emit stories, a Task DAG, or a second issue state machine.
- **BMAD's separate UX spine pair.** `dev-prototype` owns the approved visual
  and interaction baseline. The blueprint records the version and its
  constraints rather than generating duplicate `DESIGN.md` and
  `EXPERIENCE.md` documents.
- **Standalone Deep Recon modes and approvals.** AIB consumes research from
  `dev-discover` or a cited source file. It retains evidence and freshness but
  does not recreate a separate Draft, Process, or Run workflow here.
- **Matt Pocock issue-tracker branches, labels, and plugin invocation.** AIB
  records source and evidence pointers in the blueprint workspace and leaves
  formal status to Plane / Agent-OS.
- **Matt Pocock's implementation-oriented companion skills.** TDD,
  codebase-design, implementation, review, and ticket skills remain outside
  this product-planning stage.

## Verification

### Source verification

- Fetched the ADR, BMAD brief and PRD templates, BMAD planning and architecture
  guidance, BMAD license, Matt Pocock research and domain-modeling skills,
  glossary and ADR formats, package metadata, and MIT license at the pinned
  commits listed above.
- Compared the drafted contract against ADR-0006's four required outputs and
  the stated handoff to `dev-mvp`.
- Confirmed every borrowed capability is paraphrased and marked as absorbed,
  adapted, or retired in this record. No upstream file is copied into the
  staged skill.

### Skill verification

Static review and dry-run checks completed on 2026-11-21:

- frontmatter contains `name`, `description`, `license`, and output metadata
- required sections cover activation, inputs, domain modeling, four outputs,
  output contract, reconciliation, and handoff
- output names match `product-brief.md`, `prd.md`, `feature-map.md`, and
  `architecture.md`
- stable IDs and traceability checks are stated for journeys, requirements,
  features, metrics, questions, and architecture decisions
- assumptions, unknowns, source commits, prototype versions, and verification
  evidence remain explicit
- no registry, route table, hook, user rule, or third-party source file was
  edited

Host installation and live invocation were not available in the staging
workspace. The next integration pass should run the repository's native skill
lint and one dry run with a product brief, PRD, feature map, and architecture
set, then verify that a conflicting glossary term is surfaced and that
unresolved assumptions remain labelled.

## 2026-11-25 blueprint-set contract implementation update

- Added `skills/dev-blueprint/scripts/validate-blueprint-set.mjs`, a read-only checker for the four linked durable artifacts: product brief, PRD, feature map, and architecture.
- The checker validates bounded file reads, stable and unique `UJ-N`, `FR-N`, `RULE-N`, `SM-N`, `OQ-N`, `FEAT-N`, and `AD-N` declarations, FR-to-journey or explicit product-constraint links, FEAT-to-FR/UJ links, and optional PAGE/STATE/EVENT references against a supplied prototype baseline.
- Added `tests/aib-core/blueprint-set-contract.test.mjs` for complete sets, duplicate/unlinked IDs, prototype references, missing files, split input paths, and read-only CLI behavior.
- The `dev-blueprint` route now registers both the architecture mechanics validator and the four-artifact set validator. The set validator reports `validationScope: blueprint-set-mechanics` and `hostVerification: NOT_RUN`; semantic quality, current technology fit, independent review, and user approval remain separate gates.

## 2026-11-22 executable capability audit

- The actual pinned BMAD architecture `scripts/lint_spine.py` and `references/reviewer-gate.md` were read, beyond the Skill summary. `skills/dev-blueprint/scripts/validate-blueprint.mjs` replaces the upstream workspace/Python gate with a read-only native Node gate for placeholders, stable/unique/ascending AD IDs, required fields/status, and explicit Stack versions. Positive/negative behavior tests are in `tests/aib-core/blueprint-contract.test.mjs`.
- Mechanical PASS is `architecture-mechanics`, not proof that Rules are enforceable, requirements are complete, technologies are current, or the user approved a decision. An explicitly bounded fresh-context reviewer covers that semantic boundary; unavailable independent execution remains `NOT_RUN`.
- `.aib-runtime/blueprint/<slug>/memlog.md` is an Agent-managed process note, not a second requirements store or a deterministic replay engine. The four durable blueprint artifacts remain native project documents. BMad persona/setup/ticket/HTML-opening runtime remains retired.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["brief-and-prd","architecture-invariants","architecture-mechanical-lint","independent-architecture-review","feature-traceability-map","domain-and-adr-threshold","blueprint-working-memory","retired-planning-runtime","blueprint-set-contract"] -->
<!-- aib-source-ids: ["src-5e626b82ac8f51c9","src-6507b05b9498c052","src-7eb1b4cf771cf7d5","src-6b766ded0aaa90f1","src-290818b0fa89623c","src-30d9947228d6ca16"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `brief-and-prd` | adopted | agent-workflow | NOT_RUN |
| `architecture-invariants` | adapted | agent-workflow | NOT_RUN |
| `architecture-mechanical-lint` | replaced | runtime | NOT_RUN |
| `independent-architecture-review` | adapted | agent-workflow | NOT_RUN |
| `feature-traceability-map` | adapted | agent-workflow | NOT_RUN |
| `domain-and-adr-threshold` | adopted | agent-workflow | NOT_RUN |
| `blueprint-working-memory` | replaced | agent-workflow | NOT_RUN |
| `retired-planning-runtime` | retired | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-agent-analyst/assets/template-brief.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-agent-analyst/assets/template-brief.md) @ `e435a22574fe55722841086e5566420178b98df3` | `a230ca1f40dda4d4501fc8d36012388616369e79` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-agent-pm/assets/template-prd.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-agent-pm/assets/template-prd.md) @ `e435a22574fe55722841086e5566420178b98df3` | `6cea0e7fc05e8290c7f94b6fd0d771afc8f51d92` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-architecture/SKILL.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-architecture/SKILL.md) @ `e435a22574fe55722841086e5566420178b98df3` | `394251cd938ba20d23706ff5d51dc9bd2e7984bf` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-architecture/scripts/lint_spine.py](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-architecture/scripts/lint_spine.py) @ `e435a22574fe55722841086e5566420178b98df3` | `382dbcbdc596b4b4230ee479affddb44458f2e17` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-architecture/references/reviewer-gate.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-architecture/references/reviewer-gate.md) @ `e435a22574fe55722841086e5566420178b98df3` | `71551481c4e2e62c6e84f33021dd7378d546afe6` |
| [mattpocock/skills / skills/engineering/domain-modeling/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/domain-modeling/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `a4438c6879c517d1a08e2b5fbca049b632688dfe` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->


## 2026-11-25 blueprint-set contract enhancement

- Added the versioned `blueprint-set/v1` manifest and a bounded read-only validator.
- The manifest preserves the four Markdown artifacts as the durable authority while recording provenance, stable blueprint identity, prototype presence, target profiles, Overlay IDs, status and the safe next route.
- The set validator now enforces declaration ownership, catches single-occurrence unknown references, checks UJ coverage and FEAT status/acceptance wording, reads the `blueprint-set/v1` manifest and cross-checks every artifact path plus any prototype baseline supplied by the caller.
- Create validation omits `--previous-root`; update validation supplies an explicit previous set so stable IDs are preserved or marked `[RETIRED]`. The manifest validator rejects nested unknown fields, unsupported target profiles, duplicate profiles and duplicate Overlay IDs in parity with the schema.
- Product semantics, technology fit, user approval, independent review and host execution remain separate gates.
