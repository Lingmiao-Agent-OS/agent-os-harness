---
name: dev-mvp
description: 在架构蓝图与功能交付之间建立并验证最小可运行的后端基础。适用于产品需要先完成框架、模块边界、持久化、API、认证、租户隔离、健康探针和一个真实端到端用例的场景。
license: MIT
metadata:
  stage: foundation
  outputs: mvp-contract, backend-scaffold, health-check, vertical-slice
  contract: dev-mvp/v1
  intents: create, update, validate
  validationScope: mvp-contract-mechanics
---

# Dev MVP

## Interaction and reference loading

Follow [requirement-clarification.md](../../protocols/requirement-clarification.md) and [host adapters](../../protocols/host-adapters.md). Use natural conversation for open questions; for a real decision, mandatory input or approval, ask one question at a time via the actual host AskUserQuestion or verified equivalent (2–4 meaningful options, recommendation/reason, Other); disclose missing host capability. Routine authorized work needs no repeated approval. Never fake approval or reopen settled decisions without new evidence. Visual Companion is optional when visual explanation improves a decision, with separate consent before launch; it is neither execution evidence nor approval. Retain decision pointers in the existing checkpoint/handoff or canonical artifact, not another ledger.

Start with SKILL.md. Read only the linked reference whose trigger applies, **before** executing that branch; do not preload all references or source-record.md. Core gates remain mandatory. References supplement, never replace, the current authoritative contracts, approval or evidence.

## Purpose

Create a real, deployable backend base that a feature team can extend safely. The
base proves the product can start, authenticate a caller, resolve a tenant,
read and write tenant-owned data, expose a versioned API, and report health.
Keep this stage to one process and the smallest infrastructure that proves those
contracts.

This stage sits after the product blueprint and before normal feature delivery.
It establishes decisions that otherwise get re-made independently by every
feature team. It does not implement a catalogue of future features or a target
microservices platform.

## Activation and inputs

Use this skill when the user asks for a backend foundation, a project bootstrap,
a first working vertical slice, or an MVP base. Start from the repository and
its existing planning artifacts. Read a ticket, PRD, architecture spine,
blueprint, and project context when they exist. Read referenced companions only
when the plan points to them.

The minimum input is a product goal and one concrete user action that can be
proved end to end. If the architecture or feature intent leaves a choice open,
record an explicit assumption in the plan and choose the smallest reversible
option. Do not invent domain features to fill a blank.

Inspect the current repository before changing it. Preserve an existing runtime,
package manager, module layout, test runner, migration tool, and deployment
conventions when they already work. For a greenfield Node and TypeScript
service, use the project's approved NestJS starter or the current verified
starter. Verify the framework and dependency versions against their primary
release documentation before pinning them. Pin exact versions and retain the
repository's lockfile.

## Required outcome

Leave a durable MVP plan or architecture companion in the project's existing
planning location. When no planning location exists, use
`docs/architecture/mvp-base.md`. The document must state the selected runtime,
module boundaries, persistence ownership, request and tenant context, API
contract, authentication mode, health semantics, first vertical slice, deferred
items, and verification evidence.

Before implementation, write the durable MVP plan or architecture companion with a machine-readable contract block. The contract is the plan's structural authority and must contain:

Read [contract example](references/contract-example.md) when writing or validating the plan. Preserve mvpRef/title/contractVersion dev-mvp/v1, blueprintRefs/prototypeRef/runtime, moduleBoundaries, persistence, auth, tenantIsolation, api, health, firstLoop, deferred, verification; stable IDs and deferred activation evidence.
Preserve stable IDs on updates. `blueprintRefs` must point to the approved blueprint or architecture source. Every deferred item carries activation evidence. The contract describes intended foundation boundaries; it does not claim that installation, migration, startup, tenant isolation, HTTP smoke, or deployment have run.

The implementation is complete only when all of these are true.

