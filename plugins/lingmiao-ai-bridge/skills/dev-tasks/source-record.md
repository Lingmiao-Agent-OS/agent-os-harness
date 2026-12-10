# `dev-tasks` source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This record documents the exact upstream material read while creating the
native AIB `dev-tasks` skill. The skill contains adapted workflow guidance and
contracts. It does not copy upstream files, install upstream runtimes, create a
second tracker, or change the native registry. Retrieval and verification were
performed on 2026-11-21 UTC.
## AIB target contract

| Source and exact path | Pinned version | License | Read date | Material used |
| --- | --- | --- | --- | --- |
| Agent-OS ADR-0006, `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | `ripotala2024/lingmiao-marketplace` commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`; file blob `10f90ff88cdf99cae777e3718319cdf60acb4c61` | Repository `LICENSE` was not available at this ref; license not inferred. Internal decision record, not redistributed source text. | 2026-11-21 | Native route boundary, one Feature Spec and one Task DAG per Feature, Plane / Agent-OS formal task authority, execution-mode and acceptance-reference preservation, evidence handoff, and source-record requirements. |
| Agent-OS task contract, `config/aib-contracts.json` | Same AIB implementation ref `b0e6418f24eff06ae2789cf60d119c67cff48edb`; repository file path is `plugins/lingmiao-ai-bridge/config/aib-contracts.json` | Same unavailable repository license; license not inferred. | 2026-11-21 | Required task fields `taskRef`, `result`, `dependsOn`, `risk`, `acceptanceRef`, `executionMode`, and `status`; status vocabulary `PASS`, `FAIL`, `SKIPPED`, `NOT_RUN`, and `BLOCKED`; authority is one Tasks DAG per Feature. |
| Agent-OS Feature Spec schema, `contracts/feature/feature.schema.json` | Same implementation ref `b0e6418f24eff06ae2789cf60d119c67cff48edb`; repository file path is `plugins/lingmiao-ai-bridge/contracts/feature/feature.schema.json` | Same unavailable repository license; license not inferred. | 2026-11-21 | Feature inputs used by task decomposition: behavior, rules, states, permissions, exceptions, acceptance, documentation impact, and contract version. |

## OpenSpec

| Exact source | Pinned version | License | Source date | Read date | Extracted capability |
| --- | --- | --- | --- | --- | --- |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/schemas/spec-driven/schema.yaml), `schemas/spec-driven/schema.yaml` | `Fission-AI/OpenSpec` commit `0c737dc1b543249b38b0f4716816fcf493d894dd` | MIT, `LICENSE` blob `e1ae484c4b14624a2f25987236434960fa29feb1` | 2026-11-19T22:15:20Z | 2026-11-21 | Spec-driven artifact boundary and task template. The source states that capability names should choose “a cohesive boundary that can own related requirements as the system evolves; avoid broad catch-all capabilities,” that specs define WHAT, and that tasks define the implementation checklist with dependency order and per-task verification. |
| [OpenSpec propose skill](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/skills/openspec-propose/SKILL.md), `skills/openspec-propose/SKILL.md` | Same OpenSpec commit `0c737dc1b543249b38b0f4716816fcf493d894dd` | MIT, same repository license blob | 2026-11-19T22:15:20Z | 2026-11-21 | Planning boundary: proposal/spec/design/tasks artifacts are created first and implementation starts only through an explicit apply workflow. Adapted to keep `dev-tasks` planning-only and hand implementation to `dev-build`. |

## Superpowers

| Exact source | Pinned version | License | Source date | Read date | Extracted capability |
| --- | --- | --- | --- | --- | --- |
| [Superpowers](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/writing-plans/SKILL.md), `skills/writing-plans/SKILL.md` | `obra/superpowers` commit `22f0b463e7a5e579904dd6211a520321035526f7` | MIT, `LICENSE` blob `abf0390320aa14406af7a520b9b0739fdda9bf08` | 2026-11-03T14:17:07-08:00 | 2026-11-21 | Plans are for an implementer without prior context, tasks are bite-sized and independently testable, files/interfaces are explicit, global constraints are preserved, dependencies are justified, and the completed plan is self-reviewed against the spec. |
| [Superpowers TDD](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/test-driven-development/SKILL.md), `skills/test-driven-development/SKILL.md` | Same Superpowers commit `22f0b463e7a5e579904dd6211a520321035526f7` | MIT, same repository license blob | 2026-11-03T14:17:07-08:00 | 2026-11-21 | RED–GREEN–REFACTOR, the failing-test-first rule, focused and full-suite verification, real behavior assertions, and evidence before completion. |
| [Superpowers parallel agents](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/dispatching-parallel-agents/SKILL.md), `skills/dispatching-parallel-agents/SKILL.md` | Same Superpowers commit `22f0b463e7a5e579904dd6211a520321035526f7` | MIT, same repository license blob | 2026-11-03T14:17:07-08:00 | 2026-11-21 | Dispatch only independent domains, provide self-contained prompts, review returned summaries, check conflicts, run the full suite, and spot-check systematic errors. |

