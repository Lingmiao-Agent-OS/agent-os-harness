# ci observation

**Load trigger:** Read before CI observation, receipt construction or retry.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

## Candidate-bound CI observation receipt

The existing `verificationHandoff` remains the single handoff authority. New
delivery-intent evidence may include an optional `ciObservation` object inside
that handoff; this is a receipt for an Agent/provider observation, not a second
CI state store or a background watcher.

The receipt uses `verify-ci/v1` and binds:

- provider and expected base ref;
- the handoff candidate SHA;
- first and latest observation time;
- poll count, interval and bounded stop condition;
- every observed run ID;
- complete required-check inventory for each observed head;
- a canonical snapshot digest;
- a concrete `resumeAction` whenever the result is not PASS.

A PASS receipt requires two consecutive observations with the same candidate
SHA, complete required checks, successful conclusions and identical snapshot
digests. A changed head, changed base, missing check, incomplete inventory or
provider error invalidates the snapshot and returns the run to observation.

The Agent may classify a failed observation with
`classifyVerificationRetry`. Only `transient-provider` and `queue`
failures receive one automatic retry. The retry keeps the same candidate and
preserves the first observation. Code/test, migration, security, policy,
authentication, permission, schema, head-drift and unknown outcomes route to
the owning stage or remain BLOCKED. The validator never executes a retry and
never turns a completed provider request into PASS by itself.

`validate-evidence.mjs` validates this optional receipt alongside the existing
evidence array and Verify Handoff. Legacy evidence and handoffs without
`ciObservation` remain readable. A handoff with the receipt cannot claim PASS
without the stable snapshot rule.
