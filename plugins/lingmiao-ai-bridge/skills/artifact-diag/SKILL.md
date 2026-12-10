---
name: artifact-diag
description: 生成可审阅的架构图、流程图、时序图、状态机图、ER/数据图、时间线、泳道图、象限图、嵌套图、树图、分层图、维恩图或金字塔图，并输出自包含 HTML、内联 SVG 和 CSS。适用于图示比文字或表格更清晰的场景。
license: MIT
metadata:
  contract: artifact-diag/v1
  stage: artifact
  outputs: diagram-artifact, diagram-evidence, docs-impact
  format: standalone-html-svg
---

# artifact-diag

`artifact-diag` creates one visual artifact from a stated model or requirement.
It is an independent output skill. A diagram may be called by any AIB route, but
it never becomes a Feature Spec, architecture decision, Task DAG, formal task
state, project graph, or second source of truth.

## Activation and boundaries

Use this skill for a system architecture, process flow, message sequence, state
machine, ER/data model, timeline, swimlane, quadrant, nested scope, tree,
layered abstraction, Venn, or pyramid/funnel. Start with the question the
reader must answer and select one dominant diagram grammar.

Use prose, a table, or bullets when they communicate the same information more
clearly. Use a separate diagram for an overview and a detail when the model
exceeds the complexity budget. Do not invent nodes, relationships, states,
permissions, or metrics to make a picture look complete. Mark unknown or
inferred facts in the source model and preserve that status in the artifact.

`artifact-diag` owns the diagram file, its source model, visual validation, and
artifact evidence. `dev-blueprint`, `dev-doc`, Feature Spec, and ADRs own
product, architecture, and documentation decisions. `dev-verify` owns release
acceptance. Plane / Agent-OS owns formal task state. Graphify remains an
optional `dev-doc context` provider for brownfield code graphs and is never
silently enabled by this skill.

Migration aliases such as `aib:diagram` and `aib:aib-diagram-design` are
compatibility-only. The default route is `artifact-diag`.

## Inputs and output contract

Required input is one focused question and a model or set of source references.
Accept an approved architecture or Feature Spec, a documented process, an
existing diagram to revise, or a user-provided relationship list. Record the
repository or project, inspected commit, source references, assumptions, and
unknowns before drawing.

Produce a single self-contained HTML file unless the user explicitly requests a
source companion. The HTML must contain embedded CSS, inline SVG, an accessible
`title` and `desc`, a stable `viewBox`, and human-readable text. It must work
without a build step or remote image. External font links are optional and must
have a local/system fallback. A diagram may include multiple variants only when
the user asks for light/dark or overview/detail variants.

Record artifact metadata next to the file or in the existing project evidence
location. The minimum record is:

```yaml
contractVersion: artifact-diag/v1
artifactType: diagram
artifactRef: <path or URL>
diagramType: architecture|flowchart|sequence|state|er|timeline|swimlane|quadrant|nested|tree|layers|venn|pyramid
question: <one reader question>
sourceRefs: [<path#section or URL>, ...]
sourceCommit: <commit or UNVERSIONED>
assumptions: [<explicit assumption>]
validation:
  structure: PASS|FAIL|SKIPPED|NOT_RUN|BLOCKED
  visual: PASS|FAIL|SKIPPED|NOT_RUN|BLOCKED
  sourceFidelity: PASS|FAIL|SKIPPED|NOT_RUN|BLOCKED
docsImpact: none|readme|changelog|adr|api|ops|security
next: <dev-doc|dev-blueprint|dev-verify|dev-ship|none>
```

This metadata is evidence, not a task ledger. Do not create a parallel checklist
or status state for the Feature or Task.

## Workflow

1. **Frame the question.** State what the reader needs to understand and why a
   visual is better than a table. Identify audience, scope, direction, and
   required level of detail.
2. **Read the model.** Inspect the referenced Feature, architecture, API,
   project context, or existing diagram. Separate observed, reported,
   inferred, and unknown relationships. Never promote an inference to a fact.
3. **Select one grammar.** Choose the type using the selection table below.
   Use the type selection and visual contract in this file, including when
   adapting an existing AIB diagram. Read the supplied diagram and its source
   model or current project documentation; preserve its semantics while applying
   the current grammar. Load the matching bundled `references/type-<type>.md`, `references/style-guide.md` and optional primitives. For architecture, additionally load `upstream/diagram-design/references/type-architecture.md`, `primitives-core.md` and `layout-budget.md`. Project tokens and this contract override historical or upstream workflow instructions.
4. **Plan the signal.** Apply the remove test to nodes, arrows, labels, and
   legends. Decide the focal element and the reading order before writing SVG.
5. **Draw.** Use the project style guide when one exists. Otherwise use a quiet
   light editorial base, one accent, readable sans-serif labels, and a mono
   fallback only for technical values. Draw connectors before opaque nodes so
   labels and boxes mask lines.
6. **Validate.** Run the structural checks below, run the applicable bundled static checkers and render a screenshot using Playwright CLI, and compare labels, direction, spacing, clipping, and
   edge crossings with the source model. Record every skipped check.
7. **Hand off.** Return the artifact path, metadata, evidence, unresolved
   questions, and the next AIB route. If the artifact changes an architecture,
   API, or user-visible contract, set `docsImpact` and route to the owning
   `dev-doc`, `dev-blueprint`, `dev-verify`, or `dev-ship` stage.

## Type selection