## Matt Pocock skills

| Exact source | Pinned version | License | Source date | Read date | Extracted capability |
| --- | --- | --- | --- | --- | --- |
| [Matt Pocock skills](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/to-tickets/SKILL.md), `skills/engineering/to-tickets/SKILL.md` | `mattpocock/skills` commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | MIT, `LICENSE` blob `f1dd2c09108dde1a5f56097cee8461b3ea834499` | 2026-11-19T13:34:58Z | 2026-11-21 | Tracer-bullet vertical slices, one fresh context per ticket, explicit blocking edges, pre-work before slices, and expand–migrate–contract for wide mechanical refactors. |
| [Matt Pocock skills](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/implement-spec/SKILL.md), `skills/engineering/implement-spec/SKILL.md` | Same Matt Pocock commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | MIT, same repository license blob | 2026-11-19T13:34:58Z | 2026-11-21 | Treat tickets as a dependency graph, work the ready frontier, use fresh implementer contexts and isolated worktrees, merge through an integration branch, review after all nodes, and verify tracker closure. |

## Native contract closure

The native implementation now keeps the single `tasks.md` authority while embedding one bounded JSON contract block between `AIB_TASK_DAG_START` and `AIB_TASK_DAG_END`. `contracts/task/task-dag.schema.json` defines the fields and `contracts/task/validate-task-dag.mjs` verifies field shape, dependency existence, cycles, reachability, acceptance references, risk gates, and evidence-bearing statuses.

## Capability disposition

### Absorbed

- AIB's one-Feature/one-DAG contract and required task fields are the native
  authority. The DAG carries `taskRef`, result, dependency edges, risk,
  acceptance references, execution mode, and an evidence status snapshot.
- OpenSpec's cohesive capability boundary and WHAT-versus-HOW separation are
  applied when turning Feature Spec behavior into result-oriented slices.
- OpenSpec's planning boundary is applied as a native planning-only gate. Code
  changes begin in `dev-build` after an explicit route transition.
- Superpowers' bite-sized plans, explicit interfaces, spec coverage check, and
  self-review are adapted into node scope, source pointers, verification, and
  graph checks.
- Superpowers' RED–GREEN–REFACTOR discipline is attached to every code-bearing
  task's verification plan, including focused and full-suite runs.
- Superpowers' parallel-agent checks become `parallel` and `delegated` execution
  mode rules with fresh context, bounded handoffs, conflict checks, and an
  integration verification step.
- `to-tickets` tracer-bullet slices and explicit blocking edges become the
  lightweight DAG decomposition and frontier rules.
- `implement-spec` ready-frontier execution, isolated workers, integration
  branch merges, and final review inform the `dev-build` handoff while formal
  status remains in Plane / Agent-OS.

### Adapted

- OpenSpec's proposal/spec/design/tasks artifact chain is compressed into one
  native `tasks.md` that consumes the already-authoritative Feature Spec and
  points to any design or architecture sources. No duplicate proposal or
  delta-spec file is created.
- OpenSpec's CLI apply/archive lifecycle is replaced by AIB's
  `dev-tasks → dev-build → dev-verify → dev-ship` routes. The native skill does
  not require an OpenSpec installation.
- Superpowers' exact implementation-plan header and long code blocks are
  reduced to task-node fields because AIB needs a lightweight DAG and a stable
  tracker handoff. Interfaces, paths, tests, and commands remain pointers or
  verification notes where they affect independent execution.
- Superpowers' worktree and subagent mechanics are execution options rather
  than mandatory planning dependencies. `native`, `parallel`, `delegated`, and
  `human-gated` modes preserve the choice without forcing a host capability.
- `to-tickets`' user approval loop and tracker-specific issue publication are
  adapted to an optional, explicitly authorized integration. AIB emits one DAG
  locally and does not create issue files or a shadow tracker by default.
- `implement-spec`'s integration branch and per-ticket worker model are
  retained for `dev-build` when the repository supports them. A native single
  session remains valid for simple or tightly coupled graphs.

### Retired

- OpenSpec's `proposal.md`, delta-spec files, schema-generated task templates,
  CLI store selection, archive, and apply commands are not native AIB outputs.
- Superpowers' required skill announcements, fixed plan path,
  `subagent-driven-development` or `executing-plans` handoff prompt, and
  mandatory worktree setup are not prerequisites for creating a DAG.
- `to-tickets` local `.scratch/.../issues` files, `ready-for-agent` labels, and
  direct GitHub/Linear issue publication are retired from the default native
  path.
