# delivery record format

**Load trigger:** Read when constructing or troubleshooting canonical delivery record.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

The record must include:

```yaml
contractVersion: dev-ship/v1
shipRef: SHIP-<stable-id>
featureRef: <Feature ref or null>
bugRef: <Bug ref or null>
taskRefs: [<Task refs>]
featureSpecRef: <canonical Feature Spec path; Feature delivery only>
taskDagRef: <canonical Task DAG path; Feature delivery only>
bugRecordRef: <canonical Bug Record path; Bug delivery only>
sourceCommit: <commit>
reviewRef: <Review Record path>
reviewId: <review id>
reviewResult: PASS | WAIVED
target: pr | release | deploy | handoff
status: PASS | FAIL | SKIPPED | NOT_RUN | BLOCKED
evidenceRefs: [<project-relative retained evidence-index paths>]
docsImpact: none | readme | changelog | adr | api | ops | security
approval: required | granted | not-required | blocked
targetRef: <stable PR, version, or environment identifier>
result: <observed target URL or identifier>
acceptanceRefs: [<required acceptance IDs>]
```
