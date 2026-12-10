# artifact-diag source record

This record documents the material read before writing the native AIB
`artifact-diag` skill. It is provenance, not a runtime dependency. The skill
was authored on 2026-11-21 UTC and no registry, route, hook, installer, or
third-party configuration was changed by the isolated creator.

## AIB authority

| Source and exact path | Pinned revision | License | Read date | Use |
| --- | --- | --- | --- | --- |
| `docs/decisions/0005-skill-and-hook-simplification.md` | `ripotala2024/lingmiao-marketplace` commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Internal decision record. Repository license was not returned at this revision | 2026-11-21 | Keeps `artifact-diag` as one of three independent artifact skills and retires `aib-diagram-design` as a default entry. |
| `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | Same commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Internal decision record | 2026-11-21 | Enforces source records, `absorbed`/`adapted`/`retired` disposition, one-task authority, docsImpact, evidence statuses, and the boundary between artifacts and Feature/architecture decisions. |
| `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` | Same commit, blob `4b6daad0291cbb03bf03174c547285bec76b98a9` | Internal protocol | 2026-11-21 | Defines the `artifact-diag` purpose, natural-language routing, output evidence, and migration-only status of old flow entries. |

## Existing AIB implementation read

| Exact path | Pinned revision and blob | License | Read date | Extracted capability |
| --- | --- | --- | --- | --- |
| `plugins/lingmiao-ai-bridge/skills/aib-diagram-design/SKILL.md` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`, blob `76a1f42aae371eab8a21a90b90095369850872c2` | MIT frontmatter. This is project source material | 2026-11-21 | Thirteen type selection, style-guide gate, editorial design rules, complexity budget, SVG primitives, variants, taste gate, and single-file HTML output. |
| `plugins/lingmiao-ai-bridge/skills/aib-diagram-design/references/style-guide.md` | same commit, blob `86d34e37a088acd018319cbdcb6c448555d18a4f` | MIT project source | 2026-11-21 | Semantic tokens, typography, contrast, spacing, and node/edge treatments. |
| `plugins/lingmiao-ai-bridge/skills/aib-diagram-design/references/onboarding.md` | same commit, blob `ff1cc1fde447dad1f75360bc2415136cce70d1f0` | MIT project source | 2026-11-21 | Brand token onboarding and the rule to avoid silently shipping the default skin. |
| `plugins/lingmiao-ai-bridge/skills/aib-diagram-design/references/primitive-annotation.md` | same commit, blob `67d7e9db09ef9abcf0a690feed0f6e1eb04a0533` | MIT project source | 2026-11-21 | Annotation callout constraints and readable relationship labels. |
| `plugins/lingmiao-ai-bridge/skills/aib-diagram-design/references/primitive-sketchy.md` | same commit, blob `a279024571497ffb2549f54b0b8941e3fdf2aff7` | MIT project source | 2026-11-21 | Optional hand-drawn treatment. Kept optional and subordinate to technical clarity. |
| `plugins/lingmiao-ai-bridge/skills/aib-diagram-design/references/type-architecture.md`, `type-er.md`, `type-flowchart.md`, `type-layers.md`, `type-nested.md`, `type-pyramid.md`, `type-quadrant.md`, `type-sequence.md`, `type-state.md`, `type-swimlane.md`, `type-timeline.md`, `type-tree.md`, `type-venn.md` | same commit; reference blobs recorded in the repository tree | MIT project source | 2026-11-21 | Type-specific layout, connector, label, cardinality, and anti-pattern rules. The native skill keeps the selection contract and points to these references when present. |
| `plugins/lingmiao-ai-bridge/.claude-plugin/plugin.json` | same commit, blob `f726eb788e43e8a0caeae29c912c6d4bae610300` | MIT project source | 2026-11-21 | Existing provider and plugin metadata. Native artifact-diag does not register a new MCP server or provider. |
| `docs/superpowers/specs/2026-05-10-aib-diagram-design-merge-design.md` and `docs/superpowers/plans/2026-05-10-aib-diagram-design-merge-plan.md` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Internal project documents | 2026-11-21 | Confirmed which reference files were intended to ship and that the old route was a merged skill, not a separate formal task system. |