- `implement-spec`'s requirement to close every tracker ticket, open a draft
  PR, or use one worktree per ticket is retired when the configured repository
  cannot support those operations. Plane / Agent-OS remains the formal owner.
- Any upstream product-specific command, route, issue vocabulary, or second
  task state is retired.

## Verification performed

- Read the complete pinned OpenSpec `schema.yaml`, the OpenSpec propose skill,
  and the task and spec templates. Confirmed the exact cohesive-boundary
  expression and the planning-only boundary before drafting.
- Read the complete pinned Superpowers writing-plans, TDD, and
  dispatching-parallel-agents skills. Confirmed task sizing, RED–GREEN–REFACTOR,
  full-suite verification, fresh contexts, conflict review, and final checks.
- Read the complete pinned Matt Pocock `to-tickets` and `implement-spec` skills.
  Confirmed vertical slices, blocking edges, expand–migrate–contract, ready
  frontier execution, isolated workers, integration merges, and review.
- Cross-checked the native task required fields and status vocabulary against
  `staging/core/config/aib-contracts.json`, and the Feature Spec inputs against
  `staging/core/contracts/feature/feature.schema.json`.
- Confirmed `staging/skills/dev-tasks/SKILL.md` is the only new implementation
  file and no registry, route, manifest, installer, or tracker file was edited.
- The initial source-pack skill was source-only. Verification of an adopted project's DAG
  happens when `dev-tasks` is invoked and must be recorded in that project's
  `tasks.md`.

## 2026-11-21 installed-runtime repair

- Source: current native Skill and ADR-0005/0006 on main `5fdca8bd19142c22b8bea0680750f3a61bdb0cd4`, read 2026-11-21.
- Resolved the Feature schema relative to the installed Skill instead of the nonexistent staging directory.
- Existing upstream versions, licenses and absorbed/adapted/retired records above remain the provenance authority; no new upstream material was introduced.

## 2026-11-22 implementation audit

Audit baseline: AIB main `2afa5f9e6297dbbc09801ffec79922bd731889ee`. The following files were fetched at their fixed commits and their Git blob hashes were recomputed locally; source verification does not count as live host validation.

