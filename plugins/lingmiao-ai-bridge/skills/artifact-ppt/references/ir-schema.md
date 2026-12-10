# artifact-ppt deck IR

The HTML route accepts `artifact-ppt/v1` JSON. The IR is deliberately small so
content can be reviewed before rendering and source references can travel with
the deck.

- `meta`: `title`, BCP-47 `lang`, and a positive `canvas` (`w`/`h`, normally
  1280×720).
- `style_lock`: `colors`, `typography`, and `spacing`. Rendered colors and font
  families must come from this lock.
- `pages`: stable `id`, one of ten layouts (`cover`, `section`, `bullets`,
  `two-col`, `kpi-row`, `image-left`, `image-full`, `chart`, `quote`,
  `closing`), and typed `blocks`.
- Block types are `title`, `subtitle`, `body`, `caption`, `list`, `kpi`,
  `image`, `chart`, `quote`, `diagram`, and `html`. A chart requires a non-empty
  `data` array and uses `kind: bar`, `line`, or `donut`; the renderer emits the
  corresponding SVG primitive. A diagram is an inline SVG produced by
  `artifact-diag`; an image must already be an allowed base64 `data:` URI so the
  final HTML remains self-contained. `image-left` and `image-full` pages require
  at least one image or diagram block; the remaining blocks become the copy
  region. Inline HTML/SVG is validated for scripts, event handlers, external
  resources, and duplicate IDs before it reaches the renderer.

Every page and block can carry `sourceRef` or `box` metadata. The renderer keeps
stable page IDs in `data-slide-id` and writes the IR source references into the
HTML metadata element.
