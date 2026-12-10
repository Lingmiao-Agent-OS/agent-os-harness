# Prototype browser audit protocol

```text
node <plugin-root>/skills/dev-prototype/scripts/prototype-audit.mjs \
  --url <http(s)://prototype-route> \
  --out <evidence-directory>
```

`prototype-audit.mjs` is the shared read-only visual check for `dev-prototype`.
It intentionally uses the repository's configured Playwright installation and
never downloads or owns a second browser runtime.

The default viewport set is:

| ID | Width | Height |
| --- | ---: | ---: |
| mobile | 360 | 800 |
| mobile-wide | 390 | 844 |
| tablet | 768 | 1024 |
| laptop | 1024 | 768 |
| desktop | 1440 | 900 |
| wide | 1920 | 1080 |

Use `--viewports id=widthxheight,...` only when the project has an explicit
breakpoint requirement. The audit opens every viewport, scrolls through the
document to trigger lazy content, captures a full-page PNG, and writes
`report.json` plus `report.md`.

The report contains:

- the target URL and observation time;
- the exact viewport set and screenshot paths;
- console and uncaught page errors;
- heuristic findings for overflow, unsized media, missing image alternatives,
  small touch targets, accessible names, focus visibility, heading order,
  viewport metadata, and language metadata;
- `status` (`PASS`, `PASS_WITH_FINDINGS`, `FAIL`, or `BLOCKED`);
- `hostVerification: NOT_RUN` and `humanVisualReview: NOT_RUN`.

A `FAIL` means a high-severity finding was observed. `BLOCKED` means the browser
adapter was unavailable or one or more viewports could not be navigated. Neither
`PASS` nor `PASS_WITH_FINDINGS` grants prototype approval. Attach the report and
screenshots to `prototype-baseline.evidence`, then record the human visual
verdict and approval version separately. Re-run after every visual fix.

The command accepts only `http:` and `https:` URLs and treats the target as
read-only. It does not sign in, mutate application state, or persist fixtures.


## Overlay and target-surface audit boundary — 2026-11-25

The audit treats browser-native `alert`, `confirm`, and `prompt` calls as
high-severity UI fidelity findings. A product overlay must use a project-owned
overlay host and expose stable `data-aib-overlay` and
`data-aib-overlay-family` markers when the target project supports DOM
inspection.

The audit covers Web viewport behavior only. A passing Web audit does not
transfer to WeChat or DingTalk mini-programs. Those profiles require their own
build/runtime or host evidence and remain `NOT_RUN` or `BLOCKED` until
observed.

## Approved render handoff

The read-only route audit is not a state replay or prototype-to-implementation comparison. For high-fidelity Web UI, also follow [prototype-visual-fidelity.md](prototype-visual-fidelity.md) to capture and freeze the approved per-state/viewport manifest and to run the Build/Verify/Ship fidelity loop. Reuse the same installed Playwright runtime; do not declare visual approval from the audit alone.
