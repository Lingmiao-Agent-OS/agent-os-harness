# artifact composition

**Load trigger:** Read when drafting or materially updating a particular blueprint artifact; use only its relevant section.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### 1. Product brief

Write `product-brief.md` with the smallest complete product story:

- executive summary
- problem and observed cost of the status quo
- solution and the outcome it changes
- what makes it different, including the alternative of doing nothing
- primary user and any secondary audience that affects the design
- measurable success criteria and counter-metrics where stakes require them
- first-version scope and explicit exclusions
- optional sponsor ask or grounded longer-term vision
- evidence references and unresolved premises

Keep the brief short enough to be read in one sitting. It captures conviction
and scope. It does not become a requirements dump or a technical design.

### 2. Product requirements document

Write `prd.md` at the altitude the project owns. Use stable IDs and retain
them on update:

- `UJ-N` for named user journeys with an entry state, three to five beats,
  value climax, resolution, and relevant failure or edge case
- `FR-N` for checkable capabilities, each linked to a journey or evidence
- `RULE-N` for rules that span multiple capabilities
- `SM-N` for success metrics with current value, target, and the FRs they test
- `OQ-N` for open questions with an owner, due point, and blocked decision

Include document purpose, vision, users and journeys, glossary, features and
requirements, rules, non-goals, MVP scope, success metrics, quality and
constraints, integrations and operations, data and compliance when relevant,
experience and platform when relevant, risks and rollout, decisions, and open
questions. Include only sections that fit the product and explain why a
section was omitted when a reviewer could expect it.

Requirements state user-visible behavior and constraints. They do not choose
an API style, framework, directory layout, or database unless the choice is a
product constraint that the architecture must honor.

### 3. Feature map

Write `feature-map.md` as the single cross-artifact map. Give each capability
an `FEAT-N` ID and link it to:

- `UJ-N` journeys and the `FR-N` requirements it realizes
- prototype pages, states, events, and the approved prototype version
- canonical domain terms and owned data
- interface or integration boundaries
- dependency edges and an outcome-oriented delivery order
- MVP status, deferred status, or an explicit `[UNKNOWN]`
- acceptance evidence that will later be checked by `dev-verify`

Show actors, system boundaries, data ownership, and important state changes in
one compact diagram or table. A feature map is a relationship index. It does
not replace the PRD, architecture, or the later Feature Spec and Tasks.

### 4. Overall architecture

Write `architecture.md` as an overall system contract under ADR-0006. Treat
ADR-0006's native AIB workflow, prototype contract, and downstream `dev-mvp`
handoff as binding constraints. Preserve any stable architecture decisions
already adopted by the project and surface a conflict as an `OQ-N` or explicit
decision instead of silently replacing it. Start with a named paradigm or
state that the paradigm is still open. Record only decisions that
prevent incompatible choices between independently built capabilities.

For every architectural decision use a stable `AD-N` ID and record:

- `Binds` — the boundary or invariant that every affected capability follows
- `Prevents` — the concrete divergence the decision avoids
- `Rule` — the concise implementation-facing rule
- `Status` — `[ADOPTED]`, `[PROPOSED]`, or `[DEFERRED]`
- alternatives and trade-off when the choice is non-obvious

Cover the dimensions owned by the project:

- system context and major boundaries
- dependency direction and integration contracts
- state mutation and consistency model
- shared-data ownership and identity
- domain/module boundaries and key flows
- deployment environments and operational envelope
- security, privacy, reliability, performance, and cost constraints when
  they affect the architecture
- prototype and interface boundaries
- migration, rollout, and rollback constraints when changing an existing
  system
- `Deferred` items and `OQ-N` questions with revisit conditions

For a greenfield or hybrid project with no stronger constraint, carry the
ADR-0006 `dev-mvp` baseline forward so the first real vertical slice can start
without another architecture fork. That baseline is a modular monolith with a
single process and local PostgreSQL, hexagonal module boundaries, module-owned
persistence, tenant-scoped authorization, versioned `/api/v1` REST, stable
health endpoints and error envelopes, and an authenticated tenant-scoped
write/read loop through a real database. Keep gateway, distributed messaging,
gRPC, BFF, and other extraction choices deferred until their evidence gate is
met. If the project already has a different adopted baseline, document the
conflict and preserve the existing decision.

Keep stack, folder tree, and full data shape as seeds unless they are required
invariants. Verify named technology versions and fit before binding them. Use
diagrams for shape and keep prose focused on decisions and boundaries.