## External upstream material read

| Repository and exact paths | Pinned version and source date | License | Read date | Material used |
| --- | --- | --- | --- | --- |
| `tsukhani/jclaw`, `skills/diagram-design/SKILL.md` | commit `7053a30ce4d4c37ab9735a3da4fe547db6a352a7`; commit date `2026-11-20T16:10:25Z` | MIT, `LICENSE`, copyright Abundent Sdn Bhd | 2026-11-21 | Reusable selection guide, editorial restraint, one dominant grammar, SVG structure, complexity budgeting, variants, and output checklist. |
| `tsukhani/jclaw`, `skills/diagram-design/references/style-guide.md`, `onboarding.md`, `primitive-annotation.md`, `primitive-sketchy.md`, `type-architecture.md` | same commit and date | MIT | 2026-11-21 | Token source of truth, optional brand onboarding, annotation and sketchy primitives, and architecture-specific relation rules. The other type references were compared in the AIB copy, whose exact paths are listed above. |
| `tsukhani/jclaw`, `README.md` and `LICENSE` | same commit and date | MIT | 2026-11-21 | Repository provenance and license verification. |

No executable diagram script, installer, MCP server, or provider configuration
was required by the upstream skill at the pinned path. The native skill keeps
file generation host-native and records browser validation as optional evidence.

## Capability disposition

### absorbed

| Upstream capability | Native result |
| --- | --- |
| Question-first diagram selection and one dominant grammar | The workflow starts with one reader question and a type-selection table. |
| Thirteen diagram grammars | All thirteen types are named in the native contract with their core grammar. |
| Semantic style guide and brand onboarding | Existing project tokens win. A default skin requires an explicit choice and falls back safely. |
| Editorial restraint and remove test | Nodes, edges, labels, focal accent, and legend are reviewed before output. |
| Inline SVG and standalone HTML | The artifact contract requires embedded CSS, inline SVG, accessible title/desc, and reproducible output. |
| Complexity budgets and overview/detail split | Conservative caps are recorded, with linked overview/detail when exceeded. |
| SVG ordering, masks, typography, and accessibility | Connector-first drawing, opaque label masks, readable fonts, unique IDs, and title/desc checks are required. |

### adapted

| Upstream capability | AIB adjustment |
| --- | --- |
| First-use style-guide pause | Uses the project style guide and AIB's structured user choice. It does not create a hidden persistent session or route. |
| Legacy reference loading | The grammar and visual rules are absorbed inline; historical references are provenance only and never required by the installed Skill. |
| Browser and screenshot review | Playwright evidence is optional and routed through `dev-verify`; absence is recorded as `NOT_RUN`. |
| Output variants and examples | Variants are created only when requested, with a single artifact metadata record. |
| Sketchy and annotation primitives | Optional visual treatments cannot override source fidelity, accessibility, or technical readability. |

### retired

| Upstream or legacy content | Reason |
| --- | --- |
| `aib-diagram-design` name and default invocation | ADR-0005 renames it to `artifact-diag`; old name remains migration-only. |
| Hidden style/session state, personas, and independent route orchestration | AIB `aib:go`, Doctor, and project context own routing and optional components. |
| Copying every legacy reference/template/example into the native Skill | The source record and existing source paths provide traceability without a second bundled system. |
| Unbounded hybrid diagrams, decorative glow/dark-mode defaults, and generic card grids | They conflict with the clarity, restraint, and source-fidelity gates. |
| Any diagram-generated task checklist or project graph authority | Plane / Agent-OS, Feature Spec, Tasks DAG, and `dev-doc` retain their respective authority. |

## Verification

- Frontmatter name is `artifact-diag`, contract is `artifact-diag/v1`, and the
  output is explicitly standalone HTML with inline SVG.
- The skill includes all thirteen route types, source fidelity, docsImpact,
  evidence statuses, migration mapping, and AIB handoff boundaries.
- The source list pins AIB commit/blob references, the external commit/date,
  exact paths, licenses, and retrieval date.
- Absorbed, adapted, and retired tables are present and each disposition maps
  to a native rule.
