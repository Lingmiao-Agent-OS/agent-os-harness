# evidence format

**Load trigger:** Read when constructing or troubleshooting evidence index structure.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

```json
{
  "evidenceId": "EV-2026-0001",
  "kind": "unit-test|lint|typecheck|build|api|browser|visual|smoke|ci",
  "commandOrUrl": "npm test -- --runInBand",
  "status": "PASS",
  "observedAt": "2026-11-21T00:00:00Z",
  "sourceRevision": "1111111111111111111111111111111111111111",
  "exitCode": 0,
  "acceptanceRefs": ["AC-01"],
  "artifacts": ["artifacts/unit-test.txt"]
}
```
