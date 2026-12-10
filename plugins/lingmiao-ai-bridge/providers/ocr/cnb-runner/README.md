# Private CNB Review Runner (opt-in template)

One trusted private runner repository/pipeline, not a new service or scheduler.
Deploy only after an administrator approves the project, private OCI visibility,
credential boundaries, fixed images, network egress and real CNB CLI/API probes.
The sample is inert until configured. Copy the installed plugin tree and sample
pipeline to a protected runner repo; copy the example policy to runner-policy.json
beside runner.mjs and configure the approved projects. Never copy secrets or this
config into candidate repos. The tracked runner policy omits its own commit;
the protected runner uses the actual CNB_COMMIT and compares it to the request.
After committing the runner, create the separate trusted host policy with its
runner.commit set to that approved SHA. Use a trusted inner image digest,
both independent of the candidate. The inner image contains the same plugin at
/opt/aib, Node, Git and pinned Linux OCR binary at /opt/ocr/ocr; verify official
release bytes. The trusted outer stage pulls the exact inner image by digest in each fresh job; provision
a model-only Docker egress network, and verify that CNB's Docker service can
mount its shared workspace. Set enabled and egressVerified only after real
operator checks; the flags are attestations, not a network firewall. CNB shared
workspace semantics and Docker/ORAS deployment remain host acceptance requirements.

Credentials: CNB_TOKEN only in the trusted outer publisher, project-scoped
AIB_REVIEW_SOURCE_TOKEN_<PROJECT> for one source, and
AIB_REVIEW_LLM_TOKEN_<PROJECT> for its approved model, with names selected only
by trusted project policy. Do not reuse all-repo credentials. Limit trigger
permission to trusted callers; enforce that trigger env cannot override
protected secrets, policy, or platform identity. Configure secrets through
CNB protected secret injection, not trigger env,
Git URLs, source tree, or logs. The child sees only its read-only checkout,
request/nonsecret policy, writable output/tmp and model token, with no Docker
socket or source/CNB token. Enforce the model spend ceiling at the gateway.
Do not publish or run candidate code, submodules, hooks, installs, tests or
candidate .cnb.yml. Review raw claims are confidential, even after removal of
thinking/source/suggestions; private access, redaction/retention and operator
DLP policy apply before wider sharing. Never export the OCR session directory.

## Host protocol (reuse existing CNB CLI and handoff)

1. Use ocr-native.mjs --mode request --record <review draft> --settings <approved
   settings> --root <candidate project>. Settings: executor cnb, model, runner
   {repo,commit,image}, attempt and budget {concurrency,effort,taskTimeoutMinutes,
   wallTimeMs,maxTokensBudget}. The request contains no keys or raw business
   context; host owns Spec/DAG review. Keep it in existing runtime review dir.
2. cnb-review.mjs --mode plan --request <request> --policy <trusted policy>
   produces the pinned trigger envelope, not a submission. Use the official
   installed CLI after cnb build start-build --help confirms branch, SHA, event
   and environment arguments. The OpenAPI fallback is explicitly confirmed
   --mode submit --confirm with scoped CNB_TOKEN; POST /{repo}/-/build/start,
   redirect disabled and one bounded request. An ambiguous response is UNKNOWN,
   never retry blindly. The response extractor accepts explicit build_id/buildId;
   exact live response shape remains to be verified.
3. Discover current inspection/cancellation commands with cnb build --help
   and the chosen command's --help, or official OpenAPI, using the existing CNB
   runtime. Preserve observed build and pipeline IDs, runner repo/revision,
   request digest, observedAt, observationRef and normalized status QUEUED,
   RUNNING, SUCCESS, FAILED, TIMEOUT, CANCELLED or UNKNOWN. The inspect mode
   validates that observation and returns the next action. Cancel mode returns
   a bounded cancellation plan only after explicit confirmation; host invokes
   the verified CLI operation and re-observes. Do not assume platform state
   from the plan or from a webhook. No invented endpoint or autonomous polling.
