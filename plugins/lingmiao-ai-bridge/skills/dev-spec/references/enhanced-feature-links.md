# enhanced feature links

**Load trigger:** Read before writing, updating or validating the feature-links/v1 block and bound upstream sources.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

## Enhanced association contract (compatible dev-spec/v1)

New or updated Markdown specs include one delimited JSON link block in Traceability. It is metadata in the same canonical document, not a second spec, approval or status ledger. Use exact current source hashes (`sha256` over UTF-8 content as read, no newline normalization). For `uiFidelity`, use `featureSourceDigest('uiFidelity', content)` from the installed validator: the digest binds only its design fields (version, baseline ref, target profiles, overlay catalog, native dialog policy), not evolving implementation references, replay/visual evidence or implementation approval. The approved prototype remains mandatory; UI implementation evidence may be PENDING until Verify. The following is illustrative (omit prototype for non-UI features, explain in prose):

<!-- Example only: use the actual delimiters on their own lines in the produced spec. -->

~~~text
<!-- AIB_FEATURE_LINKS_START -->
```json
{
  "version": "feature-links/v1",
  "sources": [{"kind":"boundary","sha256":"<64 lowercase hex>"},{"kind":"docsImpact","sha256":"<64 lowercase hex>"}],
  "acceptance": [{"id":"AC-1","covers":["BHV-1","RULE-1"],"evidenceRoute":"real API integration","profiles":[]}],
  "retired": [],
  "upstream": [{"ref":"prd.md#FR-2","disposition":"mapped","targets":["BHV-1"],"reason":"feature scope"}]
}
```
<!-- AIB_FEATURE_LINKS_END -->
~~~

Use kinds `boundary`, `docsImpact`, `featureMap`, `prototype`, `uiFidelity`, `blueprint`, `discovery`, `openQuestions`, `mvp`, `architecture`, `prd`, `brief` for explicit linked inputs (one each; include boundary and docsImpact for this set). Additional sources are cited in Traceability. If UI applies include `prototype: {version, profiles:[{id,status}], refs:["PAGE-1","STATE-1","EVENT-1","OVERLAY-1"]}` with all four profiles; AC `profiles` declares the relevant actual targets and `prototypeRefs` lists the applicable PAGE/STATE/EVENT/OVERLAY IDs from the top-level `prototype.refs`. Each UI AC with target profiles needs explicit prototype references, and every declared in-scope profile and prototype ref must have AC coverage. Non-UI ACs omit `prototypeRefs` or use an empty array. No claims that the mechanical links alone prove semantic coverage. For retired entries use `{id,reason}` plus full rationale in the body. For upstream entries use `mapped`, `inherited`, `not-applicable`, or `deferred`, with valid active `targets` when mapped and explicit reason for every row. Blocking items remain in existing questions and prevent approval; do not put unresolved rules in the active contract. Each active contract ID and AC is present in the explanatory section, with explicit Given/When/Then (or equivalent) and evidence route for ACs. Do not count example fences or retired IDs as active. Use one block only, no copied requirements or duplicated acceptance text.

Run strict `validate-feature.mjs --input <feature-spec.md> --enhanced --json` (optionally `--previous <previous approved spec>`), then `validate-feature-set.mjs --boundary <feature-boundary.md> --docs-impact <docs-impact.md> --spec <feature-spec.md> [--feature-map <file>] [--prototype-baseline <file>] [--ui-fidelity <file>] [--blueprint <manifest>] [--discovery <file>] [--open-questions <file>] [--mvp <file>] [--architecture <file>] [--prd <file>] [--brief <file>] --json` with all declared source files. Declare and bind each applicable source (other related ADRs/decisions may remain exact source pointers). For a profile narrowed from the product baseline include `reason` and link the scope approval; never broaden unapproved scope. Narrative entries begin with their stable ID (plain line, list or `### ID`) so the association check distinguishes definitions from examples. Every active requirement has an explicit upstream/decision link. Legacy specs remain readable through the original structural gate; enhanced results explicitly distinct. Compare the real previous content when updating; never claim history checked when absent. Hash the complete approved spec and pass `feature-spec-sha256:<digest>` in existing DAG sourceRefs; downstream evidence carries `featureSpecDigest`, and applicable platform `targetProfile`. Recompute before use; if changed, reconcile the DAG and verify affected acceptance, retain historical evidence without treating it as current. No mechanical check establishes semantic truth, approval or host execution.
