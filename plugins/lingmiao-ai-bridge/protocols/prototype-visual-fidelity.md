# Prototype-to-code visual fidelity loop

This supplements ADR-0006 and ADR-0008 and the existing prototype audit, UI fidelity, task, Verify and Ship contracts. It is not a new skill, browser installer, tracker, approval authority or release provider.

## Applicability and authority

For each new/changed Web UI slice with an approved high-fidelity HTML prototype, the rendered approved prototype is a primary source alongside its HTML/CSS, PAGE/STATE/EVENT/OVERLAY contract and Feature Spec. Do not redesign it during implementation. Resolve conflicts with business/security/architecture/accessibility requirements through the relevant decision owner; material visual/interaction departures require explicit product approval and a new baseline version. Backend-only work does not acquire this gate. Unsettled visual decisions return to dev-prototype. Mini-program host evidence is still required separately; a Web image cannot pass it.

## G1 — freeze the rendered baseline before handoff

1. Check out the approved source at its exact Git SHA (or immutable artifact digest) and verify the served source/assets. Use the existing installed Playwright runtime and a dedicated loopback test server, isolated browser context, synthetic fixtures, fixed browser/version, OS/architecture, viewport, DPR, locale, timezone and color scheme. No production data, sessions, credentials or external network dependency.
2. Derive the required state/viewport matrix from the existing prototype page/state/profile scope. Use actual clicks, inputs and assertions to reach each named state, including empty, selected, editing, overlays and rejected/error states. A default route screenshot is not all-state coverage. Reuse the project test fixture and its Playwright traces; keep the asserted state/event observations. For HTML-only prototypes serve the exact source on loopback; do not alter the HTML to make the screenshot easier.
3. Use the capture helper below. Record semantic anchors shared across both sides: shell/navigation, major panes, primary toolbars, table/row headers, detail drawers and overlay boundaries; select fixed height for structural chrome, flow for data-dependent content. A single whole-page anchor is insufficient for a multi-region page. Capture the first viewport and full page at every required state; add component-level evidence if a complex area needs it. The existing prototype-audit command still checks overflow, accessibility leads, native dialogs, console and responsiveness.
4. Write the prototype manifest, inspect the actual images and review the state transitions, then record the owner's explicit approval of the exact prototype version and visual manifest SHA-256 in the existing prototype-baseline.json approval.visualManifestSha256. The manifest and all referenced PNGs are immutable approved evidence. Store the manifest ref in the existing evidence list; retain the approved images in durable project storage or a verified artifact store, materializing them locally for the gate. A screenshot or a manifest alone never grants approval.
5. Existing approved prototypes can be supplemented without redesign: render the old pinned source, retain original approval/history and confirm the supplemental screenshot manifest with the owner. If missing sources, inaccessible images, unavailable browser or no reviewer capability, record BLOCKED/NOT_RUN. Never auto-create approval. If the baseline digest changes, reconcile affected Spec/Blueprint/Task references; do not silently carry stale evidence forward.

## G2 — development preflight and task-local feedback

Bind each UI task to the source-qualified PAGE/STATE/EVENT/OVERLAY IDs, profile/viewport cases, approved manifest digest and actual screenshot pointers. The implementer must use an image-capable viewer to open the relevant full/viewport/component images and record concrete layout, density, hierarchy and interaction observations in the existing task packet/checkpoint. Reading HTML, DOM snapshots, an image filename or a successful screenshot command is not looking at the image. If the host cannot view images, report BLOCKED and route to an authorized reviewer; do not claim visual understanding.

Run the Build gate before editing the UI. It validates approval, artifact hashes and complete required prototype case coverage; it does not require an implementation manifest yet. A task-local contract projection may narrow implementationRefs to that task's approved scope; preserve target profiles, approved source/fixture and the parent contract, and use the integrated Feature scope for final Verify. Re-run the relevant comparison after each UI slice and repair discrepancies before task completion. Record the task-local evidence, not a product-wide PASS. Non-UI tasks remain unaffected.

## G3 — candidate comparison and review

Run the same project-owned state transitions against the real implementation with identical synthetic fixture seed/content profile and render settings. Different framework/DOM selectors are expected; anchor IDs must match. Assert real UI state, interactions, console/network/focus/keyboard behavior and recovery using the existing Playwright Test suite and retain its trace/observations. The helper does not execute arbitrary event strings from a contract and does not replace those functional tests.

The common helper captures first-screen/full-page PNGs, viewport metrics, browser identity, semantic anchor geometry and selected computed styles before/after capture. It rejects unstable layouts, login/password captures and unapproved/duplicate/missing artifact identities; the offline in-memory test mode is never admissible project evidence.