- No registry, route, hook, task-state, user-rule, or provider file was
  modified by this isolated implementation.

## 2026-11-21 installed-runtime repair

- Source: current native Skill and ADR-0005/0006 on main `5fdca8bd19142c22b8bea0680750f3a61bdb0cd4`, read 2026-11-21.
- Removed the installed Skill dependency on legacy archive references; grammar and style rules are inline.
- Existing upstream versions, licenses and absorbed/adapted/retired records above remain the provenance authority; no new upstream material was introduced.

## 2026-11-25 ADR-0012 implementation increment

Supersedes earlier statements that historical references are provenance-only and that no runtime code is bundled. The 17 references were restored byte-for-byte from AIB `b0e6418f24eff06ae2789cf60d119c67cff48edb` (commit `521aec9053a02d98a4bd8f031cd1369807394428`). Upstream `cathrynlavery/diagram-design` commit `67dbb00176980741a909c84c124f86ef91bbf546`, MIT, copyright 2025 Cathryn Lavery: copied exact blobs under `upstream/diagram-design/`, with LICENSE. See `capability-matrix.md` for file-level pins and evidence boundaries. Static Python checks are now invoked by the Skill workflow; actual test execution and browser verification remain NOT_RUN until recorded. Do not treat bundled motion template as an active renderer or repository metadata as verified upstream implementation.

## 2026-11-25 Archify architecture adapter increment

Upstream review: `tt-a1i/archify` commit `62f3a995eb26ee23f784bdea4a7992340078e9be`, Apache-2.0. The upstream architecture renderer and its transitive closure were inspected, but the full code-analysis workbench, generated 1.5 MB validator, viewer, network brand capture, and Simple Icons catalog were not copied. The selected capability is implemented as an independent internal adapter under `plugins/lingmiao-ai-bridge/skills/artifact-diag/runtime/archify/`.

| Capability | Disposition | Evidence |
| --- | --- | --- |
| Versioned architecture IR shape | adapted | `architecture.schema.json`, `validateArchitecture()`, and the positive/negative Node tests |
| Deterministic grid and dependency-rank placement | adapted | `architecture-renderer.mjs` `layoutComponents()` |
| Orthogonal connectors and stable edge/node hooks | adapted | `routeConnection()` and rendered `data-edge-*` / `data-node-*` attributes |
| Standalone HTML, inline SVG, accessibility, atomic publication | absorbed/adapted | `renderArchitecture()`, `archify-render.mjs`, and the atomic CLI test |
| Geometry P0 gates | adapted | `validateGeometry()`: overlap, explicit viewBox bounds, label overflow, edge crossing, and anchor direction; positive/negative Archify tests |
| Playwright CLI visual capture | adapted | `skills/artifact-diag/runtime/artifact-diag-visual.mjs`, `inspectBrowser({ probe: true })`, evidence schema/validator, isolated sessions and runtime-only artifacts; live browser/semantic review remains a separate gate |
| Generic semantic icons | redrawn | `icons.mjs`; no external icon catalog or network asset |
| Third-party brand marks, network capture, code-analysis modules, viewer | retired from this increment | license and dependency boundary in runtime README/NOTICE |

The renderer was run locally with Node 20 in the isolated workspace: 7 adapter tests passed, including geometry failure cases and atomic preservation. The geometry result is structural evidence only. Browser screenshots and source-fidelity review remain separate evidence and must not be inferred from Node tests.


## 2026-11-25 Playwright visual evidence adapter

The artifact-diag visual companion is now an independent runtime adapter at `skills/artifact-diag/runtime/artifact-diag-visual.mjs`. It consumes an already published candidate HTML file, requires a full candidate SHA, realpath-checks the file inside the project root, preflights the Doctor-managed Playwright CLI/Chromium runtime, and records `PASS`, `FAIL`, `NOT_RUN` or `BLOCKED` using the existing evidence schema. It never calls the installer. Capture artifacts remain under `.aib-runtime/evidence/<run-id>/`; a delivery or review handoff must copy sanitized retained evidence to the project's durable acceptance location. Capture completion without a semantic observation stays `NOT_RUN`, so a screenshot cannot silently become visual approval.
