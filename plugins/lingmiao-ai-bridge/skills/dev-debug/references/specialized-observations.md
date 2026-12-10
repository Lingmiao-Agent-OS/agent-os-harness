# specialized observations

**Load trigger:** Read before CI/build/browser/production/performance or other specialized surface probes.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths and commands as if read from the parent Skill directory, with installed plugin-root paths interpreted as such. Core gates and current authoritative contracts take precedence. No second policy, contract, or status ledger.

## Specialized evidence branches

### CI, build, signing, and integration

Identify the exact failing job, step, runner image, dependency lockfile,
configuration, and last known green revision. Reproduce with the repository's
native command where possible. Compare environment propagation and artifacts at
each component boundary. Treat secrets as presence/absence signals only. Keep
workflow edits out of diagnosis until a probe shows which boundary fails.

### Browser

Record URL, viewport or device profile, browser/runtime version, auth state by
name only, fixture/reset state, and the exact interaction. Capture initial and
final screenshots or DOM snapshots, console errors, network status, and timing.
Replay the same interaction after each relevant change. Keep browser evidence
separate from functional API evidence in the report.

### Production

Start read-only. Record service, deployment revision, region, timestamp window,
correlation or trace ID, relevant metric or log query, and redaction method.
Prefer a staging replay, isolated fixture, saved request, or trace. Do not
mutate production, replay a private payload, disable controls, or expose
credentials without explicit authorization naming the target and effect. If
access or redaction prevents diagnosis, record `BLOCKED` and request the
smallest missing artifact.

### Performance

Define the workload, environment, baseline revision, warmup, sample count,
metric, and threshold before changing code. Prefer a timing harness, profiler,
query plan, allocation report, or controlled bisect. Compare baseline and current
under the same conditions. Do not claim improvement from one noisy run.

---

### Specialized observation context

Use shared Evidence with debug.context.surface and observed fields:
browser: viewport/runtime/interactionDigest/fixtureDigest, retain DOM,
console/network/timing; production: readOnly:true, service/deploymentRevision/
window/queryRef/redaction, trace and impact pointers; replay on isolated/staging
boundary, never mutate production. Performance: workloadDigest/
environmentDigest/baselineRevision/warmup/sampleCount/metric/direction(max|min)/
threshold/measured, retain samples and percentiles; compare same workload and
conditions. Intermittent: trials/failures/minimumTrials/maxFailureRate and
repeat under fixed conditions. Migration: schemaBefore/schemaAfter/
migrationDigest/compatibility/recovery; dry-run, lock/backup limits.
Concurrency: parallelism/order/invariant/stateDigest; control relevant
completion orders. Timeout: deadlineMs/elapsedMs/cancellation/stateDigest;
preserve partial results and stop only owned processes. Partial failure:
interruptPoint/replays/durableEffects/invariant/stateDigest; prove durable
state and no duplicate effects. Transport success or once-not-reproduced
does not prove repair. Original production observation may need safe replay;
if comparable replay is impossible remain BLOCKED and explain limits rather
than claiming production verification.
