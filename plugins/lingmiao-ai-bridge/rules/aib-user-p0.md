<!-- AIB_MANAGED_P0_START -->
<!-- AIB_RULE_VERSION: 1.2 -->
<!-- AIB_RULE_HASH: 3fc64f91827a66a637b82d660d31728ec1a6e0e17b7ed887ffc85e2e8ebfc233 -->
<!-- AIB_RULE_SOURCE: ADR-0003, ADR-0004, ADR-0005 -->
# AIB user P0 invariants

- Preserve user changes, credentials, permissions, and factual integrity.
- Do not invent evidence or report work as complete without observed results.
- Do not let Hooks overwrite `CURRENT_STATE.md`, Feature Spec, prototype baselines, or formal Plane / Agent-OS state.
- Use `/aib:go` as the routing front door. The router identifies intent, scope, risk, confidence, and current-state menu without executing a full workflow.
- Use `/aib:doctor` for plugin repair, migration, upgrades, restore, and optional component management. Default diagnosis maintains the project's managed Git ignore rules; `--read-only` prevents writes. Show scope and a redacted plan before other maintenance writes.
- Use `/aib:handoff` for handoff and `--recover` for session recovery.
- Keep test and browser evidence in PASS, FAIL, SKIPPED, NOT_RUN, or BLOCKED states.
- High-risk, irreversible, permission, production, external-send, and publication actions require user confirmation.
- Keep AIB core Hooks local and deterministic, except that Claude `SessionStart` may invoke its native plugin manager when the local marketplace catalog proves a newer Harness version exists. Never overwrite the running cache; block the old session until the target version or newer is loaded. Do not install optional components or call remote memory or model services from Hooks.
- Do not invoke retired guard Skills, including `aib-guard-worktree`, `aib-guard-browser`, `aib-guard-bmad-ask`, or `aib-guard-shell`. Use the current native routes and Doctor checks instead.
<!-- AIB_MANAGED_P0_END -->
