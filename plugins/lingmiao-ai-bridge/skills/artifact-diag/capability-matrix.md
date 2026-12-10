# ADR-0012 capability inventory

Historical 17 references: exact Git blobs in commit 521aec9053a02d98a4bd8f031cd1369807394428; native Skill loads by type. Historical standalone Web UI is not restored.

Diagram Design revision 67dbb00176980741a909c84c124f86ef91bbf546; source prefix skills/diagram-design/ except root LICENSE. Destination prefix upstream/diagram-design/. Each imported blob was compared to source.

| Source path | Blob | Disposition | Native evidence |
|---|---|---|---|
| LICENSE | 5270ecfc40942fc2da652a7a2f3e687fc6851ba3 | retained | MIT notice |
| scripts/verify_geometry.py | 4431d44b41c41d6bf0ed2d43ce8d05cf2555047d | absorbed | SKILL executable geometry gate |
| scripts/self_check.py | 2306f02192f73b316203557fa2f6541346d1e5c3 | absorbed | SKILL executable static gate |
| assets/template-motion.html | 0e3449e83fe0c7532b06255be819b063b107077b | staged, not enabled | static checker canonical template dependency |
| references/primitives-core.md | df3c2973af2855791fce1a6430daa22b17d4c762 | absorbed | architecture guidance |
| references/layout-budget.md | f550658012d929515ab1325a8a879aa00950842f | absorbed | architecture guidance |
| references/style-guide.md | 4927c1197a0f30e35f52aa821dab307c6b5410bf | staged reference | native project token authority |
| references/type-architecture.md | 139082e743dfa692f064897d2a109c35b94e9a56 | absorbed | architecture guidance |

Remaining Diagram Design types/templates/import/export scripts are inventoried and not implemented; the Archify architecture slice is implemented separately. PNG/PDF Python Playwright paths must not bypass ADR-0008.

Other repository metadata and tree listings checked on 2026-11-25; no additional upstream code imported beyond the reviewed Archify slice:
- tt-a1i/archify: Apache-2.0 repository metadata; multiple renderer and module licenses need file-level review. IR/interactive renderer pending.
- yizhiyanhua-ai/fireworks-tech-graph: MIT metadata; IR, geometry, interactive HTML, motion and semantic scripts inventoried; pending source review and integration.
- Agents365-ai/drawio-skill: MIT metadata; diagram_ir, diagramctl, autolayout and validation scripts inventoried; pending.
- nicobailon/visual-explainer: MIT metadata; technical narrative pending.
- robonuggets/excalidraw-skill: license not returned; no import.
- mismasilfver/excalidraw-skill: MIT metadata; no import.

Repository metadata is not a file-level license assessment. Browser/host evidence remains NOT_RUN until executed. No new global hooks or MCP. Automatic repair execution, full deterministic IR coverage, editable export, interactive adapters, Doctor Python lifecycle and full source capability coverage remain gaps; the Archify IR/renderer slice and deterministic geometry P0 gates are implemented and tested.

## Archify implementation increment (2026-11-25)

The first executable architecture slice is now present at `skills/artifact-diag/runtime/archify/`. It is an internal, dependency-free adaptation of the Archify architecture responsibilities: versioned IR validation, deterministic grid/auto placement, orthogonal routing, deterministic geometry P0 gates, standalone HTML/SVG, and atomic output. Generic icons are self-drawn. The upstream Simple Icons catalog, brand capture, viewer, code-analysis workbench, and generated validator are explicitly excluded. The adapter tests are separate from the historical Diagram Design checker test; visual/browser and host acceptance remain pending.


## Runtime increments (2026-11-25)

| Capability | Disposition | Native evidence |
|---|---|---|
| Deterministic Archify geometry P0 gates | adapted | `runtime/archify/architecture-renderer.mjs`, positive/negative Node tests |
| Playwright CLI visual capture | adapted | `skills/artifact-diag/runtime/artifact-diag-visual.mjs`; existing browser preflight/evidence validator; runtime-only screenshot/snapshot artifacts and semantic review boundary |
