# business scenario matrices

**Load trigger:** Read before complex lifecycle, permission, exception or documentation-impact analysis.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### 3. Build the behavior map

Start with the user outcome and work through the lifecycle:

- who can initiate the Feature and in what scope
- what preconditions must hold
- what happens on the normal path
- what the user, operator, and other systems can observe
- which data or ownership changes
- which actions are repeatable, reversible, or terminal
- what another Feature must consume or remain unaware of

Use a short scenario to test each boundary. If two plausible readings lead to
different state, permission, data ownership, or exception behavior, leave the
choice as an `OQ-N` until evidence or a decision resolves it.

### 4. Pressure-test states and rules

Construct the smallest state machine that explains the Feature. Include the
initial state, every state visible to a user or operator, legal transitions,
guards, terminal states, and recovery from failed transitions. Test empty or
first-use data, duplicate submissions, retries, concurrent edits, stale
versions, cancellation or deletion, and migration when those conditions are
possible. State `not applicable` with a reason for a scenario that cannot
occur.

Challenge every rule with an example that would violate it. A rule is ready
when a reviewer can tell what should happen, who owns the decision, and how a
test will observe the result.

### 5. Make permissions and exceptions executable

Build a matrix instead of prose-only claims. For every sensitive operation,
show an allowed case and a denied case. State the scope source and whether
the check occurs before data access. Record audit requirements and the
observable response for denial.

For each exception, distinguish an invalid request, an unauthorized request,
an absent resource, a conflict, a duplicate or replay, an unavailable
dependency, a timeout, and a partial failure when relevant. State whether the
caller may retry and what prevents duplicate effects. A generic "handle the
error" line is not an exception contract.

---

### 7. Classify documentation impact

Choose the canonical enum only after behavior, state, permissions, and
exceptions are stable. Use the following meanings:

| `docsImpact` | Use when the Feature changes |
| --- | --- |
| `none` | no durable project or external documentation needs an update |
| `readme` | setup, onboarding, usage, or user-facing explanation |
| `changelog` | a release-note entry or user-visible change summary |
| `adr` | a durable, cross-boundary decision with a real trade-off |
| `api` | a public API, event, CLI, schema, or integration contract |
| `ops` | deployment, migration, monitoring, support, or runbook behavior |
| `security` | authentication, authorization, privacy, secrets, or compliance behavior |

An API or security impact includes the affected contract, compatibility rule,
and verification owner. An ADR impact includes the decision trigger and
alternatives. A `none` decision includes the paths searched and why the
Feature's behavior remains covered by existing documentation.
