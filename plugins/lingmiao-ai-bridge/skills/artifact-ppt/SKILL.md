---
name: artifact-ppt
description: 创建、编辑、审查和交付可编辑 PPTX、静态 HTML 演示文稿或 PDF 导出物。适用于 PowerPoint、幻灯片、演示文稿、演讲者备注、模板和既有演示文稿更新，并保持单一产物契约和证据链。
license: MIT
metadata:
  category: artifact
  contract: artifact-ppt/v1
  outputs: presentation-artifact, presentation-evidence, docs-impact
---

# artifact-ppt

`artifact-ppt` is the single AIB entry for presentation deliverables. It selects
one output route after reading the request and its references, then keeps the
source artifact, rendered review, validation report, and handoff linked. It is
an artifact skill, so it does not create a Feature Spec, Tasks DAG, release
state, or competing project task ledger.

## Activation and boundaries

Use this skill for a new presentation, an editable PowerPoint deck, a slide
show, a speaker script, a reusable deck template, an HTML presentation, a PDF
export, or a change to an existing PPTX. Read the project context, supplied
brief, source material, brand or template references, and any existing deck
before authoring.

The output is a presentation artifact. Product requirements and business rules
come from the Feature Spec or approved brief. Architecture and implementation
choices remain with their owning project documents. Formal task state remains in
Plane or Agent-OS. `artifact-ppt` records only artifact evidence, source
pointers, validation status, and `docsImpact` for the owning task.

Do not use this skill to decide product scope, invent facts, change a source
deck's design without an explicit request, or install an external provider.
Route an unresolved product question to `dev-refine` or `dev-spec`, a visual
interaction question to `dev-prototype`, and a browser or rendering defect to
`dev-debug`. Use `artifact-draw` for image creation or editing and retain the
resulting source reference in the deck evidence.

## Output route selection

Choose exactly one route. Ask one short discriminator question only when the
format or preservation requirement cannot be inferred from the request.

| Request or constraint | Route | Authority |
| --- | --- | --- |
| New or edited `.pptx`, PowerPoint editing, template reuse, native charts, notes, animation, narration, or an existing deck whose native design must survive | Native PPTX | Presentations guidance and the configured editable-deck provider |
| A web deck, a self-contained HTML file, a linkable presentation, or a PDF whose HTML source should remain available | Static HTML | AIB IR, renderer, style lock, and HTML validation gates |
| Existing PPTX with a request to preserve unchanged slides and modify selected slides | Native edit | Provider round-trip/edit workflow and source-preservation evidence |
| A reusable brand, style, layout, or deck template | Native template | Provider template workflow, registration evidence, and preview |

The route selection is part of the artifact evidence. Do not offer competing
implementation paths after the user has already specified a route.

## Contract `artifact-ppt/v1`

Every run produces or updates a small manifest next to the artifact. Existing
repository conventions win for its location. When none exist, use
`docs/artifacts/<slug>/presentation-artifact.json` and keep large binaries in
the requested artifact location.

```yaml
contractVersion: artifact-ppt/v1
artifactType: pptx | html-deck | pdf | template
projectRef: repository and inspected revision
sourceRefs: paths, URLs, uploaded files, and source commits
route: native-pptx | native-edit | native-template | html
entryPoint: source file, generated file, or provider record
slideCount: integer
format: pptx | html | pdf
validation:
  status: PASS | FAIL | NOT_RUN | BLOCKED
  checks: evidence references
review:
  rendered: PASS | FAIL | NOT_RUN
  inspectedViewports: list of viewport or render targets
docsImpact: none | readme | changelog | adr | api | ops | security
next: dev-verify | dev-ship | dev-doc | artifact-ppt
```

The manifest points to the source deck, renderer input, rendered previews,
validation output, external image and data licenses, and any unresolved issue.
It does not duplicate task progress or release state.

## Authoring workflow

1. **Inspect.** Read the brief, source facts, desired audience, slide count,
   supplied template, existing PPTX, output format, and repository conventions.
   Record the inspected revision and constraints before writing.
2. **Select the route.** Use the table above. For an ambiguous existing deck,
   ask whether the visible design should be regenerated or the native deck
   should be preserved and edited.
3. **Plan the deck.** Define one purpose per slide, a short outline, the
   content source for each factual claim, and the intended visual evidence.
   Keep the requested slide count, including a cover only when requested or
   required by the brief.
4. **Author the source.** Keep tables, charts, diagrams, and required labels
   editable. Keep image generation and editing in `artifact-draw` or an
   approved image provider. Retain citations in speaker notes or the required
   visible location.
5. **Render a review copy.** Render native PPTX through the presentation
   provider. Render HTML through its renderer. Render PDF from the validated
   source. Use temporary paths until validation succeeds.
