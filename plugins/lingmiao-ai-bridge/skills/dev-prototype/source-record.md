# `dev-prototype` source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This record documents the source material used to create the native AIB skill.
It is provenance for the skill, not a runtime dependency. The staged skill is
an adaptation and does not copy upstream source files into a target project.
## Retrieval record

- Retrieval date: 2026-11-21 UTC.
- Retrieval method: public GitHub repository archives and raw file reads at
  pinned commits, with commit dates checked from the public GitHub commit Atom
  feeds. Source licenses were read from each repository's `LICENSE` file.
- Registry changes: none. No route registry, manifest, hook, installer, or
  component configuration was edited for this source pack.
- Source policy: the AIB ADR and decision tree are project authority. Public
  prototype, TAS, and UUPM material supplies implementation patterns only.

## Exact sources

| ID | Source and exact paths | Pinned version and source date | License | Material read and use |
| --- | --- | --- | --- | --- |
| AIB-1 | [AIB native prototype-driven workflow](https://github.com/ripotala2024/lingmiao-marketplace/blob/b0e6418f24eff06ae2789cf60d119c67cff48edb/docs/decisions/0006-aib-native-prototype-driven-workflow.md), `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | `ripotala2024/lingmiao-marketplace` commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`, consulted 2026-11-21 | Repository license was not exposed by the fetched public tree. This internal decision record is cited as project authority and no source text is redistributed. | Discovery-to-prototype-to-blueprint-to-MVP chain, prototype baseline and visual-contract outputs, progressive routing, evidence pointers, and boundaries between prototype, planning, and implementation. |
| AIB-2 | AIB decision tree, `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` | Same AIB commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`, consulted 2026-11-21 | Same unavailable repository-license status as AIB-1. | Entry conditions, one focused question at the unresolved frontier, source traceability, and the `dev-prototype` route's inputs and outputs. |
| MP-1 | [Matt Pocock skills](https://github.com/mattpocock/skills), `skills/engineering/prototype/SKILL.md` | Commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, main commit date 2026-11-19 | MIT, repository `LICENSE`, copyright Matt Pocock 2026 | The prototype question-first rule, throwaway constraint, trivial run path, in-memory default, full-state visibility, primary-source capture, and logic/UI branch selection. |
| MP-2 | Same repository, `skills/engineering/prototype/LOGIC.md` | Commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, 2026-11-19 | MIT | Self-contained HTML logic demo, pure reducer or state machine, domain-language controls, free play, tabbed walkthroughs, awkward-case scenarios, and no framework or persistence. |
| MP-3 | Same repository, `skills/engineering/prototype/UI.md` | Commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, 2026-11-19 | MIT | Existing-route preference, `?variant=` URL contract, structurally different variants, development-only switcher, keyboard cycling, responsive host context, and promotion cleanup. |
| MP-4 | Same repository, `docs/engineering/prototype.md` | Commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, 2026-11-19 | MIT | Prototype as a primary source, one-sitting scope, answer capture, branch/context-pointer practice, completion signals, and downstream handoff. |
| MP-5 | Same repository, `scripts/check-frontmatter.mjs`, `.claude-plugin/plugin.json`, `package.json` | Commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, 2026-11-19 | MIT | Portable skill frontmatter and package metadata conventions. No script was copied into the native skill. |
| TAS-1 | [TAS](https://github.com/Voxos-ai-Inc/tas), `README.md` and `SETUP.md` | Commit `4888fac1a1159c0db592be7d55f07bc1bc431859`, main commit date 2026-03-02 | MIT, repository `LICENSE`, copyright Voxos.ai Inc. 2026 | Hypothesis → baseline → change → variant → verdict discipline, living/snapshot/scrap document roles, session and handoff framing, and the optional operational nature of TAS. |
| TAS-2 | Same repository, `skills/preview/SKILL.md` | Commit `4888fac1a1159c0db592be7d55f07bc1bc431859`, 2026-03-02 | MIT | A no-install localhost Markdown preview, live reread on refresh, clean rendered page, and background server pattern adapted as optional baseline-preview guidance. |
| TAS-3 | Same repository, `setup.sh`, `scripts/cc-budget.sh`, `hooks/utils.sh`, `hooks/task-check.sh`, `templates/CLAUDE.md` | Commit `4888fac1a1159c0db592be7d55f07bc1bc431859`, 2026-03-02 | MIT | Setup preflight, dry-run behavior, task and token accounting concepts, template document boundaries, and verification discipline. TAS hooks and scripts remain optional and are not installed by this skill. |
| UUPM-1 | [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), `.claude/skills/ui-ux-pro-max/SKILL.md` | Commit `2de1134dc4d1cfe112934611ae5803ae17a1bd7e`, main commit date 2026-11-19 | MIT, repository `LICENSE`, copyright Next Level Builder 2024 | UI/UX activation boundary, accessibility-first priority, touch and responsive requirements, query contract, retry and no-result behavior, design-system persistence, token export, and stack-aware guidance. |
| UUPM-2 | Same repository, `src/ui-ux-pro-max/scripts/search.py`, `core.py`, `design_system.py`, `reasoning_contract.py` | Commit `2de1134dc4d1cfe112934611ae5803ae17a1bd7e`, 2026-11-19 | MIT | Search and design-system command shape, explicit domains and stacks, persisted Master plus page overrides, safe no-overwrite behavior, design dials, semantic tokens, and reasoning provenance. |
| UUPM-3 | Same repository, `src/ui-ux-pro-max/data/ui-reasoning.csv`, `ux-guidelines.csv`, `styles.csv`, `colors.csv`, `typography.csv`, `motion.csv`, `icons.csv`, `app-interface.csv`, `data-provenance.json`, `skill.json`, `.claude-plugin/plugin.json` | Commit `2de1134dc4d1cfe112934611ae5803ae17a1bd7e`, 2026-11-19 | MIT for the repository and skill metadata. Dataset rows retain their listed upstream references. | Searchable catalog shape, data freshness and source keys, style/color/typography/motion/icon guidance, design-system release metadata, and optional installation metadata. The catalogs are not vendored into AIB. |
| UUPM-4 | Same repository, `docs/INSTALL.md`, `stack/docs/WORKFLOW.md`, `stack/scripts/design-audit.mjs` | Commit `2de1134dc4d1cfe112934611ae5803ae17a1bd7e`, 2026-11-19 | MIT | Installed script verification, plan → commit → build → see → review loop, browser screenshots, six viewport tiers, heuristic audit findings, and the rule to re-screenshot after fixes. |

## Capability disposition

### Absorbed

- **AIB prototype boundary.** The route produces a prototype baseline and a
  visual contract, records approval and evidence, and hands pointers to
  `dev-blueprint` or the next appropriate native route.
- **Question-first prototyping from Matt Pocock.** Every run states one visual
  or interaction question, picks a logic or UI shape, and keeps the artifact
  small, runnable, in memory, and clearly throwaway.
- **UI state and route patterns from Matt Pocock.** Existing-route hosting,
  shareable `?variant=` links, structurally different variants, logic demos
  with pure state modules, and full-state rendering become the prototype
  contract.
- **Evidence capture from Matt Pocock.** The answer stays in the real decision
  or implementation record. The prototype remains a versioned primary source
  outside the production path.
- **TAS hypothesis and preview discipline.** Baseline and variant evidence are
  comparable, Markdown baselines can be previewed without installation, and
  unrun checks are reported as unrun.
- **UUPM guidance and search discipline.** Accessibility, touch, responsive
  layout, visual tokens, explicit query domains, source freshness, no-result
  retries, Master-plus-overrides persistence, and stack-specific checks are
  available as optional guidance.

### Adapted for AIB

- The two upstream prototype branches become one AIB contract that covers
  high-fidelity pages, page states, responsive behavior, and interaction events
  while preserving the pure logic-demo option for state-model questions.
- Upstream issue trackers, branch conventions, and persona workflows become
  `prototypeVersion`, evidence pointers, approval records, and a `next` field.
- AIB stable IDs (`PAGE-N`, `STATE-N`, `EVENT-N`) and required baseline fields
  make visual decisions traceable into blueprint journeys and later feature
  work. AIB does not copy BMAD, TAS, or UUPM registries.
- UUPM search is an optional installed companion. The skill records query,
  release, output, and freshness but does not add UUPM files, Python data
  catalogs, npm packages, or hooks to the project.
- The upstream UI switcher is treated as development-only evidence. The
  contract explicitly removes it before a winning variant reaches production.
- UUPM's browser audit is a heuristic input. AIB requires observed screenshot
  evidence and human flow review alongside any automated result.

### Retired or deliberately not adopted

- **TAS global hooks, telemetry, token accounting, and setup changes.** They
  remain optional operational tooling. `dev-prototype` does not install hooks,
  modify user settings, create global memory links, or duplicate formal task
  state.
- **TAS's `/attention`, `/pentest`, `/brainstorm`, and unrelated slash skills.**
  Their concerns belong to other routes and are not prototype authority.
- **UUPM's full data catalogs and CLI installer.** AIB records the selected
  recommendation and provenance instead of vendoring a large catalog or
  requiring an installer.
- **UUPM's production UI implementation and design-review subagent.** AIB uses
  the guidance and audit shape for review evidence, then hands production work
  to `dev-blueprint`, `dev-refine`, `dev-spec`, and `dev-build`.
- **Matt Pocock's issue tracker, ticket map, named agent roster, and handoff
  command.** Plane / Agent-OS owns formal work state and AIB owns only the
  baseline and evidence pointers.
- **A prototype as a full application or sales demo.** The source contract
  limits scope to one decision and does not promote throwaway code directly.

## Verification

### Source verification

- Retrieved and read the pinned AIB ADR and decision-tree paths recorded in
  AIB-1 and AIB-2, the four Matt Pocock prototype files and frontmatter checker,
  TAS README, setup, preview skill, script, hook, and template files, and the
  UUPM skill, scripts, data provenance, metadata, install, workflow, and audit
  files listed above.
- Confirmed the three public repositories expose MIT license text at the
  pinned source revisions. The AIB repository license was not exposed and is
  not inferred.
- Confirmed commit SHAs and dates through the public GitHub commit feeds. No
  upstream file was copied into `staging/skills/dev-prototype`.

### Skill verification

Static checks completed on 2026-11-21:

- frontmatter includes `name`, `description`, `license`, stage metadata, and
  the `dev-prototype/v1` contract identifier
- output names match `prototype-baseline` and `visual-contract` in the route
  registry
- inputs, page IDs, state IDs, event IDs, responsive evidence, visual tokens,
  approval status, source versions, and handoff routes are explicit
- existing-route and new-route UI shapes, `?variant=` switching, logic-demo
  pure state separation, and prototype cleanup are covered
- every required state and review gate includes observable evidence or an
  explicit `BLOCKED`, `NOT_RUN`, `[UNKNOWN]`, `[ASSUMPTION]`, or `PENDING`
  status
- TAS and UUPM are optional and no registry, route table, hook, installer,
  external script, or third-party catalog was edited

Host skill installation and a live prototype invocation were not available in
the staging workspace. The next integration pass should run the native skill
lint, exercise a static HTML logic demo and an existing-route `?variant=`
prototype, capture the required viewport screenshots, and confirm that an
unapproved or missing state remains `PENDING` rather than being promoted.

## 2026-11-22 executable capability audit

- The prototype logic/UI branches, existing-route variants, in-memory model, capture/cleanup discipline and high-fidelity AIB visual contract are Agent workflows. Structural contract tests locate those instructions; they do not prove a generated prototype works or that a real host approved it.
- The pinned UUPM `search.py`, `core.py`, `design_system.py`, `reasoning_contract.py`, and `stack/scripts/design-audit.mjs` were inspected as executable sources. AIB presently carries the query/fallback/persistence boundaries as optional provider guidance. It has not absorbed the searchable catalog engine, token export/dials, full viewport audit runtime or an installed-and-verified provider lifecycle: these remain `missing` (P2).
- TAS hypothesis/baseline/variant/verdict and preview methods are adapted. TAS task/token accounting and setup hooks are not part of this native prototype artifact contract and would duplicate the approved host/Plane authority if made mandatory.
- Claude Code, Codex and Cursor prototype generation, visual rendering and user approval acceptance remain `NOT_RUN`; no provider being named or registered is counted as runtime evidence.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["question-first-and-logic-prototype","existing-route-ui-variants","approved-visual-contract","design-guidance-query-contract","uupm-executable-catalog-and-audits","experiment-verdict-and-preview","cleanup-and-handoff","tas-accounting-hooks","ui-fidelity-target-surfaces-and-overlays"] -->
<!-- aib-source-ids: ["src-3ae139b814b4f109","src-d500f02ff50be02d","src-91479b89139f4033","src-d82928be5a21aef6","src-8fc63c83919c7bfb","src-1dcd696e9e0d6c95","src-34b0c45759a6cebc","src-fb48bc2f06796f9c","src-577bfd184768d4b6","src-630e8fd9899d6764","src-6d153a4cefb6fe7f","src-96f04cfb91ae06e6"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `question-first-and-logic-prototype` | adopted | agent-workflow | NOT_RUN |
| `existing-route-ui-variants` | adopted | agent-workflow | NOT_RUN |
| `approved-visual-contract` | adapted | agent-workflow | NOT_RUN |
| `design-guidance-query-contract` | adapted | provider-boundary | NOT_RUN |
| `uupm-executable-catalog-and-audits` | missing | provider-boundary | NOT_RUN |
| `experiment-verdict-and-preview` | adapted | agent-workflow | NOT_RUN |
| `cleanup-and-handoff` | adopted | agent-workflow | NOT_RUN |
| `tas-accounting-hooks` | not-applicable | provider-boundary | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [mattpocock/skills / skills/engineering/prototype/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/prototype/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `a0044501fe0d385b4d8575b610188ede9b236ccf` |
| [mattpocock/skills / skills/engineering/prototype/LOGIC.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/prototype/LOGIC.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `32be86a0a5d9928db84b3988e55f9debe476ab40` |
| [mattpocock/skills / skills/engineering/prototype/UI.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/prototype/UI.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `3977951663490882c2632b40695d9f59a2fe2408` |
| [nextlevelbuilder/ui-ux-pro-max-skill / .claude/skills/ui-ux-pro-max/SKILL.md](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/2de1134dc4d1cfe112934611ae5803ae17a1bd7e/.claude/skills/ui-ux-pro-max/SKILL.md) @ `2de1134dc4d1cfe112934611ae5803ae17a1bd7e` | `30ff839623b974781366909c4ee50f538b5fdac7` |
| [nextlevelbuilder/ui-ux-pro-max-skill / src/ui-ux-pro-max/scripts/search.py](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/2de1134dc4d1cfe112934611ae5803ae17a1bd7e/src/ui-ux-pro-max/scripts/search.py) @ `2de1134dc4d1cfe112934611ae5803ae17a1bd7e` | `88214418d01eae3da7c017c641faf1834e5d3bf2` |
| [nextlevelbuilder/ui-ux-pro-max-skill / src/ui-ux-pro-max/scripts/design_system.py](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/2de1134dc4d1cfe112934611ae5803ae17a1bd7e/src/ui-ux-pro-max/scripts/design_system.py) @ `2de1134dc4d1cfe112934611ae5803ae17a1bd7e` | `83da82851e4dcfbe2f4577d4c64c4b8b5e8edaa0` |
| [nextlevelbuilder/ui-ux-pro-max-skill / src/ui-ux-pro-max/scripts/core.py](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/2de1134dc4d1cfe112934611ae5803ae17a1bd7e/src/ui-ux-pro-max/scripts/core.py) @ `2de1134dc4d1cfe112934611ae5803ae17a1bd7e` | `02a3eee65462772dda9e0e56ae1dc1531b68c85a` |
| [nextlevelbuilder/ui-ux-pro-max-skill / src/ui-ux-pro-max/scripts/reasoning_contract.py](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/2de1134dc4d1cfe112934611ae5803ae17a1bd7e/src/ui-ux-pro-max/scripts/reasoning_contract.py) @ `2de1134dc4d1cfe112934611ae5803ae17a1bd7e` | `63652a666b130c249ea1e2954316f1ac8a5a73d5` |
| [nextlevelbuilder/ui-ux-pro-max-skill / stack/scripts/design-audit.mjs](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/2de1134dc4d1cfe112934611ae5803ae17a1bd7e/stack/scripts/design-audit.mjs) @ `2de1134dc4d1cfe112934611ae5803ae17a1bd7e` | `45291e4357566873541e78f615c24545392f32fa` |
| [Voxos-ai-Inc/tas / README.md](https://github.com/Voxos-ai-Inc/tas/blob/4888fac1a1159c0db592be7d55f07bc1bc431859/README.md) @ `4888fac1a1159c0db592be7d55f07bc1bc431859` | `d192473313d7cf0566c00aded90347f77a9a7aaf` |
| [Voxos-ai-Inc/tas / SETUP.md](https://github.com/Voxos-ai-Inc/tas/blob/4888fac1a1159c0db592be7d55f07bc1bc431859/SETUP.md) @ `4888fac1a1159c0db592be7d55f07bc1bc431859` | `08bb2137fe0295331db10b03d5d99db7289359a9` |
| [Voxos-ai-Inc/tas / skills/preview/SKILL.md](https://github.com/Voxos-ai-Inc/tas/blob/4888fac1a1159c0db592be7d55f07bc1bc431859/skills/preview/SKILL.md) @ `4888fac1a1159c0db592be7d55f07bc1bc431859` | `19111f6e33a7553e79835c4623bc5c594bc5a3b3` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->


## 2026-11-25 contract implementation update

- Added `contracts/ui/prototype-baseline.schema.json` as the machine-readable shape for `dev-prototype/v1`. The schema documents the required baseline fields, stable page/state/event IDs, responsive viewport records, visual-contract sections, evidence, approval, and safe handoff routes.
- Added `contracts/ui/validate-prototype.mjs`, a read-only validator that checks the baseline's required fields, cross-references, event result states, four viewport classes (or an explicit out-of-scope reason), evidence shape, approval/version consistency, and unresolved approval gates. It reports `hostVerification: NOT_RUN`; it does not claim browser rendering or visual acceptance.
- Added `tests/aib-core/prototype-contract.test.mjs` covering a complete pending baseline, broken references/responsive coverage, and approval drift. These tests prove machine-contract behavior only.
- Added `protocols/prototype-audit.md` and `skills/dev-prototype/scripts/prototype-audit.mjs` for the six-tier read-only browser audit; the report keeps `hostVerification` and `humanVisualReview` as `NOT_RUN` until a target host and human reviewer provide evidence.
- The `dev-prototype` route now attaches `contracts/ui/validate-prototype.mjs`, `skills/dev-prototype/scripts/prototype-audit.mjs`, and `contracts/ui/prototype-baseline.schema.json` through its runtime contract. The audit protocol is read-only and reuses the configured Playwright adapter; a real target-host run, screenshots from that host, and user approval remain separate evidence.



## 2026-11-25 UI fidelity and target surface update

- Added `ui-fidelity/v1`, a read-only contract validator, and a replay-plan
  adapter that bind the approved prototype version to implementation mappings,
  fixtures, target profiles, overlays, and visual evidence.
- Target profiles are explicit for PC, mobile Web, WeChat mini-program, and
  DingTalk mini-program. Web and mini-program results remain separate evidence.
- Prototype baselines accept target profile and overlay catalog fields. The
  catalog covers modal, dialog, drawer, popover, toast, confirm, alert, and
  global-error, with a forbidden browser-native dialog policy.
- The validator reports `hostVerification: NOT_RUN`; actual browser replay,
  mini-program build/runtime, and human approval remain `dev-verify` evidence.
