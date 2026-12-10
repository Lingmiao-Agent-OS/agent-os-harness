# reconciliation checklist

**Load trigger:** Read before material contract reconciliation/independent review or troubleshooting coverage.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### Contract checks

- frontmatter contains exactly the required native fields and
  `contractVersion: dev-spec/v1`
- `featureRef` is stable and matches the feature boundary or feature map
- each frontmatter item has one stable ID and a corresponding body section
- behavior, rules, states, permissions, exceptions, and acceptance are
  labelled `[CONFIRMED]`, `[INFERRED]`, `[ASSUMPTION]`, or `[UNKNOWN]` when
  their evidence is not direct
- each acceptance criterion is pass/fail, linked to at least one contract ID,
  and names an evidence route
- every non-applicable category has a reason

### Boundary checks

- every prototype-dependent claim names an approved prototype version and
  page/state/event reference
- every architecture-dependent claim names an architecture or ADR reference
- no new visual behavior, implementation architecture, task, or formal issue
  status was introduced in the Feature Spec
- conflicts are explicit blockers routed to the owning skill

### Domain and scope checks

- terms agree with the project glossary or include a candidate canonical term
  and `_Avoid_` synonyms
- normal, empty or first-use, permission, retry or conflict, and relevant
  deletion or migration cases are covered or marked not applicable
- non-goals prevent scope creep and do not contradict the behavior list
- assumptions and open questions have owners and revisit conditions

### Documentation and evidence checks

- `docsImpact` is one allowed enum value and has a reason
- affected documentation or surfaces and owners are named in the referenced canonical docs-impact companion when impact is not `none`
- brownfield claims include the inspected source commit or version
- commands, tests, prototype checks, and code references are recorded as
  evidence rather than asserted as completed when they were not run
- no acceptance criterion relies only on a zero-match scan or an unverified
  assertion

If a check cannot run in the current environment, mark it `BLOCKED` or
`NOT_RUN`, state the missing evidence, and provide a reproducible next command.
Do not report an unrun check as passing.
