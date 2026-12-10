# architecture profile

**Load trigger:** Read before adopting or changing foundation architecture, data, tenant, API or operational boundaries.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### Process and module boundary

Start with a single modular-monolith process. Define modules by bounded context
or capability, not by transport or database table. Keep the first loop in one
module and expose only its application contract to other modules. Cross-module
writes go through a use case, port, domain event, or approved read model. Do not
use a shared service locator or a shared mutable domain model.

Use the hexagonal direction `infrastructure -> application -> domain`.

- The domain contains entities, value objects, domain events, and port
  interfaces. It has no framework imports.
- The application layer contains use cases and transaction orchestration. It
  may use the framework's dependency injection boundary when the project
  requires it, but it must not import a concrete persistence or transport
  adapter.
- Infrastructure contains controllers, serializers, guards, middleware,
  migrations, ORM mappings, external identity adapters, and concrete port
  implementations.

Enforce the direction with the repository's boundary linter or an equivalent
compile-time check. Add a small architecture test when the repository has no
such check.

### Persistence and data ownership

Use one local relational database instance for the first deployment when the
product needs relational transactions. PostgreSQL is the reference choice in
the source architecture. Keep one logical persistence area per module. A
PostgreSQL schema per module is preferred when supported. A table prefix,
separate migration namespace, or database role is acceptable when the selected
engine cannot provide schemas, but document the choice.

A module may select only its own persistence structures. Cross-module reporting
uses an explicit projection or read contract. Do not add a database per module
or a distributed transaction in this stage.

All externally supplied values are validated at the adapter boundary. Use
parameterized queries or the ORM's safe query API. Store timestamps in UTC and
use stable identifiers. Keep a migration and a rollback or recovery note for
any destructive change.

### Authentication and tenant context

Make authentication a real request boundary in the first loop. Put external
identity behind an `IdentityProvider` or equivalent port. A development adapter
may issue signed local tokens with an explicit non-production configuration,
while production uses the selected IdP adapter. Do not use a hard-coded user or
bypass guard in the public controller.

Resolve tenant identity from verified claims and trusted server-side membership
state. Carry it through a request-scoped context such as `AsyncLocalStorage`
or the equivalent mechanism for the runtime. Authorization is evaluated inside
the active tenant. Roles and permissions are tenant-scoped, and privileged
cross-tenant operations are separate, explicit contracts with an audit trail.

Apply two isolation layers.

1. Persistence adapters automatically constrain every tenant-owned query by the
   active tenant identifier.
2. When the database supports it, enable native row-level security or an
   equivalent session policy as a failsafe. Exercise both layers in integration
   tests. The native layer never replaces the application filter.

Reject a missing or contradictory tenant context. Never accept a client tenant
identifier as authority. Avoid logging tokens or sensitive claims.

### API and error contract

Expose the first loop through the product's public API style. For a greenfield
HTTP service, use versioned REST under `/api/v1` and keep health endpoints
outside the version prefix. Define request and response schemas at the
transport boundary and publish an OpenAPI document or the repository's
contract equivalent.

Use one error envelope with stable machine-readable codes, safe messages, a
correlation identifier, and validation details. Map domain errors to transport
status codes in the adapter. Keep internal stack traces and credentials out of
responses. Add idempotency handling only when the first loop can be retried
safely and the product requires it.

Internal gRPC, GraphQL, a BFF, an edge gateway, or a message broker is deferred
until a second client channel, an external partner, or a measured integration
need justifies it. If a contract must prepare for extraction, define a port or
versioned contract now and keep the in-process adapter.

### Health, telemetry, and operations

Provide version-neutral endpoints such as `/health/live` and
`/health/ready`. Liveness proves the process event loop is responsive. Readiness
checks the dependencies needed by the first loop, applies bounded timeouts, and
returns a failing status while a required dependency is unavailable.

Emit structured logs with request and correlation identifiers. Add trace
context at the HTTP boundary when the repository already has telemetry support.
Keep observability behind adapters or interceptors so the domain remains free of
SDKs. Document startup configuration, migration order, graceful shutdown, and
how to inspect readiness failures.

Use a local compose file only when it is the repository's established practice
or a dependency cannot be run directly. An in-memory event bus is sufficient
for domain events in this stage. Add Redis, RabbitMQ, Kafka, Dapr, a gateway, a
service mesh, or multi-region deployment only after a stated need and evidence.