| Reader needs to understand | Type | Core grammar |
| --- | --- | --- |
| components and connections | architecture | bounded nodes and directed relationships |
| decisions and branches | flowchart | action, decision, merge, terminal |
| time-ordered messages | sequence | actors, lifelines, calls, returns |
| states, guards, transitions | state | states, events, guards, terminal markers |
| entities, fields, relationships | er | entities, attributes, cardinality |
| events positioned in time | timeline | ordered axis, milestones, periods |
| cross-functional handoffs | swimlane | lanes, activities, handoff edges |
| two-axis prioritization | quadrant | axes, labels, bounded items |
| containment and scope | nested | bounded regions and membership |
| parent-child relationships | tree | root, branches, leaves |
| abstraction levels | layers | ordered stacked bands |
| set overlap | venn | two or three labeled sets and intersections |
| ranking or conversion | pyramid | ordered bands and drop-off labels |

Do not combine grammars casually. If two views are necessary, create linked
overview and detail artifacts and explain the relationship in metadata.

## Visual contract and quality gates

Use the existing project style guide as the token authority. Otherwise define
local paper, ink, muted, soft, rule, accent, and link tokens in the artifact.
Keep accent to one or two focal elements, use readable contrast, and keep
technical labels separate from human-readable names. Use opaque masks behind
arrow labels, avoid vertical writing, and place legends outside the primary
model area.

Default complexity limits are intentionally conservative:

- 9 nodes, 12 arrows or transitions, 5 sequence lifelines, 5 swimlanes
- 12 quadrant items, 8 ER entities, 6 nested levels, 4 tree levels
- 6 layers, 3 Venn circles, 6 pyramid bands, 2 annotation callouts

Split the artifact when a limit is exceeded. If a source model requires a
larger graph, preserve all items in a source model and produce an overview plus
linked detail views.

Every output passes the following gates:

- **Type fit**. The chosen grammar answers the stated question.
- **Source fidelity**. Every node, edge, state, label, and direction maps to a
  source reference or is explicitly marked as an assumption.
- **Structure**. The file is valid HTML, has exactly one primary inline SVG,
  has `viewBox`, `title`, and `desc`, and has no external image or script
  dependency.
- **Layout**. No text or node is clipped, arrows terminate at the intended
  objects, arrow labels are readable, and no duplicate SVG IDs exist.
- **Accessibility**. The SVG title and description state the subject and the
  reading direction. Color is not the only encoding for status or category.
- **Visual review**. When a browser surface is selected, run `node skills/artifact-diag/runtime/artifact-diag-visual.mjs --html <candidate.html> --candidate <full-sha> --viewport <id=widthxheight>`. The adapter preflights `inspectBrowser({ probe: true })`, uses an isolated Playwright CLI session, and stores screenshots, snapshots, console, network and command observations under `.aib-runtime/evidence/<run-id>/`. Missing CLI/Chromium or system dependencies produces `visual: BLOCKED` with the Doctor repair command and never downloads at runtime. A successful capture without a semantic visual observation remains `visual: NOT_RUN`; only an explicit observation covering viewport, initial/expected/observed state, labels, direction, spacing, clipping, crossings and responsive behavior can produce `visual: PASS`. Structure/geometry and visual evidence remain independent.
- **Reproducibility**. The output path, inspected commit, source references,
  and validation commands are recorded.

A failed gate routes back to the artifact skill for correction. A mismatch in
business meaning, architecture, API, or task scope routes to the owning AIB
skill instead of being silently redrawn.

## Handoff rules

A diagram can support a product brief, architecture record, Feature Spec,
project context pack, documentation update, or release evidence. It does not
approve any of those artifacts. A source model change requires the diagram to
be regenerated or marked stale. An approved diagram that describes a public
architecture or API sets `docsImpact` accordingly and is synchronized through
`dev-doc` or `dev-ship`.

Use `dev-verify` when the diagram is part of a Feature acceptance or release.
Use `artifact-draw` for raster or creative imagery. Use `artifact-ppt` when the
requested deliverable is a deck or PDF. Use `dev-doc context` when a complex
brownfield code graph must be gathered before drawing.

## Deterministic architecture rendering (Archify adapter)

Architecture diagrams may use the bundled deterministic adapter when a structured model is available. The adapter is an internal runtime under `runtime/archify/`; it is not a second skill or a global service.

```sh
node "$SKILL_ROOT/runtime/archify/archify-render.mjs" "$INPUT_JSON" "$CANDIDATE"
```

The input follows `runtime/archify/architecture.schema.json`: `schema_version: 1`, `diagram_type: architecture`, `meta.title`, components with stable IDs/types/labels, optional boundaries, and directed connections. `--check` validates without writing. Before publication, the renderer runs deterministic geometry P0 gates for component overlap, explicit viewBox overflow, label/sublabel/tag overflow, connector crossing of unrelated nodes, and anchor endpoint/direction validity. Publication uses a temporary file and rename, so a failed candidate does not replace the previous artifact. The renderer performs deterministic grid or dependency-rank placement, orthogonal connector routing, inline SVG accessibility, and stable semantic hooks for later interaction.

Archify's generated Simple Icons catalog, network favicon capture, code-analysis modules, viewer, and remote fonts are deliberately excluded. Component `brand` fields produce an explicit warning and fall back to the self-drawn generic icon set. This keeps the artifact self-contained and avoids third-party brand licensing and network dependencies. The included example and Node tests cover a positive Japanese architecture, invalid endpoints/IDs, atomic publication, the brand-free boundary, and geometry failures. A successful structural/geometry render is `structure: PASS`; browser screenshot review and source-fidelity review remain separate gates and must be recorded as `PASS`, `BLOCKED`, or `NOT_RUN` according to the actual environment.

Run the adapter test with the repository's Node test command. Treat a successful structural render as `structure: PASS`; browser screenshot review and source-fidelity review remain separate gates and must be recorded as `PASS`, `BLOCKED`, or `NOT_RUN` according to the actual environment.
