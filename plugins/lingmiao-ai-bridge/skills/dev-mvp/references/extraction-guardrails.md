# extraction guardrails

**Load trigger:** Read only when considering later service extraction or additional distributed infrastructure.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

## Evolution guardrails

The reference stage is Milestone 1 in Evolith's upstream ADR-0006 (not AIB
ADR-0006, which owns the native workflow). Keep the domain core unchanged
when infrastructure is later replaced. Introduce service extraction only when
an explicit extraction decision is made and the candidate satisfies the
project's readiness criteria. Route extracted traffic through the existing API
boundary using a strangler approach, preserve versioned contracts, and migrate
persistence ownership before deleting the in-process adapter.

Activate sidecars only at the project's documented gate. The Evolith ADR-0006 reference
gate is more than five extracted services, a retry or circuit-breaking need that
exceeds the standard client, or a polyglot integration requiring a uniform
pub/sub abstraction. Keep those concerns out of the MVP process until the gate
is met.
