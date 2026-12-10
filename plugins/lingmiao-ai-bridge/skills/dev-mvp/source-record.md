# Dev MVP source record

## Provenance status

- **AIB target revision:** `2afa5f9e6297dbbc09801ffec79922bd731889ee` (the inspected main baseline for this runtime audit).
- **Last reconciled:** 2026-11-22 UTC.
- **Record scope:** the pinned upstream commits below identify the exact material read when this Skill was created. They are historical source pins, not claims that the pinned AIB revision is current.
- **Current implementation rule:** re-check this record and the active Skill against the AIB target revision before changing the workflow. A source record provides provenance and disposition; it does not by itself prove runtime implementation.
This record documents the source material used to create `dev-mvp`. It is a
provenance record for the skill, not a runtime dependency. The skill contains
adapted guidance and does not copy source files into a target repository.
## Retrieval record

- Retrieval date: 2026-11-21 UTC.
- Retrieval method: shallow Git checkouts followed by direct reads of the files
  listed below. GitHub web search was used to locate the repositories, then the
  repository contents and commit metadata were verified locally.
- Registry changes: none. No skill registry, manifest, or installer file was
  edited for this source pack.

## Exact sources

| ID | Source and version | License | Source date | Material read and use |
| --- | --- | --- | --- | --- |
| BMAD-1 | [BMad Method](https://github.com/bmad-code-org/BMAD-METHOD), commit `e435a22574fe55722841086e5566420178b98df3`, HEAD commit 2026-11-12 | MIT, repository `LICENSE` | 2026-11-12 commit date, consulted 2026-11-21 | `skills/method/bmad-architecture/SKILL.md`. Used the architecture-spine test, input investigation, invariant-first decisions, explicit deferred items, and reviewer gate mindset. |
| BMAD-2 | [BMad Method](https://github.com/bmad-code-org/BMAD-METHOD), commit `e435a22574fe55722841086e5566420178b98df3`, HEAD commit 2026-11-12 | MIT, repository `LICENSE` | 2026-11-12 commit date, consulted 2026-11-21 | `skills/method/bmad-build/workflow.md` and `step-01-clarify-and-route.md` through `step-05-present.md`. Used the sequential clarify, investigate, implement, review, verify, and handoff shape plus ready-for-development checks. |
| BMAD-3 | [BMad Method](https://github.com/bmad-code-org/BMAD-METHOD), commit `e435a22574fe55722841086e5566420178b98df3`, HEAD commit 2026-11-12 | MIT, repository `LICENSE` | 2026-11-12 commit date, consulted 2026-11-21 | `docs/plan/design-ux-and-architecture.md`, `docs/build/build-a-change.md`, `docs/existing-codebases/theory-of-project-context.md`, `docs/existing-codebases/start-in-an-existing-codebase.md`, `tools/skill-validator.md`. Used the architecture-before-independent work guidance, existing-code investigation, and evidence-oriented verification. |
| EV-1 | [Evolith Architecture Reference](https://github.com/beyondnetcode/evolith_arch32), commit `2d396da052a5cd916590de1e251d8d244cbc4088`, HEAD commit 2026-09-21 | MIT, repository `LICENSE` | 2026-09-21 commit date, consulted 2026-11-21 | `reference/core/architecture/blueprints/reference-blueprint.md`. Used the Phase 1 lean MVP container view, single NestJS process, one PostgreSQL instance, Docker Compose guidance, direct HTTPS, in-memory event bus, optional Redis, hexagonal boundaries, schema-aware persistence, REST surface, health and observability expectations, and progressive evolution framing. |
| EV-2 | [Evolith Architecture Reference](https://github.com/beyondnetcode/evolith_arch32), commit `2d396da052a5cd916590de1e251d8d244cbc4088`, HEAD commit 2026-09-21 | MIT, repository `LICENSE` | 2026-09-21 commit date, consulted 2026-11-21 | `reference/core/architecture/adrs/core/0006-microservices-transition-sidecar-pattern.md`. Used Milestone 1 modular monolith as the MVP default, Milestones 2 and 3 as evolution states, zero domain changes when sidecars arrive, strangler routing, and sidecar activation gates. |
| EV-3 | [Evolith Architecture Reference](https://github.com/beyondnetcode/evolith_arch32), commit `2d396da052a5cd916590de1e251d8d244cbc4088`, HEAD commit 2026-09-21 | MIT, repository `LICENSE` | 2026-09-21 commit date, consulted 2026-11-21 | `reference/core/architecture/adrs/nodejs/0002-clean-architecture-nestjs.md` and `reference/core/architecture/adrs/core/0067-modular-monolith-schema-per-domain.md`. Used domain/application/infrastructure dependency direction, framework-free domain, explicit module persistence ownership, schema-per-domain as the preferred relational strategy, and deferment of physical database separation. |
| EV-4 | [Evolith Architecture Reference](https://github.com/beyondnetcode/evolith_arch32), commit `2d396da052a5cd916590de1e251d8d244cbc4088`, HEAD commit 2026-09-21 | MIT, repository `LICENSE` | 2026-09-21 commit date, consulted 2026-11-21 | `reference/core/architecture/adrs/core/0010-multi-tenancy-architecture-strategy.md` and `reference/core/architecture/adrs/nodejs/0012-advanced-authorization-rbac-abac.md`. Used dual-layer tenant isolation, trusted tenant claims and request context, native RLS as a failsafe, tenant-scoped RBAC/ABAC, guard enforcement, and audit expectations. |
| EV-5 | [Evolith Architecture Reference](https://github.com/beyondnetcode/evolith_arch32), commit `2d396da052a5cd916590de1e251d8d244cbc4088`, HEAD commit 2026-09-21 | MIT, repository `LICENSE` | 2026-09-21 commit date, consulted 2026-11-21 | `reference/core/architecture/adrs/core/0045-microservice-extraction-readiness-criteria.md`. Used evidence-based extraction discipline and the 2-of-4 readiness concept as a guardrail. The exact thresholds remain project-specific and are not hard-coded as universal MVP requirements. |
| EV-6 | [Evolith Architecture Reference](https://github.com/beyondnetcode/evolith_arch32), commit `2d396da052a5cd916590de1e251d8d244cbc4088`, HEAD commit 2026-09-21 | MIT, repository `LICENSE` | 2026-09-21 commit date, consulted 2026-11-21 | `src/apps/core-api/README.md`, `docs/guides/evolith-quickstart.md`, root `package.json`, and `.harness/scripts/ci/19-validate-rest-versioning.mjs`, `34-boundary-guard-repository.mjs`, `35-validate-core-health.mjs`, `41-validate-evidence-commands.mjs`. Used the upstream executable structure, versioned REST routes, justified version-neutral health and metrics routes, configuration and startup conventions, envelope and error contract, boundary checks, anti-vacuous scans, and install/build/test command shape. |

## Absorbed, adapted, and retired guidance

| Source material | Disposition in `dev-mvp` | Result |
| --- | --- | --- |
| BMAD architecture spine and invariant test | Absorbed | The skill asks for a blueprint and existing-code sweep, records decisions and deferred items, and fixes only cross-feature invariants. |
| BMAD sequential build workflow | Adapted | The skill uses a backend-specific sequence of scope, architecture, scaffold, data, identity, API/health, first loop, and verification. It does not require BMAD's ticket-tree scripts or interactive approval checkpoints because native skills run in varied repositories. |
| BMAD UX and frontend guidance | Retired for this skill | This is a backend foundation skill. UX work belongs to the product's UX or feature workflow. |
| Evolith Phase 1 lean MVP | Absorbed | One process, one relational database, direct HTTPS, in-memory events, optional cache, and minimal local infrastructure are the baseline. |
| Evolith ADR-0006 sidecar evolution | Absorbed | Milestone 1 is the starting point. Extraction and sidecar activation require evidence and an explicit gate. |
| Evolith ADR-0002 and ADR-0067 | Absorbed | Hexagonal boundaries and module-owned persistence are required. Schema-per-domain is a preferred relational mechanism, not a universal engine mandate. |
| Evolith ADR-0010 and ADR-0012 | Adapted | The skill makes dual-layer tenant isolation and tenant-scoped authorization executable MVP checks. Product-specific identity and policy providers remain replaceable adapters. |
| Evolith ADR-0045 | Adapted | The skill preserves evidence-based extraction decisions but leaves exact thresholds to the adopting project's ADRs. |
| Mature gateway, BFF, Redis cluster, RabbitMQ or Kafka, Dapr mesh, multi-region deployment, and microfrontends in the reference blueprint | Retired from MVP | These are later-stage capabilities. The skill records them as deferred and names activation evidence rather than scaffolding them prematurely. |
| Evolith's Core API domain and tracker-specific contracts | Retired from implementation instructions | They document a different product. Only their structural patterns and executable boundary evidence inform this generic skill. |

## Verification performed

The following checks were run against the source repositories before writing the
skill.

- Confirmed both repositories' HEAD commit IDs and commit dates with
  `git show -s --format='%H%n%ad' --date=iso-strict`.
- Confirmed both repositories publish MIT license text in their root
  `LICENSE` files.
- Read the complete Phase 1 and progressive-evolution sections of the Evolith
  reference blueprint and the complete ADR-0006 decision.
- Read the complete BMAD architecture skill and BMAD build workflow entry point,
  including the step-file rules and ready-for-development standard.
- Inspected the Evolith root package manifest, app and package directory layout,
  Core API README, and Quickstart to ensure the skill names executable project
  structures rather than a purely conceptual architecture.
- Cross-checked each requirement in `SKILL.md` against at least one listed
  source and removed any source-specific product name from the generic workflow.

At initial source-pack creation this skill was source-only, without a registry entry or installer hook. The active AIB route and capability registry now include it; no target application is bundled. Verification of an adopted
project happens when the skill is invoked and must be recorded in that project's
MVP plan.

## 2026-11-22 implementation audit

Audit baseline: AIB main `2afa5f9e6297dbbc09801ffec79922bd731889ee`. The following files were fetched at their fixed commits and their Git blob hashes were recomputed locally; source verification does not count as live host validation.

| Repository | Commit | Implementation path | Verified blob |
| --- | --- | --- | --- |
| `bmad-code-org/BMAD-METHOD` | `e435a22574fe55722841086e5566420178b98df3` | `skills/method/bmad-architecture/SKILL.md` | `394251cd938ba20d23706ff5d51dc9bd2e7984bf` |
| `bmad-code-org/BMAD-METHOD` | `e435a22574fe55722841086e5566420178b98df3` | `skills/method/bmad-build/workflow.md` | `485332be7b037c8bfb292bf465cb58ac1f3c3805` |
| `beyondnetcode/evolith_arch32` | `2d396da052a5cd916590de1e251d8d244cbc4088` | `reference/core/architecture/blueprints/reference-blueprint.md` | `0990734247be8507564907059af024d8ae8239e2` |
| `beyondnetcode/evolith_arch32` | `2d396da052a5cd916590de1e251d8d244cbc4088` | `reference/core/architecture/adrs/core/0006-microservices-transition-sidecar-pattern.md` | `507fec0a8237f1d8df5dfed5fd5763576f6feef8` |
| `beyondnetcode/evolith_arch32` | `2d396da052a5cd916590de1e251d8d244cbc4088` | `reference/core/architecture/adrs/nodejs/0002-clean-architecture-nestjs.md` | `c896c3aabfa7464e2d6d0a8381227bd3023a50d6` |
| `beyondnetcode/evolith_arch32` | `2d396da052a5cd916590de1e251d8d244cbc4088` | `reference/core/architecture/adrs/core/0067-modular-monolith-schema-per-domain.md` | `f0f1d32a105351a4c6031a0c7ba5fb55b5056164` |
| `beyondnetcode/evolith_arch32` | `2d396da052a5cd916590de1e251d8d244cbc4088` | `reference/core/architecture/adrs/core/0010-multi-tenancy-architecture-strategy.md` | `1293d6d1f91bc06794e28d891933f8a2c7e8958c` |
| `beyondnetcode/evolith_arch32` | `2d396da052a5cd916590de1e251d8d244cbc4088` | `reference/core/architecture/adrs/nodejs/0012-advanced-authorization-rbac-abac.md` | `bfc03da6a7b5e778c091cfe941523bf934ec23a4` |
| `beyondnetcode/evolith_arch32` | `2d396da052a5cd916590de1e251d8d244cbc4088` | `.harness/scripts/ci/19-validate-rest-versioning.mjs` | `5369465085213809b361062561ec1f0f88dc28ae` |
| `beyondnetcode/evolith_arch32` | `2d396da052a5cd916590de1e251d8d244cbc4088` | `.harness/scripts/ci/34-boundary-guard-repository.mjs` | `9298f5487538a758882c1341451f2c61a77e32f4` |
| `beyondnetcode/evolith_arch32` | `2d396da052a5cd916590de1e251d8d244cbc4088` | `.harness/scripts/ci/35-validate-core-health.mjs` | `2bc36cc77b7ae45cda348276ddbfd9e44deb6421` |
| `beyondnetcode/evolith_arch32` | `2d396da052a5cd916590de1e251d8d244cbc4088` | `.harness/scripts/ci/41-validate-evidence-commands.mjs` | `f1868d1efcdd8457a5ff9c46c83c4abd0b4210d4` |

The referenced architectural ADR-0006 is explicitly identified as Evolith's source decision, distinct from AIB ADR-0006. The implementation is an Agent workflow for an adopting repository, not a universal prebuilt scaffold. Upstream REST-versioning, persistence-boundary, health and command-evidence check implementations were inspected; their project-specific paths are adapted to actual project tests and build commands. No target application, real database, tenant boundary, deployment or host delivery has been executed in this repository audit; those checks remain NOT_RUN.

**Host boundary:** Claude Code, Codex and Cursor live workflow execution is `NOT_RUN`; deterministic Node contract tests do not prove host invocation, tracker writes, subagent isolation, visual/browser interaction, or production delivery.

### Build step implementation pins

| Implementation path | Commit | Blob |
| --- | --- | --- |
| `skills/method/bmad-build/step-01-clarify-and-route.md` | `e435a22574fe55722841086e5566420178b98df3` | `b646881dfd97bffe28280ec166f887defe69342d` |
| `skills/method/bmad-build/step-02-plan.md` | `e435a22574fe55722841086e5566420178b98df3` | `7feb1cde7f1990c2ba766f69fe2942ec1736fe70` |
| `skills/method/bmad-build/step-03-implement.md` | `e435a22574fe55722841086e5566420178b98df3` | `86fdf1ebcfc0e802bea3f9f881d235d91fbe43b1` |
| `skills/method/bmad-build/step-04-review.md` | `e435a22574fe55722841086e5566420178b98df3` | `618628b461fdf6cd81d76c323bad6c93ec38d2de` |
| `skills/method/bmad-build/step-05-present.md` | `e435a22574fe55722841086e5566420178b98df3` | `ddae88e6791ff4e4309e1c780179cc586004de04` |

<!-- aib-runtime-audit:start -->
## Reviewed capability inventory (2026-11-22)

The following pinned source files were read in this audit and their Git blob SHA values were independently recomputed. Registry PASS checks traceability and file/test references; it does not execute these tests or certify host behavior. Legacy `absorbed` maps to `adopted`; the six current dispositions describe implementation choices without restoring upstream workflow authority.

<!-- aib-capability-ids: ["invariant-spine-and-ready-gate","lean-vertical-backend","module-boundary-and-tenancy","nonvacuous-api-health-verification","recovery-and-final-handoff","mature-infrastructure-deferral"] -->
<!-- aib-source-ids: ["src-7eb1b4cf771cf7d5","src-909bab7f50accffe","src-34e517593035fb44","src-7c457fe2b73256a3","src-2741a95e29a72c1a","src-3fafdb163c031c7a","src-f5db509eaa040cf3","src-515e9b8a33b963c5","src-34ebbffe2bd3e968","src-eedf96264f9852c2","src-b88ab8dfc255d929","src-64dd96384a2ddeb8","src-9921d8cf99683fcc","src-4104b0f99179ff95","src-c637a06bd2d46f82","src-0db24a865452ba6c","src-9af0ebdb596a4de7"] -->

| Capability | Disposition | Implementation kind | Host acceptance |
|---|---|---|---|
| `invariant-spine-and-ready-gate` | adapted | agent-workflow | NOT_RUN |
| `lean-vertical-backend` | adapted | agent-workflow | NOT_RUN |
| `module-boundary-and-tenancy` | adapted | agent-workflow | NOT_RUN |
| `nonvacuous-api-health-verification` | adapted | agent-workflow | NOT_RUN |
| `recovery-and-final-handoff` | adapted | agent-workflow | NOT_RUN |
| `mature-infrastructure-deferral` | not-applicable | agent-workflow | NOT_RUN |

| Pinned upstream source | Git blob |
|---|---|
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-architecture/SKILL.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-architecture/SKILL.md) @ `e435a22574fe55722841086e5566420178b98df3` | `394251cd938ba20d23706ff5d51dc9bd2e7984bf` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-build/workflow.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-build/workflow.md) @ `e435a22574fe55722841086e5566420178b98df3` | `485332be7b037c8bfb292bf465cb58ac1f3c3805` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-build/step-01-clarify-and-route.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-build/step-01-clarify-and-route.md) @ `e435a22574fe55722841086e5566420178b98df3` | `b646881dfd97bffe28280ec166f887defe69342d` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-build/step-02-plan.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-build/step-02-plan.md) @ `e435a22574fe55722841086e5566420178b98df3` | `7feb1cde7f1990c2ba766f69fe2942ec1736fe70` |
| [beyondnetcode/evolith_arch32 / reference/core/architecture/blueprints/reference-blueprint.md](https://github.com/beyondnetcode/evolith_arch32/blob/2d396da052a5cd916590de1e251d8d244cbc4088/reference/core/architecture/blueprints/reference-blueprint.md) @ `2d396da052a5cd916590de1e251d8d244cbc4088` | `0990734247be8507564907059af024d8ae8239e2` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-build/step-03-implement.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-build/step-03-implement.md) @ `e435a22574fe55722841086e5566420178b98df3` | `86fdf1ebcfc0e802bea3f9f881d235d91fbe43b1` |
| [beyondnetcode/evolith_arch32 / reference/core/architecture/adrs/nodejs/0002-clean-architecture-nestjs.md](https://github.com/beyondnetcode/evolith_arch32/blob/2d396da052a5cd916590de1e251d8d244cbc4088/reference/core/architecture/adrs/nodejs/0002-clean-architecture-nestjs.md) @ `2d396da052a5cd916590de1e251d8d244cbc4088` | `c896c3aabfa7464e2d6d0a8381227bd3023a50d6` |
| [beyondnetcode/evolith_arch32 / reference/core/architecture/adrs/core/0067-modular-monolith-schema-per-domain.md](https://github.com/beyondnetcode/evolith_arch32/blob/2d396da052a5cd916590de1e251d8d244cbc4088/reference/core/architecture/adrs/core/0067-modular-monolith-schema-per-domain.md) @ `2d396da052a5cd916590de1e251d8d244cbc4088` | `f0f1d32a105351a4c6031a0c7ba5fb55b5056164` |
| [beyondnetcode/evolith_arch32 / reference/core/architecture/adrs/core/0010-multi-tenancy-architecture-strategy.md](https://github.com/beyondnetcode/evolith_arch32/blob/2d396da052a5cd916590de1e251d8d244cbc4088/reference/core/architecture/adrs/core/0010-multi-tenancy-architecture-strategy.md) @ `2d396da052a5cd916590de1e251d8d244cbc4088` | `1293d6d1f91bc06794e28d891933f8a2c7e8958c` |
| [beyondnetcode/evolith_arch32 / reference/core/architecture/adrs/nodejs/0012-advanced-authorization-rbac-abac.md](https://github.com/beyondnetcode/evolith_arch32/blob/2d396da052a5cd916590de1e251d8d244cbc4088/reference/core/architecture/adrs/nodejs/0012-advanced-authorization-rbac-abac.md) @ `2d396da052a5cd916590de1e251d8d244cbc4088` | `bfc03da6a7b5e778c091cfe941523bf934ec23a4` |
| [beyondnetcode/evolith_arch32 / .harness/scripts/ci/19-validate-rest-versioning.mjs](https://github.com/beyondnetcode/evolith_arch32/blob/2d396da052a5cd916590de1e251d8d244cbc4088/.harness/scripts/ci/19-validate-rest-versioning.mjs) @ `2d396da052a5cd916590de1e251d8d244cbc4088` | `5369465085213809b361062561ec1f0f88dc28ae` |
| [beyondnetcode/evolith_arch32 / .harness/scripts/ci/34-boundary-guard-repository.mjs](https://github.com/beyondnetcode/evolith_arch32/blob/2d396da052a5cd916590de1e251d8d244cbc4088/.harness/scripts/ci/34-boundary-guard-repository.mjs) @ `2d396da052a5cd916590de1e251d8d244cbc4088` | `9298f5487538a758882c1341451f2c61a77e32f4` |
| [beyondnetcode/evolith_arch32 / .harness/scripts/ci/35-validate-core-health.mjs](https://github.com/beyondnetcode/evolith_arch32/blob/2d396da052a5cd916590de1e251d8d244cbc4088/.harness/scripts/ci/35-validate-core-health.mjs) @ `2d396da052a5cd916590de1e251d8d244cbc4088` | `2bc36cc77b7ae45cda348276ddbfd9e44deb6421` |
| [beyondnetcode/evolith_arch32 / .harness/scripts/ci/41-validate-evidence-commands.mjs](https://github.com/beyondnetcode/evolith_arch32/blob/2d396da052a5cd916590de1e251d8d244cbc4088/.harness/scripts/ci/41-validate-evidence-commands.mjs) @ `2d396da052a5cd916590de1e251d8d244cbc4088` | `f1868d1efcdd8457a5ff9c46c83c4abd0b4210d4` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-build/step-04-review.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-build/step-04-review.md) @ `e435a22574fe55722841086e5566420178b98df3` | `618628b461fdf6cd81d76c323bad6c93ec38d2de` |
| [bmad-code-org/BMAD-METHOD / skills/method/bmad-build/step-05-present.md](https://github.com/bmad-code-org/BMAD-METHOD/blob/e435a22574fe55722841086e5566420178b98df3/skills/method/bmad-build/step-05-present.md) @ `e435a22574fe55722841086e5566420178b98df3` | `ddae88e6791ff4e4309e1c780179cc586004de04` |
| [beyondnetcode/evolith_arch32 / reference/core/architecture/adrs/core/0006-microservices-transition-sidecar-pattern.md](https://github.com/beyondnetcode/evolith_arch32/blob/2d396da052a5cd916590de1e251d8d244cbc4088/reference/core/architecture/adrs/core/0006-microservices-transition-sidecar-pattern.md) @ `2d396da052a5cd916590de1e251d8d244cbc4088` | `507fec0a8237f1d8df5dfed5fd5763576f6feef8` |

Full capability, implementation, test, gap and priority rows are in `config/upstream-capabilities.json` and the repository audit matrix.
<!-- aib-runtime-audit:end -->


## 2026-11-25 MVP contract implementation update

- Added `skills/dev-mvp/schemas/mvp-contract.schema.json` and `skills/dev-mvp/scripts/validate-mvp-contract.mjs` for the durable MVP plan or architecture companion.
- The read-only validator checks `MVP-*` identity, `dev-mvp/v1`, blueprint references, runtime, module boundaries, persistence, authentication, tenant isolation, versioned API, live/ready health, first-loop authenticated tenant-scoped read/write/response wording, deferred activation evidence, and verification gates.
- Optional blueprint and prototype baseline files are checked for readability; supplied prototype references are checked against `PAGE`/`STATE`/`EVENT` IDs. The validator does not execute the target service or claim database, migration, HTTP, tenant-isolation, deployment, or host evidence.
- Added `tests/aib-core/mvp-contract.test.mjs` for valid contracts, missing and duplicate foundation evidence, unsupported fields/version, optional input references, prototype drift, read-only CLI behavior, and JSON input.
- The `dev-mvp` route now declares `create`, `update`, and `validate`, stable-ID/read-only interaction metadata, the foundation validator and schema, and a `dev-refine-or-dev-verify` handoff.
- The machine report uses `validationScope: mvp-contract-mechanics` and `hostVerification: NOT_RUN`; target-project execution remains a separate `dev-verify` responsibility.