Default engineering tolerances are 16 CSS px for x/y, max(16px,3%) for width, 8px for fixed height, 2px for document horizontal overflow. Flow height differences and selected style differences are review findings, not automatic approval. These are initial engineering defaults, not a product design decision; material deviations must be fixed or routed to the product owner. Do not widen thresholds, mask required regions, regenerate the baseline from implementation, or swap viewport/device to obtain PASS. Pixel/perceptual diff can supplement these checks but is not the sole criterion.

Compare produces JSON plus an offline side-by-side HTML report with original first-screen/full-page PNGs, required case IDs and findings. A geometry PASS still has visualAcceptance:false. An image-capable agent or human reviewer must actually inspect every required pair, including global hierarchy, visual density, spacing, font/color, table alignment, state/overlay fidelity and interaction evidence. Record per-case observations and dispositions in review.json bound to the exact report digest. Independent review where the existing risk policy requires it; material design departures always require the product owner. An empty/partial review, missing case, changed artifact, wrong candidate/environment or failing required geometry blocks.

Verify runs the UI validator in verify phase with the bundle and candidate SHA; keep the existing browser/interaction, functional, accessibility and platform gates. Retain the bundle as a required candidate-bound evidence record (kind: visual-fidelity; status: PASS only after verification; observation names the actual case/review scope; artifact visual-loop.json). Ship reruns the artifact-backed gate for enhanced Feature Specs declaring in-scope Web prototype links. Bug/legacy UI tasks must apply the same Skill gate and retain the visual-fidelity evidence when applicable; legacy metadata alone cannot mechanically infer arbitrary UI scope. Non-Web and backend-only work retain their existing delivery rules. No automatic merge/release.

## Runtime example

Use the installed module in a project-owned Playwright test (import from the installed plugin root, not a copied implementation):

~~~js
import { captureVisualState, writeVisualManifest } from '<plugin-root>/contracts/ui/visual-fidelity-loop.mjs';

// The project test has navigated the isolated app, acted, and asserted the real state.
const record = await captureVisualState(page, {
  outDir: evidenceDir,
  case: { pageId:'PAGE-projects', stateId:'STATE-projects-populated',
    profile:'pc', viewportClass:'desktop' },
  anchors: [
    { id:'appbar', mode:'fixed', locator:page.getByRole('navigation',{name:'主导航'}) },
    { id:'project-list', mode:'flow', locator:page.getByRole('table',{name:'项目列表'}) }
  ],
  synthetic:true,
  observation:'Actual project list and selected state assertions passed in the test'
});
// Collect every required case first; sourceRevision is the actual full Git SHA.
const result = writeVisualManifest(evidenceDir, {
  phase:'prototype', prototypeVersion, sourceRevision, fixtures, cases:[record]
});
console.log(result.sha256);
~~~

Use phase implementation for the candidate, and separate fresh output directories. The helper never overwrites existing PNG/manifest files. The adapter owns the actual routes, selectors, test fixture and state assertions; do not copy these illustrative selectors verbatim into another project. The normal Playwright audit remains available for read-only routes.

Bundle pointer (project-relative retained files; candidate and review refs may not exist at Build):

~~~json
{
  "schemaVersion": "aib.visual-loop/v1",
  "contractRef": "docs/features/example/ui-fidelity.json",
  "prototypeBaselineRef": "docs/prototypes/example/prototype-baseline.json",
  "baselineManifestRef": "docs/prototypes/example/visual-baseline/manifest.json",
  "candidateManifestRef": "docs/features/example/evidence/visual-candidate/manifest.json",
  "reviewRef": "docs/features/example/evidence/visual-review.json"
}
~~~

Commands (explicit project root, bundle ref, candidate; use a new output directory):

~~~bash
node <plugin-root>/contracts/ui/visual-fidelity-loop.mjs build --root <project> --bundle <visual-loop.json-relative-ref>
node <plugin-root>/contracts/ui/visual-fidelity-loop.mjs compare --root <project> --bundle <visual-loop.json-relative-ref> --candidate <full-sha> --out <new-report-dir>
node <plugin-root>/contracts/ui/validate-ui-fidelity.mjs --input <ui-fidelity.json> --prototype-baseline <baseline.json> --phase verify --root <project> --visual-loop <visual-loop.json-relative-ref> --candidate <full-sha>
~~~

Review file (copy the exact reportSha256 and complete IDs from report.json; this illustrative shape is not an approval):

~~~json
{
  "reportSha256": "<report digest>",
  "reviewer": "<observed reviewer identity>",
  "reviewerKind": "agent",
  "cases": [
    {
      "id": "PAGE-projects/STATE-projects-populated/pc/desktop",
      "status": "PASS",
      "observation": "<actual per-case visual comparison and interaction observation>"
    }
  ]
}
~~~

The common gate validates retained evidence and scope. It cannot prove that a reviewer actually looked at an image, that a reported source was served by the browser, that fixtures are semantically equivalent, or that a business operation is correct; the source-bound test runner, observed replay and accountable reviewer remain necessary. A missing runtime is BLOCKED, not a silent installation or an invented PASS.
