# boundary formats

**Load trigger:** Read when constructing the canonical boundary and docs-impact examples or detailed sections.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

```json
{
  "featureRef": "FEAT-123",
  "title": "A short stable title",
  "behavior": ["BHV-1 ..."],
  "rules": ["RULE-1 ..."],
  "states": ["ST-1 ..."],
  "permissions": ["PERM-1 ..."],
  "exceptions": ["EX-1 ..."],
  "acceptance": ["AC-1 ..."],
  "docsImpact": "none",
  "contractVersion": "dev-refine/v1"
}
```

---

Use this machine-readable frontmatter shape before the explanatory sections:

```yaml
---
featureRef: FEAT-123
contractVersion: dev-refine/v1
docsImpact: api
owner: API owner
affectedPaths:
  - docs/api.md
verification: Run the API contract test.
---
```

---

### Boundary sections

Write these sections in `feature-boundary.md` in this order:

1. **Intent and actors**. Name the user outcome, initiating actors,
   beneficiaries, operators, owning context, and affected external systems.
2. **Scope and non-goals**. State the Feature's boundary, explicit exclusions,
   dependencies, and the behavior that belongs to another Feature.
3. **Behavior**. For each `BHV-N`, state preconditions, trigger, normal path,
   observable result, postconditions, and the data or event that crosses a
   boundary. Keep implementation choices out of this section.
4. **Business rules**. For each `RULE-N`, state the invariant, the objects or
   actors it governs, its source, and the consequence when it is violated.
   Use a stable rule ID when downstream artifacts will cite it.
5. **State model**. For each `ST-N`, name the state, entry condition, visible
   or permitted actions, legal exits, terminal status, and ownership. Include
   a transition table with trigger, guard, resulting state, emitted effect,
   and idempotency or concurrency behavior when relevant.
6. **Permissions**. For each `PERM-N`, provide actor or role, operation,
   resource scope, allow condition, deny condition, and audit expectation.
   Cover tenant, project, or record scope where the repository has one.
7. **Exceptions and recovery**. For each `EX-N`, give the trigger, category,
   observable response, retry or idempotency rule, user or operator message,
   recovery path, and audit effect. Include validation, authentication,
   authorization, not-found, conflict, duplicate, dependency, timeout, and
   partial-failure cases when they apply.
8. **Acceptance scenarios**. For each `AC-N`, write a checkable Given/When/
   Then scenario or an equivalent input, action, expected result, and evidence
   statement. Cover success, first-use or empty data, permission boundary,
   retry or conflict, and destructive or migration behavior when relevant.
9. **Open questions and assumptions**. Give every unresolved item an `OQ-N`
   ID, impact, evidence, owner or decision source, and revisit condition.
   Label inferences `[ASSUMPTION]`, observed code behavior `[OBSERVED]`,
   user-reported behavior `[REPORTED]`, and gaps `[UNKNOWN]`.
10. **Handoff and verification**. Point to the next route, required inputs,
    source references, schema check, and verification status.

`docs-impact.md` contains:

- `featureRef`, `contractVersion`, and the canonical `docsImpact` enum
- the reason the category applies or the evidence for `none`
- affected paths or external contracts
- the exact change needed, its owner, and when it should land
- links to any ADR, API contract, README, changelog, operations, or security
  document that already exists
- a checkable verification step and current status
