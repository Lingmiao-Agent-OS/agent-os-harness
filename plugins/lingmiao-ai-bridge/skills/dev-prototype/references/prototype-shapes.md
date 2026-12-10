# prototype shapes

**Load trigger:** Read before exploring existing/new route variants, logic demo or composing selected variants.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### Existing-route visual exploration

Prefer this shape when a nearby page already exists. Keep the existing route,
data loading, URL parameters, authentication shell, and layout density. Render
several structurally different variants behind a `?variant=` parameter. Use a
fixed prototype switcher only in development. The switcher must be keyboard
operable, preserve the URL, and be removed before a winning variant is promoted.

### New-page visual exploration

Use a new route only when there is no sensible host page. Follow the project's
routing convention and include `prototype` in the route or file name. Keep the
same `?variant=` contract and the same review evidence as an existing-route
prototype.

### Logic and state exploration

Use a self-contained HTML demo when the unresolved question is a state model or
business interaction. Keep the state transition logic in a pure module inside
the page, render the full relevant state after every action, and provide free
play actions plus guided walkthrough tabs. Use domain language in controls and
state labels. Keep the demo in memory so a reviewer can open it directly.

For either shape, a prototype answers one question. Three visual variants are a
useful default. More than five creates noise. A logic demo should include a
happy path, a meaningful edge case, and an action that should be rejected.

When variants are reviewed, allow a composition pass after the first verdict:
record the source variant for each adopted part (for example, `layout=B`,
`navigation=C`, `color=A`) and capture the composed result as a new
`prototypeVersion`. A composition is approved only after the combined page is
re-rendered through the same states and viewport matrix; do not infer that
parts remain compatible from isolated screenshots.
