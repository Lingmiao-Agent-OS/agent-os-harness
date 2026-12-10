# memory closure

**Load trigger:** Read before project-scoped Octop Memory save or retry.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

At diagnosis/repair handoff automatically select reusable verified learning
(root cause, misleading hypothesis, probe pattern, preventive regression,
architectural lesson). Use project-scoped recall as hypothesis hints, not
current evidence. Redact summary and pointers before sending; exclude raw
logs, credentials, private/customer data and conversation history.
Use existing configured providers/octop-memory/save.mjs with --cwd
<project-root> --kind Decision --title <safe-title>, summary via stdin,
--evidence <safe-reference> and stable --session-id derived from bugRef and
summary digest. Check configured project identity/scope first. Only share
cross-project if authorized by existing policy. If matching saved receipt
exists do not save again; on unknown outcome query existing memory or mark
BLOCKED, never blindly duplicate. Do not assume provider guarantees exactly
once. Record retrospective:{status,summaryDigest,receipt,scope} when actual
provider response confirms success; otherwise status NOT_RUN, BLOCKED or
SKIPPED and reason. Do not upload or fabricate receipt if unconfigured;
memory failure never blocks repair or delivery. Agent performs selection
and saving, not deterministic validator or a Hook.
