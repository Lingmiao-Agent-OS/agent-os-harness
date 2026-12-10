# record examples

**Load trigger:** Read when constructing or troubleshooting Bug Record and diagnosis evidence shapes.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

```yaml
bugRef: BUG-...
category: defect | regression | ci | browser | production | performance | integration | migration | concurrency | intermittent | security | data | timeout | partial-failure
severity: low | medium | high | critical
symptom: "the observed user or system failure"
environment: {}
reproductionEvidence: []
minimalRepro: "smallest scenario that still fails"
hypotheses: []
probes: []
rootCause: null
fixCommit: null
regressionEvidence: []
remainingRisk: []
```

---

```yaml
evidenceId: EVID-...
kind: test | command | ci | browser | production | performance | trace | review
commandOrUrl: "exact command or URL/method"
status: PASS | FAIL | SKIPPED | NOT_RUN | BLOCKED
observedAt: "ISO-8601 UTC"
sourceRevision: "full source SHA; fix SHA for regression evidence"
exitCode: 0 # actual command exit; required for a passing command check
reason: "required for FAIL/SKIPPED/NOT_RUN/BLOCKED"
artifacts: ["relative/path/to/safe-artifact"]
```

---

```markdown
### EVID-001 — <short label>

- Kind: `test`
- Command or URL: `<exact invocation>`
- Status: `FAIL`
- Observed at: `2026-11-21T00:00:00Z`
- Artifacts: `evidence/001/`
- Expected → observed: <safe summary>
- Reproduction/reset: <exact setup and cleanup>
- Revision/runtime: <commit and versions>
- Redaction or coverage limits: <explicit or `none recorded`>
```
