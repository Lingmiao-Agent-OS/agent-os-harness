# artifact-ppt source record

This record documents the upstream material read before writing the native AIB
`artifact-ppt` skill. The staged skill is an adaptation and does not vendor
upstream runtime files. Retrieval and verification were performed on
2026-11-21 UTC.

## Exact sources read

| ID | Exact source path | Pinned version and source date | License | What was read and used |
| --- | --- | --- | --- | --- |
| AIB-ADR5 | `docs/decisions/0005-skill-and-hook-simplification.md` in `ripotala2024/lingmiao-marketplace` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`, read 2026-11-21 | Internal decision record. Repository license was not exposed at this revision. | `artifact-ppt` is the single presentation artifact entry. The old `aib-ppt` entry is migrated to `artifact-ppt`, while provider and optional-component boundaries remain explicit. |
| AIB-ADR6 | `docs/decisions/0006-aib-native-prototype-driven-workflow.md` in `ripotala2024/lingmiao-marketplace` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`, read 2026-11-21 | Internal decision record. Repository license was not exposed at this revision. | Feature, Bug, MVP, documentation, upstream boundaries, evidence handoff, and the prohibition on a second task state system. |
| AIB-DTREE | `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` in `ripotala2024/lingmiao-marketplace` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`, read 2026-11-21 | Internal protocol. Repository license was not exposed at this revision. | Natural-language routing, one focused clarification question, source traceability, artifact boundaries, and the current route authority. |
| AIB-PPT | `plugins/lingmiao-ai-bridge/skills/aib-ppt/SKILL.md` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`, read 2026-11-21 | Internal skill. Repository license was not exposed at this revision. | Existing dual route, native PPTX versus HTML deck split, provider handoff, and the requirement that aib-ppt remain the old single entry during migration. |
| AIB-PPT-README | `plugins/lingmiao-ai-bridge/skills/aib-ppt/README.md` | same AIB commit, read 2026-11-21 | Internal skill documentation | Existing output formats, route descriptions, quality-gate entry points, and source-preserving delivery expectations. |
| AIB-PPT-GATES | `plugins/lingmiao-ai-bridge/skills/aib-ppt/references/gates.md` | same AIB commit, read 2026-11-21 | Internal reference | P0/P1 distinction, write-before-validate discipline, HTML gate ownership, and the G01–G09 checks for overflow, layout repetition, list density, composition, contrast, CJK fallback, inline styles, and style-lock. |
| AIB-PPT-IR | `plugins/lingmiao-ai-bridge/skills/aib-ppt/references/ir-schema.md` | same AIB commit, read 2026-11-21 | Internal reference | The machine-readable deck IR, page/block types, layout vocabulary, and typography roles. |
| AIB-PPT-VALIDATE | `plugins/lingmiao-ai-bridge/skills/aib-ppt/scripts/validate_deck.py` and `scripts/gates_core.py` | same AIB commit, read 2026-11-21 | Internal scripts | Validator input, JSON evidence, P0 failure behavior, and gate implementation shape. |
| AIB-PPT-RENDER | `plugins/lingmiao-ai-bridge/skills/aib-ppt/scripts/render_deck.py` and `scripts/calibrate_html_text.py` | same AIB commit, read 2026-11-21 | Internal scripts | Calibration-before-render sequence, temporary output and atomic rename, real-browser text measurement, and explicit debug-only gate bypass. |
| OAI-PRESENTATIONS | `skill://codex-home-skills/home/agent/.codex/skills/presentations/SKILL.md` (`e0/builtins/presentations`) | Runtime skill read 2026-11-21. No repository commit is exposed. | System-owned guidance. License is not exposed. | Destination selection, Spaces versus local Artifact Tool routing, template following, visual design, editable native evidence, rendering inspection, and finalization expectations. |
| PPT-MASTER | `skills/ppt-master/SKILL.md` in `hugohe3/ppt-master` | commit `63a03673d5c3c928e7f52983a2c8ec65bac30002` (v6.10.0), commit date 2026-11-20 | MIT, `skills/ppt-master/LICENSE`, copyright Hugo He | Mandatory absolute path handling, attribution guard, one top-level route, provider-owned native PPTX execution, source-preserving edit route, and quality gate discipline. |
| PPT-MASTER-ROUTES | `skills/ppt-master/workflows/routing.md`, `workflows/generate-pptx.md`, `workflows/create-template.md`, `workflows/edit-native-pptx.md` | same PPT Master commit, 2026-11-20 | MIT | Generate, Create Template, and Edit Native PPTX boundaries, exact-one route selection, template workflow, native round-trip preservation, and precondition failure behavior. |
| PPT-MASTER-GUARD | `skills/ppt-master/scripts/attribution_guard.py`, `scripts/project_manager.py`, `skills/ppt-master/SPONSORS.md`, `SPONSORS_CN.md` | same PPT Master commit, 2026-11-20 | MIT | Fail-closed integrity checks, absolute skill-root execution, project initialization/import/validation, and attribution requirements. No vendor files are copied into AIB. |
| HTML-PPT | `SKILL.md`, `README.md`, `references/presenter-mode.md`, `assets/base.css`, and representative `templates/full-decks/` sources in `lewislulu/html-ppt-skill` | commit `fd1629067909ff55b36b905476de4e5f26062a1f`, commit date 2026-09-14 | MIT, `LICENSE`, copyright lewis | Static HTML/CSS/JS deck model, token-based themes, layout/template selection, presenter-mode preview contract, keyboard navigation, and no-build output. |

## Absorbed capabilities