- A fresh checkout can install, configure, migrate, start, and stop using the
  repository's documented commands.
- The service has one explicit application entry point and a modular-monolith
  boundary. A module owns its use cases, ports, adapters, and persistence
  structures.
- Business rules in the core have no framework, ORM, driver, cloud SDK, or
  transport imports. Dependencies point inward through ports and adapters.
- A migration creates the tables or collections needed by the first loop. The
  migration is repeatable in a clean environment and is tied to its owning
  module.
- An authenticated request obtains a trusted subject and tenant context. A
  caller cannot select a different tenant by changing a body field, query
  parameter, or ordinary header.
- The first loop performs a real authenticated read and write against the
  selected persistence engine. The response is a documented API contract and
  the data is visible only to the owning tenant.
- Liveness and readiness probes are version-neutral and documented. Liveness
  does not require external dependencies. Readiness reports dependency failure
  clearly and returns a non-success status when the service cannot serve the
  first loop.
- Unit tests cover core rules. Integration or contract tests exercise the real
  persistence boundary and tenant isolation. An HTTP smoke test exercises the
  first loop through the public entry point.
- The plan records what is intentionally deferred and the evidence that would
  justify adding each deferred capability.

## Architecture profile

Apply the following profile unless an existing architecture or product ADR
explicitly chooses a compatible variant. If it chooses a different runtime,
keep the invariants and map the adapters to that runtime.

Read [architecture profile](references/architecture-profile.md) before adopting or changing foundation boundaries.

### Process and module boundary

Single modular monolith, bounded contexts, hexagonal infrastructure → application → domain; domain no framework, ORM, transport or cloud SDK. Cross-module writes via approved contract/port/event, not shared persistence/model. Enforce direction with linter/architecture test.

### Persistence and data ownership

Reference one local PostgreSQL for relational use unless adopted compatible alternative. Module-owned schema or documented equivalent, safe parameterized access, validation, UTC/stable IDs and repeatable migration/recovery. Cross-module reporting via projection; no DB per module or distributed transactions.

### Authentication and tenant context

Verified identity port, trusted claims + server membership, tenant-scoped request context/permissions. Local signed dev adapter explicitly nonproduction; public route no hardcoded user/guard bypass. Tenant-owned queries filtered automatically plus native RLS/equivalent failsafe where supported; test both. Reject missing/contradictory context; client tenant ID never authority, no token logging.

### API and error contract

Adopt existing public style, greenfield /api/v1 REST, health outside prefix, schemas/OpenAPI or equivalent, stable safe error codes/correlation/validation, map domain errors at adapter. Idempotency when required; no stack/credentials. Defer gRPC/GraphQL/BFF/gateway/broker until evidence.

### Health, telemetry, and operations

Version-neutral /health/live and /health/ready; live independent of external dependencies, ready checks required dependencies with bounded timeouts and failing status when unavailable. Structured correlation logs, telemetry outside domain, documented migration/start/stop/graceful shutdown. Local compose if justified; in-memory events until evidence for Redis/broker/mesh/distribution.
## Execution sequence

Follow this sequence in one run. Keep the plan current after each completed
step. Do not begin feature work until the foundation gates pass.

Read [foundation execution](references/foundation-execution.md) before implementing a nontrivial slice, migration, identity adapter or real host verification.

### 1. Establish scope and evidence

Inspect blueprint, runtime, one user action, scripts/config/migration/test/deploy, working tree/branch and baseline SHA. Missing blueprint → explicit reversible assumption, not invented domain.

### 2. Select the smallest architecture profile

Record module/direction, persistence/tenant/auth/API/health, first loop and deferred activation; verify primary package sources, exact versions/lockfile.

### 3. Scaffold the runnable service

Single entry point, environment schema/safe config, build/start/graceful stop, missing config clear failure; module layout and pure domain test/boundary check.

### 4. Establish data and tenant boundaries