| Repository | Commit | Implementation path | Verified blob |
| --- | --- | --- | --- |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/writing-plans/SKILL.md` | `4cf0275d88d67aa4ef09f4bbca9970ed6ff74a00` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/test-driven-development/SKILL.md` | `46838cc9e893c06259e3bdad0fc2425b36242f15` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/dispatching-parallel-agents/SKILL.md` | `3fa091b348bbe0a18eaa0e17e9092c97f7005cbe` |
| `Fission-AI/OpenSpec` | `0c737dc1b543249b38b0f4716816fcf493d894dd` | `schemas/spec-driven/schema.yaml` | `feac937f8cb10e7dd5cbbc5d4ed81c71b9df5a1d` |
| `Fission-AI/OpenSpec` | `0c737dc1b543249b38b0f4716816fcf493d894dd` | `skills/openspec-propose/SKILL.md` | `318c423ce2457f03b106c367c14298c62b05c6d1` |
| `Fission-AI/OpenSpec` | `0c737dc1b543249b38b0f4716816fcf493d894dd` | `docs/agent-contract.md` | `4d46dc3a0693619a45e1fa3ac9cc111b8a261cdc` |
| `mattpocock/skills` | `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `skills/engineering/to-tickets/SKILL.md` | `9b77a01db9460c99c22d03c910c349f890f12c0e` |
| `mattpocock/skills` | `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `skills/engineering/implement-spec/SKILL.md` | `73d36c23958bd04423ba3ded1c90ff0d0b858b72` |

The executable validator now rejects ambiguous projections, empty or duplicate references, a PASS node with an incomplete dependency, and missing verification. Shared bounded JSON parsing also rejects duplicate object keys, Unicode-escaped aliases, excessive nesting and oversized inputs before interpreting task status; diagnostics never echo the rejected input. `--feature-spec` validates the real dev-spec/v1 identity and acceptance coverage. `--frontier` computes ready/gated/blocked/failed/skipped/completed views without writing another ledger. Positive and negative CLI/API fixtures are in `tests/aib-core/task-readiness.test.mjs`; legacy core compatibility remains in `tests/aib-core/task-delivery-contract.test.mjs`. Tracker synchronization is not implemented by this read-only CLI and is not claimed.

**Host boundary:** Claude Code, Codex and Cursor live workflow execution is `NOT_RUN`; deterministic Node contract tests do not prove host invocation, tracker writes, subagent isolation, visual/browser interaction, or production delivery.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["cohesive-vertical-slices","fresh-context-plans","dag-contract-and-frontier","acceptance-coverage","native-plan-authority","tracker-publication","adaptive-code-map-planning","enhanced-profile-coverage","parallel-conflict-candidates","task-lineage-and-evidence"] -->
<!-- aib-source-ids: ["src-808845b19f00529f","src-afa96b23afc22422","src-a7071e1dac796a70","src-ef6c096f39e2ed7a","src-10628e5eb329e584","src-e5ea911037dc42de","src-7c457fe2b73256a3","src-bmad-build-plan-template"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `cohesive-vertical-slices` | adapted | agent-workflow | NOT_RUN |
| `fresh-context-plans` | adapted | agent-workflow | NOT_RUN |
| `dag-contract-and-frontier` | adapted | runtime | NOT_RUN |
| `acceptance-coverage` | adapted | runtime | NOT_RUN |
| `native-plan-authority` | replaced | agent-workflow | NOT_RUN |
| `tracker-publication` | replaced | provider-boundary | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [Fission-AI/OpenSpec / schemas/spec-driven/schema.yaml](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/schemas/spec-driven/schema.yaml) @ `0c737dc1b543249b38b0f4716816fcf493d894dd` | `feac937f8cb10e7dd5cbbc5d4ed81c71b9df5a1d` |
| [mattpocock/skills / skills/engineering/to-tickets/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/to-tickets/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `9b77a01db9460c99c22d03c910c349f890f12c0e` |
| [obra/superpowers / skills/writing-plans/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/writing-plans/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `4cf0275d88d67aa4ef09f4bbca9970ed6ff74a00` |
| [Fission-AI/OpenSpec / docs/agent-contract.md](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/docs/agent-contract.md) @ `0c737dc1b543249b38b0f4716816fcf493d894dd` | `4d46dc3a0693619a45e1fa3ac9cc111b8a261cdc` |
| [mattpocock/skills / skills/engineering/implement-spec/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/implement-spec/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `73d36c23958bd04423ba3ded1c90ff0d0b858b72` |
| [Fission-AI/OpenSpec / skills/openspec-propose/SKILL.md](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/skills/openspec-propose/SKILL.md) @ `0c737dc1b543249b38b0f4716816fcf493d894dd` | `318c423ce2457f03b106c367c14298c62b05c6d1` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->


## 2026-11-25 adaptive Tasks supplement

Re-read pinned Superpowers Writing Plans, parallel dispatch and TDD; Matt Pocock to-tickets and implement-spec; OpenSpec schema and agent contract. Retain their recorded pins. Writing Plans supplies explicit file/interface ownership, global constraints, review focus and proportion; to-tickets supplies granularity discussion and real blocking edges (no tracker publication by default); implement-spec supplies fresh context and integration frontier; OpenSpec supplies planning prerequisites and distinction from implementation. Do not copy whole implementations or install upstream runtimes.

Additional pinned BMAD source (repository bmad-code-org/BMAD-METHOD; license not independently rechecked in this increment; no source redistribution):
- [skills/method/bmad-build/step-02-plan.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-build/step-02-plan.md), revision e435a22574fe55722841086e5566420178b98df3, blob 7feb1cde7f1990c2ba766f69fe2942ec1736fe70, read 2026-11-25: evidence-first investigation, stale research recheck, risk adaptive planning, clarification and approved intent.
- [skills/method/bmad-build/plan-template.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-build/plan-template.md), same revision e435a22574fe55722841086e5566420178b98df3, blob bbb3257031a87bd2e6cfb21388d0ca44fae4731a, read 2026-11-25: concise Code Map, boundaries, verification, change and review notes. Adapt Code Map and frozen intent by referencing Spec, not copying it. Retire fixed token ceiling, file-per-task default, story/ticket status and independent build workflow.

Enhanced capabilities are declared in registry and exercised by task-planning.test.mjs. Current candidate baseline 06893a944e8290b8b6d6965f5136b2cdabde3978; prior audit pins remain historical. Static provenance is not a host run. No Plane or Agent-OS dispatch implementation; host/authority/integration NOT_RUN. Existing validator checks declared AC/profile allocation, conflict candidates, ID history when previous supplied, bound approval candidates and retained evidence references; semantic review and actual Git/resource isolation remain Agent duties.


### Readable planning and derived graph clarification

User-approved follow-up: implementation briefs capture the necessary decisions, not repeated code. Superpowers Writing Plans' file/interface/verification specificity and Matt Pocock's independent outcomes and blocking edges inform a short task brief; no default pseudocode or prewritten test bodies. The existing validator's optional read-only Mermaid projection visualizes exactly the active dependsOn edges, with isolated nodes; it neither schedules work nor introduces another source of truth. CLI regression: tests/aib-core/task-readiness.test.mjs, "read-only Mermaid view projects each declared dependency and isolated task without interpreting labels". Real host Markdown rendering/interaction remains NOT_RUN.
