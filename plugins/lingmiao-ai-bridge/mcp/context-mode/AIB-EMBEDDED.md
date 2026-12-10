# Context Mode in AIB

This directory is the **AIB embedded MCP distribution** of Context Mode
1.0.169. The upstream README and Elastic-2.0 LICENSE remain intact. It is
installed as part of the AIB plugin directory; it is not a standalone npm,
Claude, Codex, or Cursor plugin installation.

## Runtime and ownership

- `start.mjs` is AIB's only MCP startup entry. It requires **Node >=22.5.0**.
- Before importing the server bundle it checks package files, recorded SHA-256
  digests, exact dependency versions, and an in-memory native SQLite/FTS5 query.
- Startup never installs dependencies, checks npm for updates, enables an
  independent `context-mode@context-mode` plugin, repairs its cache, or deploys
  hooks to user settings. A missing or incompatible runtime exits nonzero with
  `AIB_CONTEXT_MODE_NOT_READY` and an explicit repair command on stderr.
- The upstream embedded mode is selected before bundle evaluation. AIB supplies
  the stdio lifecycle; the bundle's standalone boot routine is not called.
- MCP processing, indexing, search, statistics, purge, and explicit Insight
  operations remain provider tools. `ctx_doctor` reports AIB package readiness.
  Independent `ctx_upgrade` is not exposed: `/aib:doctor` owns installation,
  repair, upgrades and rollback.
- Tool execution still follows the user's requested operation: fetch tools may
  access the network and execution tools may run commands. The startup guarantee
  is not a network sandbox for explicitly invoked tools.

Data is scoped to `AIB_CONTEXT_MODE_DATA_DIR`, then `CONTEXT_MODE_DIR`, then
`$XDG_STATE_HOME/aib/context-mode` (default `~/.local/state/aib/context-mode`) on
Unix, or `%LOCALAPPDATA%/aib/context-mode` on Windows. The project is
`AIB_PROJECT_ROOT`, then `CONTEXT_MODE_PROJECT_DIR`, then the caller's cwd.
Launching the provider does not change cwd or rewrite project rule files.

## Install or repair

Doctor first shows a read-only plan. The direct equivalent is:

```sh
node scripts/setup.mjs --json
node scripts/setup.mjs --confirm --json
```

Run these from this provider directory, or use the absolute script path. Only
the second command installs. It uses `npm ci` with `package-lock.json`, stages
the dependencies beside the provider, validates SQLite/FTS5, and replaces only
the provider's `node_modules`. A concurrent install is rejected by an exclusive
lock. Installation failure keeps the previous dependencies; an interrupted
installation leaves its lock/staging directory for explicit investigation.
It does not edit host settings, MCP registration, user rules, or global npm
packages. Native build prerequisites or a matching prebuilt better-sqlite3
binary must be available on the target machine.

The four external runtime dependencies are exact versions in `package.json`;
all transitive versions and package integrities are fixed by the committed
lockfile. The MCP SDK and schema validator are already included in the pinned
server bundle. The root package has no postinstall/build lifecycle, no missing
adapter exports, and no global CLI `bin` entry. `cli.bundle.mjs` and the original
maintenance helpers are retained upstream material, outside the supported AIB
entry path. Do not use their standalone install/upgrade flows on this embedded
distribution. Plugin-copy installation must retain the committed lockfile;
this private package is not published as an npm tarball.

## Readiness and evidence

```sh
node scripts/runtime.mjs --json
node scripts/runtime.mjs --probe-native --json
```

`READY` without a native probe means the package and direct dependencies match;
`native: NOT_RUN` is reported explicitly. The native probe opens only an
in-memory SQLite database and tests FTS5. An MCP handshake and real tool calls
are separate integration evidence:

```sh
AIB_CONTEXT_MODE_INTEGRATION=1 node --test tests/aib-core/context-mode.test.mjs
```

Run that command from the repository root after installing the provider's
dependencies. It exercises a copied, isolated provider directory with an
isolated home: initialize, tools/list, index, search, diagnostics, shutdown,
and preservation of unrelated host settings and standalone provider data.
Real Claude Code, Codex and Cursor acceptance is recorded separately.

## Vendor patch record

`runtime-manifest.json` records the upstream version and license, the baseline
vendor SHA-256, and the resulting bundle/lock hashes. Its exact `before`/`after`
patch entries explain every change to the minified server bundle:

1. Skip independent-plugin cache healing in embedded mode, including after a
   tool call.
2. Skip standalone temporary-database cleanup in embedded mode.
3. Skip cleanup and purge of the independent legacy `~/.context-mode/content`.
4. Delegate maintenance diagnostics and upgrades to AIB.
5. Export the already bundled stdio transport, a maintenance-tool registration
   hook and an embedded cleanup function.

When updating the vendor version, reapply only reviewed patches to the new
upstream artifact, regenerate the dependency lock and hashes, and repeat the
integration tests. The recorded baseline is the bundle already retained in
this repository; it is not a claim that all upstream release files were
vendored or that upstream npm and repository bytes are identical.