Owned migration/port/adapter, tenant context and filter before controller. If RLS selected test wrong tenant read/write and policy/session. Run clean real DB migration and integration, not mocks.

### 5. Establish authentication and authorization

Verified identity, membership, permission guard, local dev and real production trust configuration. Test absent/malformed/expired/valid credentials, cross-tenant and same-tenant denial, no leaks.

### 6. Expose the API and health probes

Versioned request/response, validation, safe error/correlation and schema; live/ready tested dependency up/down. Normal service start, not direct controller smoke.

### 7. Build one first real loop

If the first loop includes an approved high-fidelity Web UI, use [the fidelity loop](../../protocols/prototype-visual-fidelity.md): validate its frozen visual baseline and inspect the actual relevant images before implementing the UI. Capture and compare the implemented slice with the same fixtures/state/viewport; leave any unavailable visual or host check BLOCKED/NOT_RUN. Backend-only foundation work is unaffected.

Authenticated real request → tenant/validation/domain rule → module-owned DB write/read → documented response. Happy path, meaningful domain failure and cross-tenant read/write denial. Keep cohesive and small.

### 8. Verify and hand off

Run applicable formatter/lint/type/unit/integration/migration/HTTP smoke and git diff --check; inspect secrets, pinned dependencies, accidental routes, cross-module persistence/framework core imports. Zero-match or unrun commands are unverified; record actual results, revisions, prerequisites/deferred triggers. Hand off to dev-verify with evidence, not feature work before gates pass.
## Contract validation

Run the installed read-only validator on the MVP plan before implementation and again after updating its contract:

```sh
node "${CLAUDE_PLUGIN_ROOT}/skills/dev-mvp/scripts/validate-mvp-contract.mjs" \
  --input docs/architecture/<slug>/mvp-base.md \
  --blueprint docs/architecture/<slug>/architecture.md \
  --prototype-baseline docs/prototypes/<slug>/prototype-baseline.json \
  --json
```

The report uses `validationScope: mvp-contract-mechanics` and `hostVerification: NOT_RUN`. It checks the contract shape, stable IDs, nonempty foundation categories, health/first-loop wording, deferred activation evidence, and optional input-file readability. It does not prove a real service, database, migration, authentication path, tenant isolation, HTTP smoke, or deployment. Those gates require target-project execution and `dev-verify` evidence.

## Review gates

Before declaring the stage complete, inspect the implementation against these
gates.

| Gate | Evidence required |
| --- | --- |
| Runnable base | Clean install, configuration check, migration, start, and stop |
| Architecture | Module map, dependency-direction check, pure domain test |
| Data | Migration and repository integration test against the selected engine |
| Identity | Verified token path, invalid-credential tests, production trust config |
| Tenant safety | Application filter plus native policy where supported, cross-tenant test |
| API | Versioned contract, validation, stable error envelope, HTTP smoke test |
| Health | Live and ready semantics tested with dependency up and down |
| First loop | Authenticated tenant-scoped write and read through the public entry point |
| Handoff | Deferred list with evidence triggers and commands recorded |

If a gate cannot be proved in the current environment, mark it blocked with the
missing evidence and leave a reproducible command. Do not describe an unrun
check as passing.

## Evolution guardrails

Preserve domain core/ports when replacing infrastructure; extract only after explicit adopted architecture and readiness evidence, preserve versioned contract, migrate ownership and retain safe rollback. Do not introduce sidecars/distributed services as speculative MVP requirements. For upstream Milestone 1/strangler/sidecar gates read [extraction guardrails](references/extraction-guardrails.md) only when evaluating extraction.

## Completion report

Report the MVP contract validation result separately from target-project execution. Include the implementation path, first-loop endpoint or command, migration and
health checks, tenant-isolation evidence, and deferred decisions. Include the
baseline and resulting revision when version control is available. State any
unverified gate explicitly and point to the command that will verify it.
