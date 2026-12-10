# contract example

**Load trigger:** Read when constructing or troubleshooting the canonical MVP contract.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

```yaml
---
mvpRef: MVP-1
title: First authenticated workspace loop
contractVersion: dev-mvp/v1
blueprintRefs:
  - docs/architecture/<slug>/architecture.md
prototypeRef: prototype-v1
runtime: Node.js modular monolith
moduleBoundaries:
  - MOD-1: Workspace module owns the first loop
persistence:
  - DATA-1: Repository and repeatable migration
auth:
  - AUTH-1: Verified identity provider boundary
tenantIsolation:
  - TENANT-1: Trusted tenant context on every query
api:
  - API-1: Versioned public request and error contract
health:
  - HEALTH-1: Live and ready semantics
firstLoop:
  - SLICE-1: Authenticated tenant-scoped write, read, and response
deferred:
  - DEFER-1: Capability plus activation evidence
verification:
  - GATE-1: Reproducible migration, integration, and smoke commands
---
```
