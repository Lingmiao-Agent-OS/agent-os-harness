# HTML deck gates

The bundled runtime runs deterministic P0 checks before the output path is
replaced. `G01` checks calibrated or fallback text fit, `G02` records when
method-level calibration is unavailable, `G03` rejects repeated adjacent
layouts unless explicitly allowed, `G04` caps lists at five items, `G05`
rejects overloaded slides, `G06` checks WCAG foreground/background contrast,
`G07` requires a CJK-capable or generic sans fallback, `G08` limits inline
style attributes to five, and `G09` keeps literal colors inside the style lock.
The runtime also rejects external resources, mismatched slide counts, and a
missing primary deck container.

A real browser calibration file may be supplied with `--calibration`. Missing
calibration is reported as `NOT_RUN` and uses deterministic fallback rates;
it is not silently represented as a browser pass. `--skip-gates` is for local
failure diagnosis only. Rendering writes a sibling temporary file and uses an
atomic rename after P0 succeeds, so a failed candidate leaves the previous
artifact unchanged.


The delivery IR requires an explicit `style_lock`; the renderer's built-in
colors are not a delivery fallback. Calibration accepts flat role rates or the
historical nested `rates.roles.<role>` shape. A browser record is considered a
real calibration only when its status is `PASS`; `NOT_RUN` and `BLOCKED` stay
visible in evidence and never become a browser pass.

Inline `html` and `diagram` blocks are validated before rendering. Scripts,
event-handler attributes, javascript URLs, external resources, duplicate SVG
IDs, empty media sources, and unsupported chart kinds fail closed.