4. The outer runner publishes a private OCI result with a per-build tag and
   prints its immutable digest address. Record this address in the observed
   build receipt, and use authenticated ORAS pull by digest into a fresh private
   directory. Keep CLI retrieval evidence. Only then call cnb-review.mjs --mode
   collect --request <request> --observation <receipt> --record <review draft>
   --root <project> --artifact <directory>. A valid result is COLLECTED, not
   Review PASS. Check normalized coverage against local Git and host claims;
   attach sanitized receipts, hash and provenance to the one Review Record.
5. Save tuple/request digest and observed IDs in existing AIB handoff. A new
   Agent inspects the same job. Do not trigger again while status is ambiguous.
   Retry only with explicit authorized attempt (max 3), after a confirmed
   terminal state, same tuple and budgets; different candidate starts a new
   request. Recheck candidate and verify evidence before collection/ship.
   The runner deliberately does not persist raw OCR sessions across jobs;
   same-job native session resume and exact CLI cancellation/inspection are
   target-environment acceptance gaps, not falsely claimed as implemented.
   Partial/failed result artifacts can be retained privately, but must not
   authorize delivery.

References: https://docs.cnb.cool/zh/build/trigger-rule.html ,
https://docs.cnb.cool/zh/build/internal-steps/cnb/trigger.html ,
https://docs.cnb.cool/zh/build/npc-integration.html ,
https://docs.cnb.cool/zh/artifact/oci.html ,
https://docs.cnb.cool/zh/build/build-in-env.html .

## Doctor-guided deployment

Start with `/aib:doctor --component=review-runner`. The Doctor emits a
read-only inspection and scoped Agent setup plan, not a fabricated installed
receipt. The ordinary Doctor is not a cloud deployment trigger. With install
--confirm the Agent receives the plan; it must separately confirm exact
remote writes, secret permissions and model spend.

Use the shipped Dockerfile.ocr.example and Dockerfile.outer.example (copy to
the trusted runner repo, select reviewed base/ORAS image digests and confirm
actual executable paths). The inner image reuses Doctor's fixed-release
installer and real delegation probe, not a new download mechanism. The
outer image uses existing trusted Node/Git/Docker CLI and ORAS. Build and
push via an approved CNB cloud build; inspect resulting digests, never use
a mutable latest tag. The pipeline template requests the platform's default
AMD64 runner (2 CPU, 4 GiB), not a self-hosted machine. In every fresh job
the outer stage pulls the exact runner-owned inner image by digest; the
isolated native container still runs with --pull=never. If CNB Docker
service/shared workspace or a model-only egress network cannot be verified,
stop; an explicit self-hosted/network solution is a separate decision.

Copy host-policy.example.json to the Doctor-reported private host policy
path (outside Git, 0600). Fill actual approved values; never include keys,
secret URLs or remote credentials. The separate runner policy names
protected secret environment variables; the host policy does not need
those names or values. Retain the old approved pin until new image/runner
smoke succeeds. An explicit --check --probe can observe a private CNB
repository and its main SHA through bounded read-only GET using CNB_TOKEN,
not start a model or build. With CLI-only authentication the Agent uses
verified CLI commands instead. Any repository/main mismatch remains blocked;
no inference of absence from permission errors.

Before enabling business Review, explicitly authorize a harmless fixture
review and limited model budget, validate actual returned artifact using
the existing native/CNB adapter, and verify egress, per-project secrets and
private artifact visibility. Local configuration and remote repo metadata
are not smoke evidence. No automatic provisioning of a paid runner, no
continuous health monitor, no raw OCR session persistence.

Platform references:
https://docs.cnb.cool/zh/build/grammar.html
https://docs.cnb.cool/zh/build/build-env.html
https://docs.cnb.cool/zh/repo/secret.html
https://docs.cnb.cool/zh/artifact/docker.html
https://docs.cnb.cool/zh/artifact/oci.html
https://docs.cnb.cool/zh/develops/openapi.html
