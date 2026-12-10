# boundary validation

**Load trigger:** Read before boundary-set/single-contract validation or material independent review.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

### 8. Produce and review the boundary

Write the two output files, then read them as a cold implementer and a
verification reviewer. Reconcile conflicts with the source artifacts. Keep
the exact contract block synchronized with the explanatory sections.

For a material unresolved boundary or a high-risk permission/recovery change,
use an independent reviewer when the host supports one. Give it only the
boundary, named source files, consumer, settled constraints and one pressure
angle (for example abuse cases or failed transitions), not the author's full
conversation. Request at most five located findings and proposed revisions;
the reviewer edits nothing and does not start a second workflow. Verify each
finding against the source, record grounds for setting one aside, and put a
finding that challenges an approved premise back to its decision owner. If
subagents are unavailable, label a second self-pass as such; it is not an
independent review. The BMAD method catalog and persona engine are not required.

Run the installed read-only boundary-set validator before the single-contract validator:

```sh
node "${CLAUDE_PLUGIN_ROOT}/contracts/feature/validate-feature-set.mjs" \
  --boundary docs/features/<feature-slug>/feature-boundary.md \
  --docs-impact docs/features/<feature-slug>/docs-impact.md \
  --feature-map docs/product/<slug>/feature-map.md \
  --prototype-baseline docs/prototypes/<slug>/prototype-baseline.json \
  --json
```

The set report uses `validationScope: feature-boundary-set-mechanics` and `hostVerification: NOT_RUN`. It checks cross-file IDs, documentation-impact consistency, optional Feature Map linkage, and optional `PAGE`/`STATE`/`EVENT` references. It does not approve semantic completeness, user decisions, architecture agreement, or host execution. `validate` intent is read-only and must never overwrite either source file.

Run the installed native contract validator on `feature-boundary.md`:

```sh
node "${CLAUDE_PLUGIN_ROOT}/contracts/feature/validate-feature.mjs" --input docs/features/<feature-slug>/feature-boundary.md --json
```

Use the actual plugin installation path on hosts without `CLAUDE_PLUGIN_ROOT`.
The read-only validator checks the fixed YAML/JSON contract, version, stable IDs,
duplicates, non-empty acceptance and reasons for non-applicable categories. Its
`machine-contract` result does not prove semantic completeness, approval, or
prototype/architecture agreement. Confirm that every rule, state, permission, exception, and
acceptance ID has a source or an explicit `[ASSUMPTION]` or `[UNKNOWN]` label.

Record the boundary-set report and the single-contract report as separate evidence. A `PASS` only covers the named mechanical scope; semantic completeness, prototype/architecture agreement, approval, and host execution remain separate.

Record `PASS`, `FAIL`, `BLOCKED`, or `NOT_RUN` with the command or review
scope in the handoff. A blocked question that affects behavior, state,
permission, data ownership, security, or recovery prevents a `ready` status.