6. **Inspect.** Check slide count, text fit, contrast, font fallback, image
   crops, chart labels, keyboard or presenter behavior for HTML, and whether
   the intended template remains recognizable. Review at the target viewport
   and at a narrow viewport when the deck is HTML.
7. **Validate and hand off.** Write the manifest, evidence index, and
   `docsImpact`. Pass to `dev-verify` for project-level checks or `dev-ship`
   when the owning task already authorizes delivery.

## Native PPTX route

Read the installed presentation destination instructions before using its
Artifact Tool or Spaces entry point. For an existing deck, read template
following guidance and inspect the imported deck before changing it.

Use editable native objects for required text, tables, charts, diagrams, and
logos. Preserve the aspect ratio and source quality of supplied artwork. Keep
speaker notes and citations in the destination supported by the provider. Use
provider rendering and inspection for the final saved presentation. A provider
or vendor can supply its own integrity and quality checks. Record the exact
provider version, source commit, and command result in the manifest.

If a configured native PPTX provider is unavailable, record `BLOCKED` and show
Doctor the optional component plan. Do not silently fall back to a different
provider for an output that must remain editable.

## Static HTML route

Model a deck as the `artifact-ppt/v1` JSON IR before rendering. Keep stable page
IDs, one of the ten supported layout names, typed blocks, chart data, source
references, and the explicit `style_lock` in the IR. The bundled HTML route is
self-contained and runs without a build step:

```bash
node "$SKILL_ROOT/runtime/deck-render.mjs" deck.json deck.html
# If a real Playwright calibration record exists, add:
#   --calibration .aib-runtime/text-calibration.json
# For local diagnosis only, generate a NOT_RUN fallback record:
node "$SKILL_ROOT/runtime/calibrate.mjs" deck.json .aib-runtime/text-calibration.json --fallback
```

`deck-render.mjs` validates the IR, renders a token-based single-file HTML deck,
runs the bundled P0 gates, and atomically replaces the destination only after
they pass. When `--calibration` is supplied, a structurally valid `PASS` record
is required for formal publication; `BLOCKED` and `NOT_RUN` remain diagnostic
states and fail before the destination is written. Omitting `--calibration`
continues to use deterministic fallback rates and records `NOT_RUN`. The gates cover text fit, repeated adjacent layouts, list density,
overloaded composition, WCAG contrast, CJK/generic font fallback, inline style
count, style-lock colors, external resources, and slide-count integrity. A
failed P0 gate leaves the previous destination unchanged. `--skip-gates` is
for local diagnosis only and must be recorded in the manifest.

The runtime accepts images only when they are already embedded as data URIs.
Architecture visuals may be supplied as trusted inline SVG extracted from
`artifact-diag` output; preserve its `sourceRef` and namespace IDs when more
than one diagram is used. Chart blocks require non-empty data and use `bar`,
`line`, or `donut`; `image-left` and `image-full` pages require an embedded
image or diagram and place the remaining blocks in a copy region. `html` and
SVG blocks are validated before rendering: scripts, event handlers, javascript
URLs, external resources, and duplicate IDs fail closed.

Browser calibration, screenshot review, and PDF export remain evidence steps at
the ADR-0008 Playwright boundary. If the configured Playwright CLI/browser is
missing, record `BLOCKED`; do not install it or claim visual/PDF PASS. The
renderer’s print CSS keeps one slide per page, but PDF page-count and visual
inspection still require the browser evidence step.

## Content and visual quality

- Base claims, numbers, and citations on supplied or explicitly researched
  sources. Preserve units, dates, and comparison direction.
- Use direct slide titles that identify the subject or supported finding.
- Keep the title slide simple and body text readable. Shorten copy before
  shrinking type when content does not fit.
- Prefer one clear composition over repeated dashboard cards. Use native
  tables, charts, and diagrams when the audience must inspect values.
- Keep colors, typography, spacing, and image treatment inside the selected
  theme or template. Add a source reference for each externally sourced image.
- Inspect the rendered output. Automated checks do not replace visual review.

## Failure, recovery, and handoff

A missing source, unsupported provider, unresolved template mismatch, failed
validator, or inaccurate claim is a recorded blocker. Keep the last valid
artifact and write the manifest with `validation.status: BLOCKED` or `FAIL`.
Route a content or product mismatch back to its owning Skill. Route a renderer
or browser failure to `dev-debug`. Do not overwrite an existing deck with a
failed render.

A successful handoff includes the artifact path, source revision, route,
validator report, rendered review evidence, citations or license notes,
`docsImpact`, and the next route. `artifact-ppt` may update presentation
artifacts and their evidence only. It does not mark Plane tasks complete or
publish externally without an authorized `dev-ship` handoff.
