# `aib:go` source record

This record documents the actual material read before adapting the native
router. It is provenance for the Skill and is not a runtime dependency. The
native router contains no copied upstream runtime, hook, workflow state, or
legacy route table.

- **Retrieval date:** 2026-11-27 UTC
- **AIB revision read:** `b57aeeb25d1ecd8af8c72b71d341238055a3ba53`
- **Repository license:** `LICENSE` returned 404 at that revision. The AIB
  decision files are internal project records and no source text is
  redistributed.
- **Validation:** frontmatter and required native route names were checked;
  the repository validation script checks route version and native entries;
  the AIB core test suite checks hook boundaries. Host acceptance on Claude
  Code, Codex, and Cursor remains `NOT_RUN` until those installations are
  exercised.

## Exact AIB sources read

| Source and exact path | Blob or commit | License | Material used |
|---|---|---|---|
| `docs/decisions/0003-adaptive-aib-rules-routing.md` | file blob `667108a087c1b7dfc9849fe09ff973004a8161d0`, commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Internal record, repository `LICENSE` absent at ref | P0/P1/P2 rule levels, confidence and risk routing, low-risk direct path, one focused clarification, AskUserQuestion boundary. |
| `docs/decisions/0004-flow-authority-and-reliability.md` | file blob `6b2c02533b51177d6f9a3a75926119f105c42814`, same commit | Internal record | AIB owns technical hook/state/evidence boundaries. Upstream workflows are not required process authority. |
| `docs/decisions/0005-skill-and-hook-simplification.md` | file blob `80e521e4f93ad2a50c29f42331151ec77d333e85`, same commit | Internal record | Native ten-stage Feature chain, `dev-debug`, `dev-doc`, three artifact routes, Provider boundary, legacy default retirement. |
| `docs/decisions/0006-aib-native-prototype-driven-workflow.md` | file blob `10f90ff88cdf99cae777e3718319cdf60acb4c61`, same commit | Internal record | Discovery/prototype/blueprint/MVP chain, Feature/Bug/document boundaries, handoff and no second task state. |
| `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` | file blob `4b6daad0291cbb03bf03174c547285bec76b98a9`, same commit | Internal record | Current user entrypoints, state-aware menu, one-question ambiguity handling, `/aib:handoff`, `/aib:doctor`, and legacy-flow retirement. |

## Actual prior implementation read

| Source and exact path | File blob or commit | License | Material used or retired |
|---|---|---|---|
| `plugins/lingmiao-ai-bridge/skills/go/SKILL.md` | file blob `c28ba1436b3cc9b62abea9031f9875628df2dc8c`, commit `b0e6418f24eff06ae2789cf60d119c67cff48edb` | Internal project Skill | Kept the no-write/no-execution boundary, `--status` concept, and intent/scope/risk/confidence fields. Retired role aliases, agent lookup, and old framework route table. |
| `plugins/lingmiao-ai-bridge/commands/go.md` | file blob `d60ac50a06f8a3b3f635ba37617c937524437a28`, same commit | Internal project command | Kept the public `/aib:go` invocation. Retired `--agents`, role-addressing, and `/aib:init` as default routing requirements. |
| `plugins/lingmiao-ai-bridge/hooks/aib-router/index.mjs` | file blob `4d4d0af0166c82237587c7edff79ee881bfec25d`, same commit | Internal project code | Retired hook-owned agent/shortcut routing and prompt logging behavior. The single core `dispatch.mjs` now emits signals while `aib:go` owns route selection. |
| `plugins/lingmiao-ai-bridge/config/aib-routes.json` | file blob `f0b35b77f446fdd78e04fd8f9fcab847ede6654f`, same commit | Internal project config | Replaced 2.1 agents/workflows configuration with the versioned native registry and migration-only aliases. |

## Capability disposition

### Absorbed

| Prior capability | Native result |
|---|---|
| Explicit entry, intent/scope/risk/confidence classification | `aib-go/v3` route result with one registered native entry. |
| Risk-aware direct routing and one focused ambiguity question | Ordered routing checks and the one-question boundary. |
| Status-aware next-step guidance | Stable menu driven by checkpoint, task, bug, project-context, handoff, and docs signals. |
| Read-only status inspection | Three-path status allowlist from `aib-routes.json`. |
| AIB ownership and no second task state | Plane/Agent-OS remains formal task authority. `.aib-runtime` is signal/recovery metadata only. |

### Adapted

| Prior or upstream behavior | AIB adjustment |
|---|---|
| Existing agent and shortcut router | Native registry resolves user goals to `dev-*` or `artifact-*` without invoking a legacy agent or hook-owned flow. |
| Existing role and `--agents` onboarding | Employees use natural language and the state-aware menu. Internal Skill names remain implementation details. |
| Existing `--status` behavior | Status is read-only and limited to checkpoint, project-context, and handoff index. |
| Hook prompt handling | Hooks only signal route-related commands. The Skill reads the current request and makes the route decision. |

### Retired

| Legacy behavior | Reason |
|---|---|
| BMAD/OpenSpec/Superpowers/gstack route table and role aliases | ADR-0005/0006 make AIB native Skills the only default flow. |
| `--agents`, role-addressing, and framework persona selection | They expose obsolete three-system workflow concepts and violate the simple user-facing front door. |
| Hook-owned complete routing or automatic execution | ADR-0004 assigns hooks technical signals, not business workflow authority. |
| Arbitrary project scans and writes from `aib:go` | Router must remain deterministic, read-only, and unable to create competing state. |

## Verification record

- Native frontmatter includes `name`, `description`, `license`, router metadata,
  disallowed tools, status allowlist, and `aib-go/v4` contract.
- The route output enumerates all 16 native route names and the two registered
  maintenance/handoff entrypoints. The v4 front-door contract also declares the
  scoped signal vocabulary and Verify → Review → Ship state routing.
- The source map includes absorbed, adapted, and retired decisions with exact
  paths, revisions, licenses, and read date.
- The original isolated implementation did not change registry, route, hook,
  command, or other Skill files; the 2026-11-27 reconciliation below records
  the later front-door contract changes.

## 2026-11-21 installed-runtime repair

- Source: current native Skill and ADR-0005/0006 on main `5fdca8bd19142c22b8bea0680750f3a61bdb0cd4`, read 2026-11-21.
- Added dev-review to native discovery and routed shipping through a matching Review Record.
- Existing upstream versions, licenses and absorbed/adapted/retired records above remain the provenance authority; no new upstream material was introduced.

## 2026-11-27 front-door reconciliation

The current main was re-read after the merged dev-debug (PR #66),
dev-doc (PR #67) and generic artifact-draw v2 (PR #68) changes. This
optimization keeps aib:go route-only and adds no execution provider or
second state store.

- Runtime status reads remain limited to
  `.aib-runtime/checkpoint.json`,
  `.aib-runtime/project-context.json`, and
  `.aib-runtime/handoff/index.json`.
- Formal Feature, Task, Bug, Evidence, Review and delivery artifacts are
  accepted only through scoped references or pointers in those runtime files;
  the router does not scan the repository.
- The state-aware verification menu is conditional:
  missing evidence → `dev-verify`; evidence without a current Review →
  `dev-review`; matching PASS or approved WAIVED Review → `dev-ship`.
- `dev-doc/v2` is registered with its context, document-impact and audit
  scripts/schemas. `artifact-draw` remains the generic image route and keeps
  its provider capability and reference-role boundary.
