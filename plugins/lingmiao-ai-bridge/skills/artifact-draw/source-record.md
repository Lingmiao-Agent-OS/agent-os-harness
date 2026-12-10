# `artifact-draw` source record

This record documents the material read while creating the native AIB
`artifact-draw` skill. The skill is an adaptation. It does not copy provider credentials or move
provider maintenance into the Skill. Context Mode and image-mcp are resident
plugin registrations, while Doctor owns their diagnosis, credentials, upgrades,
repair, and optional-component boundaries. Retrieval and verification were performed
on 2026-11-21 UTC.

## Exact sources read

| ID | Source and exact path | Pinned version and source date | License | Material used |
| --- | --- | --- | --- | --- |
| AIB-ADR5 | `docs/decisions/0005-skill-and-hook-simplification.md` in `ripotala2024/lingmiao-marketplace` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`; read 2026-11-21 | Internal decision record. Repository license was not exposed by the fetched tree. No decision text is redistributed. | `artifact-draw` is one of three independent artifact skills. Doctor owns provider installation, upgrades, credentials, and optional-component boundaries. Exact diagrams belong to `artifact-diag`. |
| AIB-ADR6 | `docs/decisions/0006-aib-native-prototype-driven-workflow.md` in `ripotala2024/lingmiao-marketplace` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`; read 2026-11-21 | Internal decision record. Repository license was not exposed by the fetched tree. No decision text is redistributed. | Artifact skills are callable outputs from the native route, preserve Feature/Task authority, and contribute evidence without creating a second task system. |
| AIB-DTREE | `plugins/lingmiao-ai-bridge/protocols/decision-tree.md` in `ripotala2024/lingmiao-marketplace` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`; read 2026-11-21 | Internal protocol. Repository license was not exposed by the fetched tree. | Natural-language and `aib:go` routing, explicit output selection, evidence statuses, and the boundary between output skills and lifecycle skills. |
| DRAW | `plugins/lingmiao-ai-bridge/skills/draw/SKILL.md` in `ripotala2024/lingmiao-marketplace` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`; source date 2026-11-21, read 2026-11-21 | Internal AIB skill. Repository license was not exposed by the fetched tree. | Image operation selection, prompt expansion, image generation/edit/multi-reference tool mapping, explicit size rules, result display, remote edit-path limitation, error handling, and provider metadata. |
| IMG-HOOK | `plugins/lingmiao-ai-bridge/hooks/image-mcp/ensure-key.mjs` in `ripotala2024/lingmiao-marketplace` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`; source date 2026-11-21, read 2026-11-21 | Internal AIB runtime code. Repository license was not exposed by the fetched tree. | Key derivation precedence, settings-versus-process environment precedence, minimum key length, idempotent atomic writes, and the boundary that a hook must not block sessions. These details are documented as provider responsibility, not reimplemented here. |
| IMG-CONFIG | `plugins/lingmiao-ai-bridge/.claude-plugin/plugin.json` in `ripotala2024/lingmiao-marketplace` | commit `b0e6418f24eff06ae2789cf60d119c67cff48edb`; source date 2026-11-21, read 2026-11-21 | Internal plugin manifest. Repository license was not exposed by the fetched tree. | Resident `image-mcp` HTTP provider name, URL and header contract. The native skill does not hard-code secrets or manage provider credentials. |
| IMGGEN | Executor-owned `e0/.system/imagegen/SKILL.md`, package `imagegen`, read 2026-11-21 | Current executor skill revision; no public Git commit or source date was exposed. | Executor-owned skill license was not exposed. It is referenced for runtime behavior only and not redistributed. | Built-in image generation preferred, generate-versus-edit intent, host-visible edit targets, transparent-background handling, non-destructive project saves, one-call-per-distinct-asset rule, prompt specificity, and post-generation inspection. |

## Capability disposition

### absorbed

| Source capability | Native result |
| --- | --- |
| Generate, edit, batch, and multi-reference operation choice from `draw` | `artifact-draw` has explicit `generate`, `edit`, `composite`, and `variant` routing, with separate calls for distinct assets. |
| Prompt shaping, explicit size selection, and exact-text handling | The skill preserves specific requests, records the final prompt, passes supported sizes explicitly, and validates in-image text. |
| Provider result metadata and image-specific error categories | The contract records provider, requested/observed size, transparency, output path, and validation status. Failure handling covers credentials, rate limits, size mismatch, and unsupported paths. |
| Built-in-first, transparent output, host-visible edit target, and project save behavior from `imagegen` | The provider section prefers the host's built-in surface, preserves alpha, requires a visible edit target or approved upload, and saves project-bound assets into the repository. |
| Non-destructive iteration and one-variable recheck | Baselines are retained, existing files are not overwritten without explicit replacement, and each iteration changes one declared variable. |

### adapted

| Source capability | AIB adaptation |
| --- | --- |
| `draw`'s image-mcp-specific zero-configuration assumptions | Provider installation, credential derivation, repair, and upgrades are owned by `/aib:doctor`. The skill consumes an approved provider and reports its state without modifying settings. |
| Remote image-mcp edit limitation | The skill makes reference roles explicit and requires a host-visible attachment or provider-supported upload before editing. It marks unsupported local paths `BLOCKED` instead of retrying. |
| Legacy `draw` result-display conventions | Every run emits a versioned artifact record with prompt, size, transparency, provider, output, and validation evidence that can be consumed by the native route. |
| Image output as a free-form conversation result | Project-bound output follows repository asset conventions and remains separate from Feature/Task status. Preview-only output may stay in runtime storage. |
| `imagegen` CLI fallback | No implicit CLI or model switch is added. A provider unavailable error routes to Doctor or an explicitly authorized provider path. |

### retired

| Source capability | Reason |
| --- | --- |
| Direct edits to `~/.claude/settings.json` from the image skill | Violates the ADR-0005 Doctor-only maintenance boundary and exposes a second provider-maintenance path. |
| Treating resident `image-mcp` registration as proof that the endpoint or credential is reachable | The provider is always registered for `artifact-draw`, while Doctor still diagnoses endpoint, credential, rate-limit, and host availability. |
| Sending `api_key` through an image operation | Credentials belong to the host/provider configuration and must never be copied into prompts or tool arguments. |
| Repeated retries for unsupported local `image_path` values | The source documents this as a permanent remote-service limitation. Native handling reports the blocker and requests a supported attachment/upload. |
| `draw` as a separately exposed default workflow entry | ADR-0005 maps it to the single native `artifact-draw` route. |

## Verification

- Frontmatter parsed and `name` is `artifact-draw`.
- Contract includes `generate`, `edit`, `composite`, and `variant`, project-bound and preview-only delivery, output validation, and the statuses `PASS`, `FAIL`, `SKIPPED`, `NOT_RUN`, and `BLOCKED`.
- References to exact diagram and presentation outputs route to `artifact-diag` or `artifact-ppt`.
- Provider registration is supplied by the plugin manifest. Credential mutation, diagnosis, repair, hook registration, formal task state, and release publishing remain outside the Skill.
- Source record contains exact repository paths, pinned commit, license status, retrieval date, and `absorbed`/`adapted`/`retired` capability tables.
- The original v1 source-record work did not modify registry, route, hook, manifest, user rule, or third-party component files; the later v2 increment intentionally adds the route, contract, runtime validator and component policy changes recorded below.


## 2026-11-27 generic v2 audit

The v2 increment rechecked the native skill against generic upstream image workflows. The sources were used for contract design only; no provider credential, model-specific default, game taxonomy, game asset directory, or third-party runtime was copied.

| ID | Source | Material absorbed or adapted |
| --- | --- | --- |
| OAI-IMAGEGEN | OpenAI imagegen skill and prompting reference, read 2026-11-27 | Independent generate/edit intent, one asset versus variants, explicit input-image roles, structured prompt fields, preserve clauses, exact text handling, transparent output, targeted iteration, and non-destructive saves. |
| OAI-CREATIVE | OpenAI creative-production contract references source-preservation, exact-content, and deterministic-exports, read 2026-11-27 | Preserve identity, silhouette, proportions, materials, colors and approved content; use deterministic handling for exact labels, numbers, logos, dimensions and legal text; retain provenance for publish-ready artifacts. |
| ROUTER | pang-cream/codex-image-router, reviewed 2026-11-27 | Compact provider receipts with requested/actual dimensions, byte count and SHA-256; capability discovery; no base64 in the agent context; credentials and base URL remain outside operation arguments. |
| UNIVERSAL | SnowSky1/universal-imagegen-agent/SKILL.md, reviewed 2026-11-27 | Runtime-neutral taxonomy, dry-run before costly execution, explicit provider configuration boundary, batch versus variants, alpha capability gate, and one-variable refinement. |
| GEMINI-STUDIO | cybermanhao/gemini-image-generate/SKILL.md, reviewed 2026-11-27 | Multi-reference ordering and multi-turn refinement concepts were considered as provider capability patterns, but model-specific signatures and API fields remain outside the generic AIB contract. |

### v2 disposition

- **absorbed:** generic operation intent, reference roles, preserve clause, exact-content guard, capability snapshot, compact result receipt, requested-versus-observed size, alpha validation, provenance and bounded iteration.
- **adapted:** provider discovery becomes an AIB capability snapshot; image-mcp remains a preferred resident route but is no longer a hard dependency; runtime validation is read-only and does not install or repair providers.
- **retired:** provider-specific model IDs, API payloads, CLI installation flows, game-specific asset categories, domain-specific prompt libraries and automatic judge loops.

Verification for this increment covers the schema, validator, route binding and fixture tests. Real host generation, Provider authentication, visual review and cross-host acceptance remain NOT_RUN until exercised separately.
