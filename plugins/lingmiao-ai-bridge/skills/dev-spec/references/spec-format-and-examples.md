# spec format and examples

**Load trigger:** Read when constructing/updating canonical Feature Spec frontmatter, section shape or wording acceptance examples.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

```yaml
---
featureRef: FEAT-<stable-id>
title: <short feature title>
behavior:
  - "B-1: <observable behavior>"
rules:
  - "R-1: <business or invariant rule>"
states:
  - "S-1: <state and transition meaning>"
permissions:
  - "P-1: <actor and allowed operation>"
exceptions:
  - "E-1: <failure, conflict, or recovery behavior>"
acceptance:
  - "AC-1: <Given/When/Then criterion and evidence route>"
docsImpact: none
contractVersion: dev-spec/v1
---
```

---

The body gives the evidence and detail needed to review that contract. Use this
order so a builder can read it without reopening the conversation:

1. `## Outcome and scope` — user or system outcome, actors, in-scope behavior,
   non-goals, and success signal.
2. `## Traceability` — feature-boundary path and version, source commit,
   prototype version and page/state/event references, architecture or ADR
   references, glossary references, and repository evidence.
3. `## Behavior` — the `B-N` items with observable inputs, outputs, and
   side-effects that are part of this feature.
4. `## Rules` — the `R-N` invariants and business rules, including ordering,
   uniqueness, idempotency, consistency, or retention constraints when
   relevant.
5. `## States and transitions` — the `S-N` states, legal transitions, entry
   conditions, terminal states, and recovery transitions.
6. `## Permissions` — the `P-N` actors, scope, allowed actions, denied
   actions, and authorization evidence.
7. `## Exceptions and recovery` — the `E-N` failure, validation, timeout,
   conflict, retry, unavailable dependency, deletion, and migration behavior
   that the feature owns.
8. `## Acceptance criteria` — the `AC-N` Given/When/Then criteria, each linked
   to the IDs it proves and naming the evidence route. Keep this as the only
   acceptance list for the feature.
9. `## Prototype contract` — approved version, covered surfaces, referenced
   states/events/copy, and any explicit prototype gap or blocker.
10. `## Architecture contract` — adopted decision IDs and invariants this
    feature follows. Record a blocker when the feature would require an
    architecture change.
11. `## Data and API boundaries` and `## Non-functional obligations` — applicable data semantics, interface and quality requirements, with existing ID and AC references; no physical schema or new architecture; explain important inapplicability.
12. `## Documentation impact` — the required `docsImpact` value, affected
    documents or API/operations/security surfaces, owner, and handoff note.
13. `## Assumptions and open questions` — labelled assumptions, unknowns,
    owners, revisit conditions, and blockers.
14. `## Handoff` — approval status, verification prerequisites, and the next
    native route, normally `dev-tasks`.

### Behavior and rule wording

Write behavior as an externally testable contract. Prefer a concrete actor,
trigger, observable result, and relevant scope over implementation terms.

```text
B-1 [CONFIRMED] A member can submit a draft from the approved editor state.
R-1 [CONFIRMED] A submission is accepted at most once for the same revision.
S-1 [CONFIRMED] A draft moves to submitted only after a successful submission.
P-1 [CONFIRMED] Only a member of the owning workspace may submit its draft.
E-1 [CONFIRMED] A stale revision returns the conflict outcome and leaves the
 draft unchanged.
```

Keep an implementation choice out of these lines unless the architecture or
product boundary makes it an explicit constraint. A route, table, class, or
framework can appear in traceability as existing evidence, but it is not a
feature requirement by itself.

### Acceptance criteria

Use one criterion per independently checkable outcome. A criterion should name
the precondition, action, observable result, and evidence route.

```text
AC-1 [B-1][R-1][S-1][P-1]
Given a member has an editable draft in the owning workspace
When the member submits the current revision
Then the submission succeeds once, the draft is in `submitted`, and the
result is visible through the approved product surface.
Evidence: integration or browser acceptance at the normal entrypoint.
```

Do not use vague criteria such as "works as expected", implementation steps,
or a checklist of files to edit. Include criteria for meaningful denied or
failed paths, and include the prototype state or architecture contract when
the behavior depends on either.
