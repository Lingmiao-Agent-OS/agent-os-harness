# dag formats

**Load trigger:** Read when constructing or troubleshooting legacy-compatible Task DAG examples and required fields.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

````markdown
<!-- AIB_TASK_DAG_START -->
```json
{ "contract": "dev-tasks/v1", "tasksRef": "TASKS-1", "featureRef": "FEAT-1", "contractVersion": "dev-tasks/v1", "sourceRefs": ["docs/features/example/feature-spec.md@<commit>"], "statusAuthority": "Plane / Agent-OS", "createdAt": "2026-11-22T00:00:00Z", "tasks": [{ "taskRef": "TASK-1", "result": "A user can save a valid entry", "dependsOn": [], "risk": "medium", "acceptanceRef": ["AC-1"], "executionMode": "native", "status": "NOT_RUN", "verification": ["node --test test/save-entry.test.mjs"] }] }
```
<!-- AIB_TASK_DAG_END -->
````

---

```yaml
taskRef: TASK-01
result: "A user can ..."
dependsOn: []
risk: low | medium | high
acceptanceRef: [AC-01]
executionMode: native | parallel | delegated | human-gated
status: NOT_RUN | BLOCKED | PASS | FAIL | SKIPPED
```
