# validation commands

**Load trigger:** Read before running blueprint validators, reviewing a material architecture change or reconciling an update.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

## Reconciliation and validation

Run the native read-only blueprint-set gate before semantic review:

```bash
node <installed-aib-root>/skills/dev-blueprint/scripts/validate-blueprint-contract.mjs --input docs/product/<slug>/blueprint-set.json --json

# Create: no previous baseline is supplied.
node <installed-aib-root>/skills/dev-blueprint/scripts/validate-blueprint-set.mjs \
  --brief docs/product/<slug>/product-brief.md \
  --prd docs/product/<slug>/prd.md \
  --feature-map docs/product/<slug>/feature-map.md \
  --architecture docs/architecture/<slug>/architecture.md \
  --contract docs/product/<slug>/blueprint-set.json \
  --json

# Update: add --previous-root only when the committed previous set exists.
node <installed-aib-root>/skills/dev-blueprint/scripts/validate-blueprint-set.mjs \
  --brief docs/product/<slug>/product-brief.md \
  --prd docs/product/<slug>/prd.md \
  --feature-map docs/product/<slug>/feature-map.md \
  --architecture docs/architecture/<slug>/architecture.md \
  --contract docs/product/<slug>/blueprint-set.json \
  --previous-root docs/product/<slug>/previous \
  --json
```

For a first `create`, omit `--previous-root`; the validator only applies stable-ID preservation when an explicit previous set is supplied. For an `update`, pass the committed previous set explicitly; a missing or incomplete previous root is a blocking validation error.

The set gate reports `validationScope: blueprint-set-mechanics`; the manifest gate reports `validationScope: blueprint-contract-mechanics` and
`hostVerification: NOT_RUN`. It checks that the four artifacts exist, are
non-empty, preserve stable IDs, and reference one another without broken
journey, requirement, feature, prototype, or architecture links.
It does not judge product strategy, rule quality, current technology fit, or
human approval. For `validate` intent, write the report only to the caller's
requested destination; never overwrite the source documents.

Run the native architecture gate as the second mechanical check:

```bash
node <installed-aib-root>/skills/dev-blueprint/scripts/validate-blueprint.mjs --input docs/architecture/<slug>/architecture.md --json
```

Use `## AD-N. <title>` headings (positive integer IDs). Preserve established zero-padded IDs such as `AD-001` on updates; numeric aliases such as `AD-1` and `AD-001` cannot coexist as separate decisions. Numeric ordering and uniqueness remain mandatory. For new sets prefer unpadded IDs. Require nonempty `Binds`, `Prevents`, `Rule`, and
`Status: [ADOPTED|PROPOSED|DEFERRED]` field lines for each decision. When declaring
a `## Stack` table, include `Name` or `Technology` and `Version` columns with
explicit versions. The gate rejects empty architectures, reused or descending
IDs, missing fields, unresolved placeholders and unpinned versions. It does not
rewrite artifacts. `PASS` is limited to `architecture-mechanics`; meaningful
rules, requirement coverage, approval and current technology fit still need
the review below. Real host acceptance remains `NOT_RUN` until exercised.

Before handing off to `dev-mvp`, run this checklist:

- every brief claim names an evidence reference or is labelled
  `[ASSUMPTION]`
- every `FR-N` traces to a `UJ-N` or an explicit product constraint
- every journey beat that needs the product has at least one `FR-N`
- non-goals and MVP exclusions are explicit
- terms in the PRD, feature map, and architecture match the glossary
- every `FEAT-N` maps to its requirements, prototype states, domain terms,
  boundaries, and dependencies
- every `AD-N` is justified by an incompatible-choice risk and a real trade-off
- all architectural dimensions are decided, deferred, or represented as an
  open question
- prototype version, page list, responsive states, interaction events, and
  approval evidence are recorded when a prototype exists
- no duplicate Feature Spec, Task DAG, issue tracker state, or implementation
  plan was created
- sources, versions, research freshness, assumptions, and verification steps
  are recorded
- the blueprint-set gate returns `PASS` before handoff, or its exact
  `FAIL`/open blockers are carried forward with the affected artifact and ID

Report unresolved blockers with the exact artifact, ID, and decision they
block. Do not mark the blueprint complete while a required input is unknown.

For a material architecture change or a high-risk boundary, give a fresh
reviewer the four blueprint artifacts, their source pointers, the adopted
decisions and the relevant code evidence. Ask it to report only located
coverage gaps, conflicting invariants, unenforceable Rules, missing operational
dimensions and failure/rollback risks. Reconcile each finding before handoff;
the author resolves clear mechanical defects directly. If independent context
is unavailable, record that gate as `NOT_RUN` and label any inline check as
self-review. Do not import BMad personas, scripts, HTML report launchers or
ticket lifecycle to obtain this independent review.
