# browser audit

**Load trigger:** Read before rendering/audit, resolving visual findings or comparing variants.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### 7. See and review the rendered result

Run the machine contract check against the baseline before opening the page:
`node <plugin-root>/contracts/ui/validate-prototype.mjs --input <baseline.json>`.
A passing contract check confirms references and required fields; it does not
approve visual quality. Open the running route or HTML artifact in a browser.
Use the repository's `skills/dev-prototype/scripts/prototype-audit.mjs` (or the project's equivalent)
to capture the six standard viewport tiers when available, for example:
`node <plugin-root>/skills/dev-prototype/scripts/prototype-audit.mjs --url <http(s)://...> --out <evidence-dir>`.
The audit can find horizontal overflow, missing media dimensions, small touch
targets, missing focus indicators, absent accessible names, heading and
viewport metadata issues, language metadata, console errors, and approximate
contrast. Treat heuristics as leads and pair them with a human review of the
flows and visual hierarchy. Re-render after every fix.

If the project uses TAS, its `/preview` pattern is suitable for a live Markdown
baseline preview. TAS's hypothesis protocol can structure a baseline and
variant comparison. Session tracking and token-budget hooks are optional
operational aids and are not required by this skill.
