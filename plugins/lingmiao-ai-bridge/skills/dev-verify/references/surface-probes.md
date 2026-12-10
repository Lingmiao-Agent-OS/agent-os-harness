# surface probes

**Load trigger:** Read before nontrivial functional, browser/visual or integration probes.

Supplement to [SKILL.md](../SKILL.md). Resolve original relative paths/commands from the parent Skill directory; paths beginning contracts/, providers/, scripts/ or protocols/ denote the installed plugin root unless specified otherwise. The core gates and current canonical contracts take precedence; no new authority or state ledger.

## Surface selection

Select each applicable surface independently. A URL does not by itself require
browser testing. A functional-only target does not load browser setup or browser
methodology. On a feature branch without a supplied scope, use the diff and its
adjacent behavior to select the smallest complete set.

| Surface | Required evidence examples |
|---|---|
| Static | formatter, lint, schema validation, configuration and route checks |
| Unit | repository-native unit or regression tests with failure count |
| Functional | API, CLI, worker, job, webhook, state transition, retry, idempotency, and partial-failure probes |
| Build | typecheck, package build, generated assets, migration dry run, and exit code |
| Browser | Playwright CLI or Playwright Test against the named target, console errors, navigation, empty/error/loading states, and required interaction |
| Visual | prototype or UI baseline comparison with a named viewport and artifact |
| Integration | frontend-to-backend, storage, authentication, external boundary, and health check |
| CI | the repository's workflow/check conclusion and log artifact, or `NOT_RUN` with the missing access stated |

Follow repository documentation and existing test scripts first. Reuse the
installed test framework and fixtures. Do not add a second framework or invent
commands. If no safe command exists, record `BLOCKED` or `NOT_RUN` and explain
what is missing.

## Functional verification

For each applicable contract, record setup, exact probe, expected result,
observed result, durable state, and evidence path. Cover as relevant:

- successful execution and the final business effect
- invalid or missing inputs with no forbidden state change
- authentication, authorization, tenant or owner boundaries
- exact CLI exit code and separated stdout and stderr
- legal state transitions and terminal failures
- timeout, cancellation, retry, and bounded backoff
- duplicate or replayed requests and idempotency
- competing operations and ordering invariants
- interruption after an effect, restart, replay, and dead-letter or recovery

Do not impose an exactly-once guarantee that the contract does not state. Keep
synthetic identities and fixtures isolated. Stop or clean up only state owned by
the run and disclose leftovers.

## Browser and visual verification

Use the project's Playwright CLI or Playwright Test provider for an explicitly
selected browser surface. Read its installed setup and command reference before
using advanced flags. Use a named target and an isolated account or fixture.
Never type or expose credentials. A sign-in wall is a `BLOCKED` prerequisite.

For each flow, capture the initial state, one complete interaction sequence,
expected and observed URL or UI state, console errors, network or API result
when part of the contract, and a screenshot or trace when required. Re-run a
reproduced browser defect with the same steps and one adjacent happy path after
repair. Use fresh artifact names and compare the snapshot, console output, and
visual artifact with the before evidence. A screenshot of a loaded page alone
is not acceptance evidence.

Visual checks state viewport, baseline revision, comparison method, and any
known dynamic regions. Do not turn a subjective visual difference into a
functional PASS. Prototype interaction or visual questions route to
`dev-prototype`.
