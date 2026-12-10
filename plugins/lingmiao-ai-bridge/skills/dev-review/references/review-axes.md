# review axes

**Load trigger:** Read before specialist/strict/adversarial passes or unfamiliar contract boundaries.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

## Step 4: Review the complete candidate

Read the whole diff and relevant surrounding code before reporting findings.
Run independent passes with separate headings in the report. Parallel reviewer
agents may be used when the host supports them, but they receive only the
candidate, requirements, standards, and explicit read-only instructions.

### Standards and maintainability

Check documented conventions first. Then use the following as labelled judgement
calls, never hard violations when repository standards disagree:

- unclear names, duplicated logic, feature envy, data clumps, primitive
  obsession, repeated conditionals, shotgun surgery, divergent change,
  speculative generality, message chains, middle-man delegation, and refused
  inheritance
- unnecessary abstraction or dependency, dead paths, and avoidable complexity
- incompatible interfaces, migration/rollback gaps, and unowned side effects

### Contract and scope

Compare implementation with every requirement and acceptance ID. Report missing or
partial behavior, incorrect behavior, unauthorized scope, and behavior removal.
Quote the requirement and the changed code. A requirement that cannot be traced
is `NOT_RUN` or a finding, never an assumed PASS.

### Security and adversarial pass

Inspect authentication and authorization subjects, tenant boundaries, secret
handling, input validation, injection, redirects, filesystem/process boundaries,
privacy, retries, destructive actions, and spend/rate limits. Follow changed
values to the enforcement point. Missing input, timeout, unreadable evidence, or
an empty result must not silently become a pass. Review state machines by every
kind × action cell when a pending/approval/status path changes.

### Tests and repository behavior

Check that changed public behavior has meaningful coverage for success, invalid
input, denied access, duplicate/replay, conflict, timeout, retry, concurrency,
and recovery where relevant. Flag weak mocks, assertion-free probes, test-only
seams, order dependence, and missing negative-path coverage. Testing findings are
review findings. Executable proof remains the `dev-verify` responsibility.

### Documentation and integration

Check root and affected docs, API/event/CLI contracts, migrations, release notes,
configuration, and operational runbooks. Report an `INFORMATIONAL` documentation
finding with the owner and `docsImpact` when behavior changed without its required
update. Do not edit those documents in this run.

---

## Completion checks

- review mode and fixed refs are captured
- the candidate is non-empty and the complete file inventory is accounted for
- OCR preview and rule provenance are recorded, or the fallback is marked
- requirements and standards sources are identified, with missing Spec stated
- every finding has a changed-code anchor, evidence, severity, confidence, and
  recommendation
- security, state, test, docs, and scope checks were considered
- no code, test, configuration, project doc, branch, or task state was mutated
- a consumed verification evidence index is present or its `dev-verify` handoff
  is explicit
- result and next route are explicit
