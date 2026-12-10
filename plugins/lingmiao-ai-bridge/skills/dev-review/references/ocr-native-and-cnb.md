# ocr native and cnb

**Load trigger:** Read before native OCR/CNB execution, collection, cancellation, retry or runner setup.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

### OCR native and CNB execution (optional, approved)

Provider and executor are separate: OCR delegation/local remains preferred
for ordinary host review; native OCR/local or native OCR/CNB is optional and
requires explicit project/model authorization. Lightweight defaults to host;
targeted may use OCR where useful; strict/adversarial may use the CNB native
provider for code coverage while the host handles Spec/DAG, gate and specialist
judgment. Avoid two full passes merely because two providers exist. A fresh
context is not a distinct model; record actual identity. Do not send private
code to an unapproved gateway. Use Doctor-confirmed pinned OCR v1.14.4 for
native; existing delegation stays credential-free. See providers/ocr/README.md
and providers/ocr/cnb-runner/README.md for policy and exact command contracts.

Create the immutable provider request from the existing Review draft and
settings with ocr-native.mjs --mode request; the request binds tuple, actual
delivery range and incremental frontier. Native execution consumes the pinned
binary in a separately isolated, authorized read-only checkout with explicit
bounded model budget; run manifest partitions, exact SHAs and actual Git
inventory are checked. Use explicit excluded/failed/reused/waived coverage;
never interpret empty findings, budget exit 0 or provider success as PASS.
Do not publish raw reasoning or sessions. Host reads excluded source as
appropriate to project/security policy and reconciles all claims, with
actual evidence. A provider cannot mark AIB findings resolved.

CNB uses the approved private shared Runner pipeline and existing cnb-setup
and cnb-runtime, with immutable trusted runner revision and image. cnb-review.mjs
plans/submits (CLI first, explicit OpenAPI fallback), validates observations,
prepares explicit cancellation, and collects a downloaded immutable private
OCI artifact. Save observed request/build/pipeline and artifact references
in the existing review handoff; query actual installed CLI before retry,
collect or cancel, never create a watcher. Real CLI inspection/cancellation,
Docker/OCI deployment, model gateway, native binary and real host acceptance
remain separately verified. Unknown/missing artifacts, changed tuple, partial
coverage, unavailable provider or exhausted budget are visible; use explicitly
authorized host coverage or BLOCKED. No OCR/CNB result directly changes
Feature, Task, Bug, Ship or formal state. Never trigger a skill recursively
from provider output.

For configured CNB execution consult Doctor --component=review-runner --check.
Use only the approved private host policy reported by Doctor (or explicit
AIB_REVIEW_RUNNER_POLICY), not project-supplied runner/model/credential values.
If unconfigured and the user selects remote review, route to the optional
Doctor Agent-guided initialization; no implicit cloud provisioning, cost,
source upload, or blanket install. Host fallback stays available when policy
permits. A real authorized fixture run and collected artifact are necessary
before enabling a new runner for business source.
