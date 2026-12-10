---
name: go
description: 统一 AIB 前门。根据用户目标、运行状态、范围、风险和置信度选择一个原生入口
license: MIT
metadata:
  contract: aib-go/v4
  stage: routing
  authority: ADR-0005 + ADR-0006 + protocols/decision-tree.md
  statusFiles: checkpoint, project-context, handoff-index
  outputs: route, state-menu, one-clarifying-question
  writes: none
  formalTaskState: Plane/Agent-OS
  migration: aliases-only
router: true
disallowedTools:
  - Bash
  - Grep
  - Glob
  - LSP
  - Agent
  - Write
  - Edit
  - NotebookEdit
  - EnterPlanMode
  - ExitPlanMode
  - EnterWorktree
  - ExitWorktree
  - mcp__*
---

# `aib:go`

`aib:go` is the single user-facing AIB front door. It identifies the user's
intent, scope, risk, confidence, and resumable signals, then selects one native
`dev-*` or `artifact-*` route. It ends after routing. The selected Skill owns
its work and its handoff.

The authoritative inputs are the user's current request and the status files
explicitly allowed by the route registry. The router does not inspect arbitrary
project files, invoke a legacy workflow, edit files, run commands, create a
plan, or maintain a task ledger.

Formal artifacts such as Features, Tasks, Bugs, evidence, Review Records and
delivery records are not part of the router's scan surface. They become
status signals only when the user supplies a scoped reference or an
allowlisted runtime file contains the pointer. The signal vocabulary and
source boundary are registered in `config/aib-routes.json` under
`entrypoints.aib:go.statusSignalVocabulary`.

The three runtime files are read-only signal indexes, not formal task state.
Missing or invalid files are ignored and fall back to the current request or
state-aware menu. A stale signal never authorizes continuation: route to the
owning Skill for refresh. An unscoped signal never triggers a repository scan.

## Input and route result

Accept either a natural-language request or an explicit `/aib:go` request. A
route result contains the following fields.

```text
[Route]
intent: <feature|bug|discover|prototype|blueprint|mvp|document|verify|review|ship|artifact|recover|other>
scope: <small|standard|large>
risk: <low|medium|high>
confidence: <0.00-1.00>
statusSignals: <checkpoint|task|bug|project-context|brownfield|handoff|docs|evidence|review|release|feature|failure|recover|artifact|none>
entry: <one native route or aib:handoff/aib:doctor>
user_request: <original request>
reason: <short evidence-based reason>
```

`entry` must resolve through `config/aib-routes.json`. Native entries are
`dev-discover`, `dev-prototype`, `dev-blueprint`, `dev-mvp`, `dev-refine`,
`dev-spec`, `dev-tasks`, `dev-build`, `dev-verify`, `dev-review`, `dev-ship`, `dev-debug`,
`dev-doc`, `artifact-draw`, `artifact-ppt`, and `artifact-diag`. A handoff or
maintenance request goes to `/aib:handoff` or `/aib:doctor` through their
registered entrypoints.

Compatibility names such as old BMAD, OpenSpec, Superpowers, gstack, TAS,
UUPM, `prototype`, `draw`, and `aib-ppt` may be recognized only to explain a
migration target. They never appear as a default menu item or a route result.
`brainstorming`, `brainstorm`, `头脑风暴`, and `设计讨论` are active AIB aliases.
Route them to `dev-discover` with `mode: brainstorm`, while keeping the route
entry itself native.

## Routing order

Apply these checks in order.

1. Honor an explicit `/aib:handoff`, `/aib:doctor`, or native route request.
2. If the request is clear and low risk, route directly without a question.
3. Use only scoped resumable signals. A matching checkpoint or handoff
   pointer has priority for a request to continue or recover. Explicit
   Feature/Bug/Task/evidence/Review/delivery references may refine the route;
   they are not discovered by scanning. A failed or blocked checkpoint routes
   to `dev-debug`, while a stale project-context pointer routes to
   `dev-doc context`. Recovered handoff signals with `resume.disposition`
   or a checkpoint pointer marked `review-required` are historical hints,
   not a ready task. Confirm the current user goal and scope, then route to
   the owning Skill for current Git/task/evidence revalidation. A stale or
   unbound recovery pointer must not trigger execution; recovery BLOCKED is not a task failure.
4. Map the user goal to one native route. Keep the user's Feature, Bug,
   prototype, artifact, or document boundary intact. When the request names
   brainstorming or a design discussion, set `entry: dev-discover` and
   `mode: brainstorm`.
5. If two starting routes remain reasonable, ask exactly one focused question
   that distinguishes them. Do not ask a sequence of workflow questions.
6. If no route has adequate evidence, show the state-aware menu and let the
   user choose. Do not silently select a legacy route.

The risk tier affects routing and downstream verification depth. It does not
invent requirements or block a low-risk task with an upstream framework. Use
`AskUserQuestion` only for a genuine choice, approval, required variable,
permission boundary, irreversible action, production action, or external send.

## State-aware menu

Show this menu for no-argument requests, low-confidence requests, and “what
next” requests. Order the options using only available signals, while keeping
the labels stable.

- **继续当前任务** → follow the checkpoint phase: `build` → `dev-build`, `verify` → `dev-verify`, `review` → `dev-review`, `ship` → `dev-ship`; an unknown or recovery-only phase goes to `/aib:handoff` for revalidation
- **新增或修改功能** → `dev-refine`
- **修复报错或 Bug** → `dev-debug`
- **了解项目或整理文档** → `dev-doc`
- **测试、验收或发布** → use the state policy in the registry:
  missing evidence → `dev-verify`, evidence ready but current Review missing
  → `dev-review`, and a matching PASS or explicitly approved WAIVED Review
  Record → `dev-ship`
- **恢复上一次会话** → `/aib:handoff --recover`

The menu may accept a free-form request. Employees do not need to remember
internal Skill names.

## Status boundary

`--status` is read-only and may inspect only these paths from the registry.

Resolve them from the current Git worktree root (explicit `AIB_PROJECT_ROOT`
first), using `../../scripts/lib/project-storage.mjs`. Follow
`../../protocols/runtime-storage.md`; do not create state in `.superpowers`,
`.aib`, the plugin directory, or a command's incidental working subdirectory.

- `.aib-runtime/checkpoint.json`
- `.aib-runtime/project-context.json`
- `.aib-runtime/handoff/index.json`

A status file is a signal, not formal task state. Never infer Context Pack freshness from presence alone. For a task requiring project context, hand off to the consuming Skill to run the scoped read-only validator; missing/invalid/required stale sources route to dev-doc context. Formal artifact signals require an explicit scoped reference or a pointer in one of the three allowlisted runtime files. The router status path allowlist remains unchanged; no full scan during --status. Plane or Agent-OS remains the
only formal task authority. The router never writes `.aib-runtime`, Feature
Specs, Bug Records, Task DAGs, `CURRENT_STATE.md`, project rules, or user
settings. Hooks can provide a signal, but they do not replace this routing
logic or start a complete flow.

## Handoff

Return one entry and its next-route reason. Do not execute that entry in the
same routing turn. Preserve the Feature/Bug/MVP/document boundary defined by
ADR-0006 and hand off the existing evidence pointers. If a route is blocked by
missing context, route to the owning native Skill instead of creating a second
state system.
