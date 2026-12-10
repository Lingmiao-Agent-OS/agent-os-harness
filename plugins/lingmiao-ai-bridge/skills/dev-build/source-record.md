# `dev-build` source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This provenance record documents the upstream material read while creating the
native AIB `dev-build` skill. The skill contains adapted guidance and contracts,
not copied upstream source. Retrieval and verification were performed on
2026-11-21 UTC. No registry, manifest, installer, or route file was edited.
## Exact sources read

| ID | Source and exact path | Pinned version and source date | License | Read date | Material used |
| --- | --- | --- | --- | --- | --- |
| AIB-ADR6 | [AIB ADR-0006](https://github.com/ripotala2024/lingmiao-marketplace/blob/b0e6418f24eff06ae2789cf60d119c67cff48edb/docs/decisions/0006-aib-native-prototype-driven-workflow.md), `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | `ripotala2024/lingmiao-marketplace` commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`, committed `2026-11-21T06:56:00Z`; read 2026-11-21 | Repository license was not exposed by the fetched tree. This is an internal decision record, not redistributed source code. | 2026-11-21 | Native AIB route boundaries, prototype contract, one Feature/one Tasks authority, downstream verification and release handoff, and source traceability. |
| AIB-DTREE | AIB decision tree, `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` at the same AIB source pack revision `b0e6418f24eff06ae2789cf60d119c67cff48edb` (blob `4b6daad0291cbb03bf03174c547285bec76b98a9`) | Same AIB revision, committed `2026-11-21T06:56:00Z` | Same internal AIB record; no source code redistributed | 2026-11-21 | Risk tiers, direct/light implementation paths, implementation-stage boundaries, OpenSpec behavior-versus-plan split, and the prohibition on parallel task authorities. |
| AIB-CONTRACTS | Native AIB contracts, `plugins/lingmiao-ai-bridge/config/aib-contracts.json`, `plugins/lingmiao-ai-bridge/config/aib-routes.json`, and the current runtime storage protocol | `ripotala2024/lingmiao-marketplace` source-pack revision `b0e6418f24eff06ae2789cf60d119c67cff48edb`; current reconciliation `3598415d57903518a64bd4002742559383e9b109`; read 2026-11-21 | Root license was unavailable at the original AIB ref; internal contract files are referenced, not copied as runtime dependencies | 2026-11-21 | Feature, task, evidence, executionMode, checkpoint, runtime path, and next-route fields. The older source pack mentioned `protocols/state-checkpoint.md`; that file was retired during runtime-storage consolidation and is not a current dependency. Current checkpoint storage is governed by `protocols/runtime-storage.md` and `.aib-runtime/checkpoint.json`. |
| OS-APPLY | [OpenSpec](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/skills/openspec-apply-change/SKILL.md), `skills/openspec-apply-change/SKILL.md` | `Fission-AI/OpenSpec` commit `0c737dc1b543249b38b0f4716816fcf493d894dd`, HEAD commit date `2026-11-19T22:15:20Z` | MIT, copyright FISSION AI INC, verified in repository `LICENSE` | 2026-11-21 | Project-root and change selection, status/instruction preflight, reading all context files, task-by-task implementation, exact checkbox updates, pause-on-blocker behavior, and progress reporting. |
| OS-CONVENTIONS | [OpenSpec conventions](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/openspec/specs/openspec-conventions/spec.md), `openspec/specs/openspec-conventions/spec.md` | Same OpenSpec commit `0c737dc1b543249b38b0f4716816fcf493d894dd`; source date `2026-11-19` | MIT | 2026-11-21 | Behavior-first specification boundary, progressive rigor, requirement/scenario traceability, and keeping implementation details in design/tasks rather than behavioral requirements. |
| OS-WRITING | [OpenSpec writing guide](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/docs/writing-specs.md), `docs/writing-specs.md` | Same OpenSpec commit; source date `2026-11-19` | MIT | 2026-11-21 | One-intent changes, explicit in-scope/out-of-scope boundary, meaningful edge scenarios, and right-sized ceremony. |
| OS-CONTRACT | [OpenSpec agent contract](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/docs/agent-contract.md), `docs/agent-contract.md` | Same OpenSpec commit; source date `2026-11-19` | MIT | 2026-11-21 | Machine-readable status/instruction surfaces, authoritative `tasks` tracking, dependency order, blocked/ready/all-done states, context-file handling, and separation of context/guidance from completion evidence. |
| OS-SCHEMA | [OpenSpec spec-driven schema](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/schemas/spec-driven/schema.yaml), `schemas/spec-driven/schema.yaml` | Same OpenSpec commit `0c737dc1b543249b38b0f4716816fcf493d894dd`; source date `2026-11-19` | MIT | 2026-11-21 | Cohesive capability boundaries, implementation task checklist semantics, dependency ordering, per-task verification, and keeping proposal/spec/design/tasks artifacts distinct. |
| SP-PLANS | [Superpowers writing-plans](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/writing-plans/SKILL.md), `skills/writing-plans/SKILL.md` | `obra/superpowers` commit `22f0b463e7a5e579904dd6211a520321035526f7`, release `v7.0.2`, commit date `2026-11-03T14:17:07-08:00` | MIT, copyright Jesse Vincent, verified in repository `LICENSE` | 2026-11-21 | File/interface mapping, right-sized independently testable steps, exact verification commands, global constraints, review focus, and plan self-review. |
| SP-EXEC | [Superpowers executing-plans](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/executing-plans/SKILL.md), `skills/executing-plans/SKILL.md` | Same Superpowers commit/release and source date | MIT | 2026-11-21 | Continuous task execution, task ledger/checkpointing, TDD gates, ruling on plan defects, completion evidence, and final review. Adapted to AIB checkpoints so no second task ledger is created. |
| SP-TDD | [Superpowers test-driven-development](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/test-driven-development/SKILL.md), `skills/test-driven-development/SKILL.md` | Same Superpowers commit/release and source date | MIT | 2026-11-21 | Red-green-refactor cycle, mandatory observation of a meaningful failing test, minimal implementation, full-suite verification, and narrow exceptions for generated/config/prototype work. |
| SP-PARALLEL | [Superpowers dispatching-parallel-agents](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/dispatching-parallel-agents/SKILL.md), `skills/dispatching-parallel-agents/SKILL.md` | Same Superpowers commit/release and source date | MIT | 2026-11-21 | Independence test, focused delegation packets, disjoint scope, parallel dispatch, conflict review, and full-suite integration verification. |
| SP-SDD | [Superpowers subagent-driven-development](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/subagent-driven-development/SKILL.md), `skills/subagent-driven-development/SKILL.md` | Same Superpowers commit/release and source date | MIT | 2026-11-21 | Fresh implementer/reviewer per task, scoped briefs and diff-plus-brief review, review fix loop, ledger recovery, sequential dependency handling, and final whole-branch review. |
| MP-IMPLEMENT | [Matt Pocock implement-spec](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/implement-spec/SKILL.md), `skills/engineering/implement-spec/SKILL.md` | `mattpocock/skills` commit `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, source date `2026-11-19T13:34:58Z` | MIT, repository `LICENSE` at the same commit | 2026-11-21 | Task-graph frontier execution, one integration branch, fresh implementer contexts and isolated worktrees, centralized merges, frontier refresh, final review, and tracker closure. |

## Absorbed guidance

| Source material | Disposition | Native result |
| --- | --- | --- |
| ADR-0006 native AIB route, prototype contract, and downstream handoffs | Absorbed | `dev-build` begins only from Feature Spec and Tasks DAG and hands code, tests, commits, and checkpoint to `dev-verify`. |
| AIB decision-tree risk tiers and direct/simple paths | Adapted | Risk classification selects `direct`, `light-plan`, or `strict-plan`; `parallel` and SDD are overlays and cannot lower a gate. |
| AIB contract fields and checkpoint policy | Absorbed | Task results carry `taskRef`, `dependsOn`, `risk`, `acceptanceRef`, `executionMode`, and `status`. `.aib-runtime/checkpoint.json` is recovery metadata, while Plane/Agent-OS remains formal task authority. |
| OpenSpec apply status/instructions loop | Adapted | The coordinator reads all Feature/Task context, verifies exact source checkboxes, works ready tasks in dependency order, records progress, and pauses on blockers. OpenSpec CLI-specific store selection and artifact generation are not required by the native skill. |
| OpenSpec behavior-first and change-boundary guidance | Absorbed | Behavior and acceptance stay in Feature Spec. Technical decisions stay in architecture, strict memos, and code. One intent and explicit boundaries prevent scope drift. |
| OpenSpec schema-driven artifact and task guidance | Adapted | OpenSpec's cohesive capability boundary and per-task verification inform the native DAG, while AIB retains one Feature Spec and one Tasks DAG instead of creating `openspec/changes/*`. |
| Superpowers writing-plans | Adapted | Light and strict memos map files, interfaces, tests, constraints, rollback, and review focus. Memos never create a competing checklist or DAG. |
| Superpowers executing-plans | Adapted | Continuous task loop, evidence, rulings, checkpoint recovery, and final review are retained. Native AIB checkpoints replace the Superpowers-specific plan workspace and task ledger. |
| Superpowers TDD | Absorbed | Behavior and bug work is red, verified red, minimal green, verified green, then refactor. Generated/config/throwaway work records an alternative check. |
| Superpowers parallel agents | Adapted | Parallel mode requires independent DAG-ready tasks, disjoint paths, isolated workspaces, scoped packets, coordinator integration, and full-suite verification. |
| Superpowers SDD | Adapted | SDD mode uses fresh implementer and reviewer contexts per existing DAG task, diff plus original brief review, bounded fix rounds, and coordinator-owned task updates. |
| Matt Pocock implement-spec task graph | Adapted | The ready frontier, fresh contexts, isolated worktrees, integration branch, centralized merge, and final review are retained. Tracker-specific issue closure and a second issue system are retired because Plane / Agent-OS and the native DAG already own those boundaries. |

## Retired guidance

| Source material | Why retired from native `dev-build` |
| --- | --- |
| OpenSpec `/opsx:apply` command names, CLI store selection, and OpenSpec-specific artifact creation/archive | AIB's native route already owns Feature Spec, Tasks DAG, checkpoints, and downstream verification. Requiring OpenSpec setup or writing `openspec/changes/*` would create a parallel planning system. |
| OpenSpec task files as a second implementation checklist | The native contract requires one Tasks DAG per Feature. OpenSpec's checkbox mechanics are retained only as the principle of exact source-line updates. |
| Superpowers plan files as a second task authority | Native light/strict memos are implementation notes and recovery pointers. The canonical DAG remains the only task status and dependency graph. |
| Superpowers-specific worktree scripts, `sdd-workspace`, plan paths, and host slash commands | AIB supports Claude Code, Codex, and Cursor with different host surfaces. The native skill uses available isolated workspaces and `.aib-runtime` checkpoints without assuming one host's scripts. |
| Matt Pocock issue-tracker setup and ticket-closing commands | Retired | Native AIB consumes the existing Feature Spec and Tasks DAG and leaves formal tracker state to Plane / Agent-OS, so it does not require another issue tracker or setup command. |
| Superpowers mandatory human handoff prompts between plan and execution | AIB's router and user request already authorize implementation. The skill pauses only for scope, security, irreversible operations, or missing decisions. |
| Unbounded parallel dispatch or agents editing shared state | It conflicts with the Tasks DAG authority and can corrupt shared interfaces. Native parallel mode uses an independence gate and coordinator-owned integration. |

## Verification performed

- Cloned OpenSpec and read the pinned `openspec-apply-change` skill, behavior-
  first conventions spec, writing guide, agent contract, and spec-driven task
  instruction. Confirmed the repository HEAD is
  `0c737dc1b543249b38b0f4716816fcf493d894dd` and its MIT license text.
- Cloned Superpowers and read the pinned writing-plans, executing-plans,
  test-driven-development, dispatching-parallel-agents, and
  subagent-driven-development skills. Confirmed HEAD
  `22f0b463e7a5e579904dd6211a520321035526f7`, release `v7.0.2`, and MIT
  license text.
- Cloned `mattpocock/skills` and read the pinned
  `skills/engineering/implement-spec/SKILL.md`. Confirmed commit
  `abeeaf95660ba9e8b7c753eb38f441ca707a8823`, source date
  `2026-11-19T13:34:58Z`, and the repository MIT license.
- Read the local AIB decision tree, native contracts, route registry, checkpoint
  behavior, and implementation boundary files. Confirmed `dev-build` consumes
  `feature-spec`, `tasks`, and optional `bug-record`, emits code/tests/commit/
  checkpoint, and routes to `dev-verify` or `dev-debug`.
- Cross-checked the draft's mode table, task loop, TDD gate, parallel
  independence rule, SDD review loop, evidence statuses, and handoff contract
  against the sources above.
- Confirmed the requested files are limited to
  `staging/skills/dev-build/SKILL.md` and
  `staging/skills/dev-build/source-record.md`; no registry or route file was
  edited.

## 2026-11-22 implementation audit

Audit baseline: AIB main `2afa5f9e6297dbbc09801ffec79922bd731889ee`. The following files were fetched at their fixed commits and their Git blob hashes were recomputed locally; source verification does not count as live host validation.

| Repository | Commit | Implementation path | Verified blob |
| --- | --- | --- | --- |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/writing-plans/SKILL.md` | `4cf0275d88d67aa4ef09f4bbca9970ed6ff74a00` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/executing-plans/SKILL.md` | `ea23196d745043eefb0287387112825d2ca99f05` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/test-driven-development/SKILL.md` | `46838cc9e893c06259e3bdad0fc2425b36242f15` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/dispatching-parallel-agents/SKILL.md` | `3fa091b348bbe0a18eaa0e17e9092c97f7005cbe` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/subagent-driven-development/SKILL.md` | `45195787cb3f5d141af203e2fdc12f158be14522` |
| `Fission-AI/OpenSpec` | `0c737dc1b543249b38b0f4716816fcf493d894dd` | `skills/openspec-apply-change/SKILL.md` | `f8d3623d0e976e8fd6af4178456de6b99e3118c5` |
| `Fission-AI/OpenSpec` | `0c737dc1b543249b38b0f4716816fcf493d894dd` | `docs/agent-contract.md` | `4d46dc3a0693619a45e1fa3ac9cc111b8a261cdc` |
| `mattpocock/skills` | `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `skills/engineering/implement-spec/SKILL.md` | `73d36c23958bd04423ba3ded1c90ff0d0b858b72` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/subagent-driven-development/scripts/sdd-workspace` | `ca3ac3b087fed24e460a249b6686910ea4ef5a95` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/subagent-driven-development/scripts/task-brief` | `a490211ad85b3236de038df27261395ac107befc` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/subagent-driven-development/scripts/review-package` | `04c2b918c6289b49e716fe1faa0afc98a4e465f9` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/executing-plans/scripts/task-start` | `04f1c6588be8d4fca7e9f83b20d01d0b0a165d97` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/executing-plans/scripts/task-done` | `d6400b40f4404586ab7557747ae64be83cd02998` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/subagent-driven-development/references/resuming.md` | `409b826eb8c875c51dd3799add37fcaab43b69b3` |
| `obra/superpowers` | `22f0b463e7a5e579904dd6211a520321035526f7` | `skills/subagent-driven-development/references/preflight.md` | `170164883949e00aace6297b600b2c5a72bc6d5a` |

The shared preflight calls the bundled Task/Feature validator and recomputes a read-only frontier after integration and on resume. The upstream SDD progress ledger is replaced by pointers in the existing `.aib-runtime/checkpoint.json` plus the one canonical Tasks DAG; no mirrored SDD task state is created. Upstream task-start/task-done, task-brief and review-package scripts were read directly. Their automatic brief generation and command-to-ledger writes are not copied: the host Agent performs bounded source reads and repository commands, records evidence, and hands full Review to dev-review. This is an Agent workflow adaptation, not a claim that those upstream scripts have been reimplemented. CLI readiness has positive/negative fixtures in `tests/aib-core/task-readiness.test.mjs`; real delegated execution/recovery remains NOT_RUN.

**Host boundary:** Claude Code, Codex and Cursor live workflow execution is `NOT_RUN`; deterministic Node contract tests do not prove host invocation, tracker writes, subagent isolation, visual/browser interaction, or production delivery.

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["shared-preflight","tdd-evidence-loop","parallel-isolation","sdd-recovery","task-and-review-packaging","full-review-stage","upstream-runtime-entrypoints","ui-fidelity-implementation-mapping","task-plan-consumption","evidence-candidate-binding","public-seam-independent-oracle-tdd","parallel-candidate-safety","baseline-frozen-scope","adaptive-verification-cadence","scoped-review-and-integration","handoff-orphan-reconcile"] -->
<!-- aib-source-ids: ["src-2b8e150825cdc38c","src-060b5fbe41af8f33","src-f9e199f0deffeede","src-4b6b302e2d2756f5","src-e52d8d0e580c34b9","src-96b6dc745edb1706","src-10628e5eb329e584","src-8d53e087ff6fae29","src-45059f12f5a37fa0","src-0428f4ecfeb4175c","src-cbe95810f7c019a4","src-8d2c6dc7dcad7219","src-matt-tdd-6f7f7831","src-bmad-build-plan-template","src-7c457fe2b73256a3"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `shared-preflight` | adapted | runtime | NOT_RUN |
| `tdd-evidence-loop` | adapted | agent-workflow | NOT_RUN |
| `parallel-isolation` | adapted | agent-workflow | NOT_RUN |
| `sdd-recovery` | replaced | agent-workflow | NOT_RUN |
| `task-and-review-packaging` | replaced | agent-workflow | NOT_RUN |
| `full-review-stage` | replaced | agent-workflow | NOT_RUN |
| `upstream-runtime-entrypoints` | retired | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [obra/superpowers / skills/executing-plans/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/executing-plans/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `ea23196d745043eefb0287387112825d2ca99f05` |
| [Fission-AI/OpenSpec / skills/openspec-apply-change/SKILL.md](https://github.com/Fission-AI/OpenSpec/blob/0c737dc1b543249b38b0f4716816fcf493d894dd/skills/openspec-apply-change/SKILL.md) @ `0c737dc1b543249b38b0f4716816fcf493d894dd` | `f8d3623d0e976e8fd6af4178456de6b99e3118c5` |
| [obra/superpowers / skills/executing-plans/scripts/task-start](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/executing-plans/scripts/task-start) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `04f1c6588be8d4fca7e9f83b20d01d0b0a165d97` |
| [obra/superpowers / skills/executing-plans/scripts/task-done](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/executing-plans/scripts/task-done) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `d6400b40f4404586ab7557747ae64be83cd02998` |
| [obra/superpowers / skills/test-driven-development/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/test-driven-development/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `46838cc9e893c06259e3bdad0fc2425b36242f15` |
| [obra/superpowers / skills/dispatching-parallel-agents/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/dispatching-parallel-agents/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `3fa091b348bbe0a18eaa0e17e9092c97f7005cbe` |
| [mattpocock/skills / skills/engineering/implement-spec/SKILL.md](https://github.com/mattpocock/skills/blob/abeeaf95660ba9e8b7c753eb38f441ca707a8823/skills/engineering/implement-spec/SKILL.md) @ `abeeaf95660ba9e8b7c753eb38f441ca707a8823` | `73d36c23958bd04423ba3ded1c90ff0d0b858b72` |
| [obra/superpowers / skills/subagent-driven-development/SKILL.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/subagent-driven-development/SKILL.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `45195787cb3f5d141af203e2fdc12f158be14522` |
| [obra/superpowers / skills/subagent-driven-development/scripts/sdd-workspace](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/subagent-driven-development/scripts/sdd-workspace) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `ca3ac3b087fed24e460a249b6686910ea4ef5a95` |
| [obra/superpowers / skills/subagent-driven-development/references/resuming.md](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/subagent-driven-development/references/resuming.md) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `409b826eb8c875c51dd3799add37fcaab43b69b3` |
| [obra/superpowers / skills/subagent-driven-development/scripts/task-brief](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/subagent-driven-development/scripts/task-brief) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `a490211ad85b3236de038df27261395ac107befc` |
| [obra/superpowers / skills/subagent-driven-development/scripts/review-package](https://github.com/obra/superpowers/blob/22f0b463e7a5e579904dd6211a520321035526f7/skills/subagent-driven-development/scripts/review-package) @ `22f0b463e7a5e579904dd6211a520321035526f7` | `04c2b918c6289b49e716fe1faa0afc98a4e465f9` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->


## 2026-11-25 follow-up pinned source additions

The follow-up registry adds these exact sources to the dev-build source inventory; paths are repository-relative and are recorded here so structural validation can reconcile the single source record:

- `src-matt-tdd-6f7f7831`: `mattpocock/skills`, `6f7f7831a625f040a8e06a0e7954826b87ce775a`, `skills/engineering/tdd/SKILL.md`, blob `01eadaa34e7c9a63a67d6dc3cce1cc81b0e49985`.
- `src-bmad-build-plan-template`: `bmad-code-org/BMAD-METHOD`, `e435a22574fe55722841086e5566420178b98df3`, `skills/method/bmad-build/plan-template.md`, blob `bbb3257031a87bd2e6cfb21388d0ca44fae4731a`.
- `src-7c457fe2b73256a3`: `bmad-code-org/BMAD-METHOD`, `e435a22574fe55722841086e5566420178b98df3`, `skills/method/bmad-build/step-02-plan.md`, blob `7feb1cde7f1990c2ba766f69fe2942ec1736fe70`.

## 2026-11-25 dev-build implementation-contract follow-up

This follow-up is based on PR #60 head `58414671c0a988a83b62941e7f1fe17a22b7b39a`. It keeps the one Feature Spec and one Task DAG authority and adds only implementation-consumption rules: a derived Implementation Packet, coordinator/worker ownership, immutable baseline and candidate-bound evidence, adaptive verification cadence, scope-change return routing, public-seam TDD, isolated parallel/SDD integration, and cross-device handoff accessibility. No new task ledger, scheduler, service, schema runtime, or upstream workflow entrypoint is introduced.

The current Matt Pocock TDD source was rechecked at commit `6f7f7831a625f040a8e06a0e7954826b87ce775a`, path `skills/engineering/tdd/SKILL.md`, blob `01eadaa34e7c9a63a67d6dc3cce1cc81b0e49985`, read 2026-11-25. The public-seam, independent-oracle, anti-tautology, and vertical-slice rules are adapted into the native TDD section; the upstream runtime is not installed.

The pinned Superpowers, OpenSpec, and Matt implement-spec sources remain historical references. Upstream drift is recorded for re-review and is not treated as an automatic behavior upgrade. BMAD build principles are referenced only for frozen baseline, implementation notes, I/O/edge coverage, and returning visible scope changes upstream; BMAD plans and approval workflow remain outside AIB.

### Follow-up capability inventory

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `task-plan-consumption` | adapted | agent-workflow | NOT_RUN |
| `evidence-candidate-binding` | adopted | runtime | NOT_RUN |
| `public-seam-independent-oracle-tdd` | adapted | agent-workflow | NOT_RUN |
| `parallel-candidate-safety` | adapted | agent-workflow | NOT_RUN |
| `baseline-frozen-scope` | adapted | agent-workflow | NOT_RUN |
| `adaptive-verification-cadence` | adapted | agent-workflow | NOT_RUN |
| `scoped-review-and-integration` | adapted | agent-workflow | NOT_RUN |
| `handoff-orphan-reconcile` | adapted | agent-workflow | NOT_RUN |

Worker evidence remains scoped to its commit. The coordinator must regenerate current-candidate evidence after integration before updating the canonical Task node. Real Claude Code, Codex, Cursor, worktree isolation, provider selection, tracker reconciliation, cross-device recovery, and Agent-OS/Plane coordination remain NOT_RUN.
