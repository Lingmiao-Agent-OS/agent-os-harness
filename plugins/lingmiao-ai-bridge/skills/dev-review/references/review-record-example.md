# review record example

**Load trigger:** Read when constructing or troubleshooting review.json.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

`review.json` contains:

```json
{
  "contract": "dev-review/v1",
  "reviewId": "REV-2026-0001",
  "scope": {
    "mode": "commit",
    "commit": "1111111111111111111111111111111111111111"
  },
  "provider": {
    "kind": "host",
    "mode": "native",
    "name": "host-review"
  },
  "rulesetVersion": "aib-review/v1",
  "sourceRevision": "1111111111111111111111111111111111111111",
  "reviewableFiles": 1,
  "reviewedFiles": 1,
  "fileCoverage": [{ "path": "src/example.mjs", "status": "reviewed" }],
  "excludedFiles": [],
  "skippedFiles": [],
  "findings": [],
  "disposition": "accepted",
  "reviewRelation": {
    "kind": "initial"
  },
  "durationMs": 120000,
  "cost": {
    "status": "not-reported"
  },
  "result": "PASS",
  "next": "dev-ship"
}
```
