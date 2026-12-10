# decomposition and execution

**Load trigger:** Read before complex decomposition, broad refactor, parallel/delegated or risk/TDD planning.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

## Task decomposition rules

### Preserve the Feature Spec boundary

Split work by a cohesive user or downstream behavior that can own related
requirements as the system evolves. Avoid broad catch-all tasks. A task is a
narrow vertical slice through the layers it needs, and it is independently
demoable or verifiable. Keep schema, API, UI, domain, integration, tests, and
documentation for that slice together when the slice needs them.

Do not turn a Feature Spec into a list of files or technical layers. A task's
`result` describes the observable capability. Its `scope` and `interfaces`
point to the implementation surfaces needed to deliver that result. Internal
class names, framework choices, and step-by-step code belong in implementation
work, not in the Feature Spec.

A wide mechanical refactor is the exception to vertical slicing. Sequence it
as `expand → migrate` batches → `contract`. The expand node preserves the old
path, each migration batch stays green, and contract is blocked by every
migration batch. Do not force a cross-repository rename into unrelated
tracer-bullet slices.

### Size and ordering

Size every task to fit one fresh implementation context. Fold setup,
configuration, and task-local documentation into the task whose behavior needs
them. Split only where a reviewer could accept one deliverable and reject its
neighbor. Keep a task to one result and give it an observable verification.

Use `dependsOn` only for a genuine gate. Check the graph before writing it:

- every dependency names an existing `taskRef`
- no task depends on itself
- the graph is acyclic
- every non-root node is reachable from a root
- independent roots and frontier nodes are visibly identified
- dependency edges reflect data, contract, migration, or review order rather
  than a preferred narrative order

A task can depend on a prior task's published interface or evidence. It must
not depend on a full conversation transcript.

### Acceptance and risk

Assign each node one or more `acceptanceRef` values that point to the Feature
Spec's acceptance items. Every acceptance item must be covered by at least one task, and every task must point to at least one active acceptance item (including a supporting rule through its existing AC). Keep acceptance text in the Feature Spec and
quote only a short pointer in the DAG.

Use `low`, `medium`, or `high` risk. Consider user-visible breakage,
permissions, data migration, external side effects, security, irreversible
changes, and cross-module coupling. A high-risk task must use `human-gated` or
record why the adopted execution mode is safe and what review gate applies.
An unresolved risk is `BLOCKED`, not an optimistic `low`.

### TDD and verification

Every implementation task must carry a local verification plan. Unless the
Feature Spec explicitly marks the work as generated or configuration-only, the
plan follows this cycle:

1. Write one minimal behavior test that should fail.
2. Run it and record the expected failure for the missing behavior.
3. Implement the smallest change that makes that test pass.
4. Run the focused test and the repository's full test command.
5. Refactor only while green, then repeat for the next behavior.

Use real behavior in tests. Mocks require a documented reason. A task is not
ready for `PASS` because a test was written or because a focused test passed
while the full suite failed. Record commands, outcomes, and evidence references
for `dev-verify`.

### Parallel and delegated execution

Only parallelize nodes that are independent in both the DAG and the working
state. Before dispatching, check for shared files, migrations, generated
artifacts, environment ports, and mutable external resources. Give each worker
its taskRef, source pointers, acceptance refs, constraints, and expected
handoff. Use a fresh context for delegated work. Integrate results on the
project's integration branch, resolve conflicts centrally, and run the full
suite after the frontier changes.

A failed or partial worker does not advance dependants. Keep the node `FAIL` or
`BLOCKED`, attach the evidence, and update the graph only after a corrective
run or an approved change to the Feature Spec. Never mark a task complete from
an agent's narrative without checking the resulting state.
