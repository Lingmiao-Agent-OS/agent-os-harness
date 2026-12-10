# design provider

**Load trigger:** Read before querying or persisting optional UUPM design guidance.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### 4. Select design guidance

When a design direction is needed, query the project's existing design system
first. UUPM can provide a local, searchable fallback for styles, palettes,
typography, UX, motion, icons, charts, and stack guidance. Use its full script
path from the installed skill rather than assuming a current directory. Use
the smallest query that matches the question. Retry once with a narrower query
when a result is empty or off-topic, then label fallback guidance as
unverified. Do not persist a zero-result recommendation.

For a new visual direction, generate a design system and persist it only when
the project has no existing authoritative tokens. Read an existing
`design-system/<slug>/MASTER.md` before deciding whether an overwrite is
needed. Page overrides may refine the master but do not silently replace it.
Record the UUPM release, query, output path, and source freshness in the
baseline. Keep UUPM optional and do not add it as a runtime dependency.