| Source | Capability retained in native `artifact-ppt` |
| --- | --- |
| ADR-0005 and ADR-0006 | One artifact entry, route ownership, docsImpact and evidence handoff, formal task state in Plane/Agent-OS, and the Feature/Bug/MVP/documentation boundaries. |
| Existing AIB PPT gates and IR | Machine-readable HTML deck IR, style-lock and text calibration, P0 validation before final writes, atomic output, and the G01–G09 quality concerns. |
| Presentations runtime guidance | Destination-first selection, template following, native editability, provider rendering, and visual inspection before delivery. |
| PPT Master | Exact-one native route, absolute provider paths, native template/edit preservation, provider-owned integrity and gate checks, and explicit blocker reporting. |
| html-ppt-skill | Static no-build HTML, token-based themes, shared deck CSS, presenter preview behavior, keyboard operation, and reusable layout templates. |

## Adapted capabilities

| Upstream material | AIB adaptation |
| --- | --- |
| Existing `aib-ppt` dual route | Renamed to `artifact-ppt`, with the route registry and `artifact-ppt/v1` manifest as the current authority. |
| PPT Master vendor and attribution guard | Kept as an optional/provider-owned native PPTX backend. AIB records the provider revision and does not copy, patch, or place it in the default Skill discovery directory. |
| PPT Master three top-level routes | Expressed as native PPTX, native edit, and native template route values while the user-facing artifact entry stays singular. |
| HTML PPT themes and presenter mode | Used when the requested output is a static HTML deck. The native skill keeps renderer and theme paths project-specific and does not vendor 36 themes or the upstream templates. |
| Presentations Spaces/Artifact Tool route | Used as destination guidance. The skill records the destination and render evidence without assuming a particular host connector. |
| Existing AIB P0 gates | Run only when the AIB HTML validator and inputs exist. Native PPTX quality checks remain with the configured provider, preventing duplicate gate ownership. |

## Retired capabilities

| Upstream content | Reason retired from the default native entry |
| --- | --- |
| `/aib:aib-ppt` command and `aib-ppt` name | ADR-0005 registers `artifact-ppt`; the old command survives only as a migration alias and is absent from the default menu. |
| `uupm-slides` as a finished-deck entry | Its design catalog is an optional reference. It does not own output generation or another task state. |
| PPT Master's unbounded provider-specific commands and copied vendor files | Provider ownership stays behind the native route. AIB does not create a second vendor workflow, patch the vendor, or install it silently. |
| HTML-PPT's 36-theme catalog and full template bundle | The native skill absorbs the no-build and token principles. It selects project-approved styles and does not distribute the upstream bundle by default. |
| Old superpowers phase labels, `tas-output`, and separate presentation checklists | ADR-0005/0006 require the AIB route and one authoritative artifact evidence manifest. |
| Automatic online font, image, provider, or template installation | External access and optional components require the configured Provider and Doctor boundary. |

## Verification

- Read every AIB source at the pinned main commit and inspected the old route,
  IR, gate references, validator, renderer, and calibration scripts.
- Read the current PPT Master entry, route documents, integrity guard, project
  manager, license, and sponsor metadata at commit `63a0367`.
- Read the current html-ppt-skill entry, README, presenter-mode reference,
  token stylesheet, templates, and MIT license at commit `fd16290`.
- Read the system Presentations skill and mapped its destination and validation
  rules into the native route.
- Static checks passed for frontmatter, contract values, route names, source
  tables, and the presence of `absorbed`, `adapted`, `retired`, and validation
  sections. No registry, route, provider, or installer file was modified.


## Current bundled runtime (2026-11-25)

The main branch now carries a compact Node 20 adaptation of the historical HTML
route under `runtime/`. It restores the executable IR → HTML → P0 gates →
atomic publication loop without copying the old Python tree or the native PPTX
vendor:

| Current path | Disposition | Boundary |
| --- | --- | --- |
| `runtime/deck-gates.mjs` | adapted | Deterministic G01/G03–G09 and self-contained output checks; browser calibration is recorded explicitly. |
| `runtime/deck-renderer.mjs` | adapted | Ten-layout, token-based, no-build HTML renderer; inline SVG diagrams, data-URI images, bar/line/donut charts, and concrete image-left/image-full wrappers. |
| `runtime/deck-render.mjs` | adapted | `--check`, calibration input, P0-before-write, and atomic destination replacement. |
| `runtime/calibrate.mjs` | boundary adapter | Emits `BLOCKED` until the configured Playwright boundary supplies a real calibration; `--fallback` is diagnosis-only and reports `NOT_RUN`. |
| `runtime/deck.schema.json`, `references/`, `examples/` | adapted | Machine-readable IR, gate contract, and a reviewable fixture. |
| `tests/aib-core/artifact-ppt.test.mjs` | new regression | Node smoke coverage for rendering, custom themes, CJK/KPI overflow, contrast, external assets, calibration status, canvas ratio, atomic failure behavior, chart kinds, and image layout wrappers. |

The current increment also fails closed on unsafe HTML/SVG blocks, duplicate IDs, missing style locks, invalid media inputs, unsupported chart kinds, missing media in image layouts, and nested calibration records. The historical `agent-browser` scripts, screenshot/contact-sheet implementation,
and `vendor/ppt-master` are retired from the default entry. Screenshot/PDF
review stays at the ADR-0008 Playwright boundary and is `BLOCKED` when that
optional component is unavailable. Native PPTX/edit/template remains provider-
owned; this runtime never converts HTML into an editable PPTX and never silently
falls back when the provider is missing.

Verification for this increment: 16 Node tests pass locally; the overview
fixture renders and passes deterministic P0 gates; browser calibration,
screenshot review, PDF export, and native PPTX provider execution are
`NOT_RUN`/`BLOCKED` in the current environment.
