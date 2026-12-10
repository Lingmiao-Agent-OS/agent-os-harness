#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { validateUpstreamCapabilities } from "../plugins/lingmiao-ai-bridge/scripts/validate-upstream-capabilities.mjs";

const root = process.env.AIB_PLUGIN_ROOT || path.resolve(import.meta.dirname, "../plugins/lingmiao-ai-bridge");
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const exists = (relative) => fs.existsSync(path.join(root, relative));
const errors = [];
const upstreamCapabilities = validateUpstreamCapabilities(root);
if (upstreamCapabilities.status !== "PASS") errors.push(...upstreamCapabilities.errors.map((error) => `upstream capability: ${error}`));
for (const blocker of upstreamCapabilities.blockers || []) errors.push(`upstream capability ${blocker.priority}: ${blocker.skill}/${blocker.capability}: ${blocker.gap}`);
const hooks = read(path.join(root, "hooks", "hooks.json"));
const expectedEvents = ["SessionStart", "UserPromptSubmit", "PreToolUse", "PreCompact", "Stop", "SessionEnd"];

if (JSON.stringify(Object.keys(hooks.hooks)) !== JSON.stringify(expectedEvents)) {
  errors.push("hooks.json must contain exactly the six core events in order");
}

let hookCommands = 0;
for (const [event, registrations] of Object.entries(hooks.hooks)) {
  if (registrations.length !== 1 || registrations[0].hooks?.length !== 1) {
    errors.push(`${event} must have one registration and one command`);
  }

  for (const registration of registrations) {
    for (const hook of registration.hooks || []) {
      hookCommands += 1;
      if (!hook.command.includes("hooks/dispatch.mjs")) {
        errors.push(`${event} does not dispatch through dispatch.mjs`);
      }
    }
  }
}

if (hookCommands !== 6) {
  errors.push(`expected 6 hook commands, got ${hookCommands}`);
}

const activeHookEntries = new Set([
  "cmm",
  "lib",
  "dispatch.mjs",
  "hooks-codex.json",
  "hooks-cursor.json",
  "hooks.json",
  "skill-metadata-guard",
]);
for (const entry of fs.readdirSync(path.join(root, "hooks"), { withFileTypes: true })) {
  if (!activeHookEntries.has(entry.name)) {
    errors.push(`unexpected active Hook entry ${entry.name}`);
  }
}

const pluginManifest = read(path.join(root, ".claude-plugin", "plugin.json"));
const cmmArgs = pluginManifest.mcpServers?.["codebase-memory"]?.args || [];
if (!cmmArgs.some((arg) => arg.includes("hooks/cmm/launch.mjs")) || !exists("hooks/cmm/launch.mjs")) {
  errors.push("codebase-memory MCP must use the retained hooks/cmm/launch.mjs launcher");
}
const contextArgs = pluginManifest.mcpServers?.["context-mode"]?.args || [];
if (!contextArgs.some((arg) => arg.includes("mcp/context-mode/start.mjs")) ||
    !exists("mcp/context-mode/start.mjs") ||
    !exists("mcp/context-mode/server.bundle.mjs") ||
    !exists("mcp/context-mode/cli.bundle.mjs") ||
    !exists("mcp/context-mode/package.json")) {
  errors.push("Context Mode must remain a complete resident MCP package");
}
const imageMcp = pluginManifest.mcpServers?.["image-mcp"];
if (!imageMcp || imageMcp.type !== "http" || !imageMcp.url || !imageMcp.headers?.Authorization || !imageMcp.headers?.["X-Img-Provider"]) {
  errors.push("image-mcp must remain a resident HTTP MCP registration with credential/provider headers");
}

for (const host of ["codex", "cursor"]) {
  const manifestPath = `.${host}-plugin/plugin.json`;
  if (!exists(manifestPath)) { errors.push(`${host} native plugin manifest is missing`); continue; }
  const manifest = read(path.join(root, manifestPath));
  if (manifest.name !== pluginManifest.name || manifest.version !== pluginManifest.version || manifest.skills !== "./skills/") errors.push(`${host} manifest identity and Skills must match AIB`);
  if (manifest.hooks !== `./hooks/hooks-${host}.json` || manifest.mcpServers !== `./mcp/mcp-${host}.json`) errors.push(`${host} must discover its native Hook and MCP files`);
  const registrations = read(path.join(root, `hooks/hooks-${host}.json`));
  const events = host === "codex" ? expectedEvents : ["sessionStart", "beforeSubmitPrompt", "preToolUse", "preCompact", "stop", "sessionEnd"];
  if (JSON.stringify(Object.keys(registrations.hooks)) !== JSON.stringify(events)) errors.push(`${host} native Hook event names are invalid`);
  if (host === "cursor" && (registrations.version !== 1 || !Array.isArray(manifest.rules) || manifest.rules.length)) errors.push("Cursor must use Hook schema v1 and explicit session-context rules");
  const providers = read(path.join(root, `mcp/mcp-${host}.json`)).mcpServers;
  for (const [name, entrypoint] of [["context-mode", "mcp/context-mode/start.mjs"], ["codebase-memory", "hooks/cmm/launch.mjs"]]) {
    const server = providers?.[name];
    if (server?.command !== "node" || !server.args?.some(arg => arg.endsWith(entrypoint)) || !exists(entrypoint)) errors.push(`${host} ${name} startup closure is missing`);
    if (host === "codex" && (server?.cwd !== "." || server?.args?.some(arg => arg.includes("${")))) errors.push("Codex MCP paths must use its plugin-relative cwd contract");
  }
  if (providers?.["image-mcp"]?.type !== "http") errors.push(`${host} image-mcp must remain resident`);
}

if (!exists("providers/octop-memory/client.mjs")) {
  errors.push("Octop Memory provider adapter must remain available outside the core Hook root");
}

for (const retiredPath of [
  "bin",
  "vendor",
  ".bmad",
  "hooks/ctx",
  "hooks/package.json",
  "hooks/scripts",
  "scripts/hooks-doctor.mjs",
  "scripts/migrate-to-aib-router.sh",
  "scripts/sync",
]) {
  if (exists(retiredPath)) {
    errors.push(`retired runtime or dependency path remains active: ${retiredPath}`);
  }
}
const configEntries = new Set(["aib-components.json", "aib-contracts.json", "aib-routes.json", "upstream-capabilities.json"]);
if (exists("archive")) errors.push("active plugin archive directory must be removed from main");
for (const entry of fs.readdirSync(path.join(root, "config"), { withFileTypes: true })) {
  if (!entry.isFile() || !configEntries.has(entry.name)) errors.push(`unexpected active config entry ${entry.name}`);
}
const routes = read(path.join(root, "config", "aib-routes.json"));
if (routes.version !== "3.0") {
  errors.push("route registry version must be 3.0");
}

const routeNames = new Set(routes.routes.map((route) => route.name));
if (routeNames.size !== routes.routes.length) errors.push("native routes must have unique names");

const goEntrypoint = routes.entrypoints?.["aib:go"];
const goSignals = goEntrypoint?.statusSignalVocabulary;
const expectedGoSignals = [
  "checkpoint", "task", "bug", "project-context", "brownfield", "handoff", "docs",
  "evidence", "review", "release", "feature", "failure", "recover", "artifact", "none",
];
if (!goEntrypoint?.does_not_execute || !Array.isArray(goEntrypoint.status_file_allowlist) ||
    JSON.stringify(goEntrypoint.status_file_allowlist) !== JSON.stringify([
      ".aib-runtime/checkpoint.json",
      ".aib-runtime/project-context.json",
      ".aib-runtime/handoff/index.json",
    ])) {
  errors.push("aib:go must remain a read-only router with the three-path status allowlist");
}
if (JSON.stringify(goSignals?.allowed) !== JSON.stringify(expectedGoSignals) ||
    JSON.stringify(goSignals?.runtime) !== JSON.stringify({
      checkpoint: ".aib-runtime/checkpoint.json",
      projectContext: ".aib-runtime/project-context.json",
      handoff: ".aib-runtime/handoff/index.json",
    }) ||
    goSignals?.policy?.unscoped !== "do-not-scan; require-explicit-reference-or-menu") {
  errors.push("aib:go status signal vocabulary or scoped-read policy is incomplete");
}
const verifyMenu = routes.menu?.find((item) => item.id === "verify");
if (JSON.stringify(verifyMenu?.stateRouting) !== JSON.stringify({
  noEvidence: "dev-verify",
  evidenceReadyNoCurrentReview: "dev-review",
  reviewPassOrApprovedWaived: "dev-ship",
})) {
  errors.push("verify menu must expose evidence -> Review -> Ship conditional routing");
}
for (const route of routes.routes) {
  for (const next of route.next || []) if (!routeNames.has(next)) errors.push(`${route.name} routes to missing ${next}`);
  for (const relative of [...(route.runtimeContracts?.scripts || []), ...(route.runtimeContracts?.schemas || [])]) {
    if (path.isAbsolute(relative) || relative.split(/[\\/]/).includes("..") || !exists(relative)) errors.push(`${route.name} runtime contract is missing from the installed payload: ${relative}`);
  }
}
if (routes.routes.find(route => route.name === "dev-debug")?.next?.includes("dev-ship")) errors.push("dev-debug must pass verification and Review before shipping");
const devDocRoute = routes.routes.find((route) => route.name === "dev-doc");
if (!devDocRoute?.runtimeContracts?.scripts?.includes("contracts/documents/doc-contract.mjs") ||
    !devDocRoute.runtimeContracts.scripts.includes("skills/dev-doc/scripts/validate-project-context.mjs") ||
    !devDocRoute.runtimeContracts.scripts.includes("skills/dev-doc/scripts/validate-doc-impact.mjs") ||
    !devDocRoute.runtimeContracts.schemas?.includes("contracts/documents/project-context.schema.json") ||
    !devDocRoute.runtimeContracts.schemas.includes("contracts/documents/doc-audit.schema.json")) {
  errors.push("dev-doc must declare its v2 context, impact and audit contracts");
}
const devDocSkill = fs.readFileSync(path.join(root, "skills", "dev-doc", "SKILL.md"), "utf8");
if (!/^metadata:\s*$/m.test(devDocSkill) ||
    !/^  contract:\s*dev-doc\/v2\s*$/m.test(devDocSkill) ||
    !devDocSkill.includes("statusAuthority: Plane/Agent-OS")) {
  errors.push("dev-doc Skill metadata must declare dev-doc/v2 and formal status authority");
}

for (const name of ["dev-discover","dev-prototype","dev-blueprint","dev-mvp","dev-refine","dev-spec","dev-tasks","dev-build","dev-verify","dev-review","dev-ship","dev-debug","dev-doc","artifact-draw","artifact-ppt","artifact-diag"]) {
  if (!routeNames.has(name)) {
    errors.push(`missing native route ${name}`);
  }
}

const skillNames = new Set(["go","dev-discover","dev-prototype","dev-blueprint","dev-mvp","dev-refine","dev-spec","dev-tasks","dev-build","dev-verify","dev-review","dev-ship","dev-debug","dev-doc","artifact-draw","artifact-ppt","artifact-diag","cnb-migrate","cnb-pr","cnb-setup","repo-sync"]);
for (const entry of fs.readdirSync(path.join(root, "skills"), { withFileTypes: true })) {
  if (entry.name === ".gitignore") {
    continue;
  }
  if (!entry.isDirectory() || !skillNames.has(entry.name)) {
    errors.push(`unexpected active Skill entry ${entry.name}`);
  }
}

const commandNames = new Set(["doctor.md", "go.md", "handoff.md"]);
for (const entry of fs.readdirSync(path.join(root, "commands"), { withFileTypes: true })) {
  if (!entry.isFile() || !commandNames.has(entry.name)) {
    errors.push(`unexpected active command entry ${entry.name}`);
  }
}

// An installed plugin is intentionally valid without historical archives.
for (const [name, entry] of Object.entries(routes.entrypoints)) {
  if (!entry.script) continue;
  const resolved = path.resolve(root, entry.script);
  if (entry.scriptRoot !== "plugin" || !resolved.startsWith(path.resolve(root) + path.sep) || !fs.existsSync(resolved)) {
    errors.push(`${name} must resolve to an implementation inside the installed plugin`);
  }
}
for (const name of skillNames) {
  const file = path.join(root, "skills", name, "SKILL.md");
  if (!fs.existsSync(file)) { errors.push(`missing Skill ${name}`); continue; }
  const content = fs.readFileSync(file, "utf8");
  if (/archive\/|staging\/core\//.test(content)) errors.push(`${name} requires material outside the active installation`);
  if (name === "repo-sync") {
    const header = content.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1] ?? "";
    if (!/^disable-model-invocation:[ \t]*true[ \t]*\r?$/m.test(header)) errors.push("repo-sync must remain manual-only");
    if (!exists("skills/repo-sync/repo-sync.mjs") || !exists("skills/repo-sync/source-record.md")) errors.push("repo-sync implementation and provenance must ship inside the plugin");
  }
}
if ([...routeNames, ...Object.keys(routes.entrypoints)].some(name => /^(?:aib:)?repo-sync$/.test(name))) {
  errors.push("repo-sync must not enter the default AIB route");
}

const components = read(path.join(root, "config", "aib-components.json"));
const contracts = read(path.join(root, "config", "aib-contracts.json"));
for (const [name, contract] of Object.entries({ feature: contracts.feature, bug: contracts.bug, evidence: contracts.evidence, ...contracts.contracts })) {
  if (!contract.schema || !contract.validator || !exists(contract.schema) || !exists(contract.validator)) { errors.push(`${name} contract must resolve to its bundled schema and validator`); continue; }
  const schema = read(path.join(root, contract.schema));
  if (JSON.stringify([...(contract.required || [])].sort()) !== JSON.stringify([...(schema.required || [])].sort())) errors.push(`${name} registered required fields drift from its schema`);
}
const coreAcceptance = contracts.acceptance?.coreScenarios;
if (!coreAcceptance || coreAcceptance.contract !== "aib/core-scenarios/v1"
  || coreAcceptance.profile !== "d13.4-core"
  || !coreAcceptance.schema || !coreAcceptance.validator
  || !exists(coreAcceptance.schema) || !exists(coreAcceptance.validator)
  || !Array.isArray(coreAcceptance.requiredScenarioIds)
  || coreAcceptance.requiredScenarioIds.length !== 6) {
  errors.push("D13.4 core scenario acceptance contract must be registered and bundled");
}
const reviewSchema = read(path.join(root, "contracts/review/review-record.schema.json"));
const reviewRoute = routes.routes.find((route) => route.name === "dev-review");
const verifyRoute = routes.routes.find((route) => route.name === "dev-verify");
const shipRoute = routes.routes.find((route) => route.name === "dev-ship");
if (!exists("contracts/review/review-record.schema.json")) errors.push("Review Record schema is missing");
if (!verifyRoute?.next?.includes("dev-review")) errors.push("dev-verify must hand off to dev-review");
if (!reviewRoute?.inputs?.includes("review-provider") || !reviewRoute?.inputs?.includes("previous-review-record") || !reviewRoute?.inputs?.includes("changed-since")) errors.push("dev-review must declare Provider and incremental review inputs");
if (!shipRoute?.inputs?.includes("review-record") || JSON.stringify(shipRoute.reviewStatuses) !== JSON.stringify(["PASS", "WAIVED"])) errors.push("dev-ship must consume PASS or WAIVED Review Records");
const hud = components.core?.["claude-hud"];
if (!hud?.bundled || hud.default_hook !== false || JSON.stringify(hud.hosts) !== '["claude"]') errors.push("Claude HUD must ship as a Claude-only statusLine, not an AIB Hook");
for (const file of ["statusline.mjs", "aib-default-config.json", "upstream/hud.mjs", "upstream/collector.mjs", "upstream/fence.mjs", "upstream/src/main.ts", "upstream/LICENSE"]) {
  if (!exists(`components/claude-hud/${file}`)) errors.push(`missing bundled Claude HUD file: ${file}`);
}
if (!components.providers?.ocr?.review_provider || components.providers.ocr.preferred_mode !== "delegation" || components.providers.ocr.default !== false) errors.push("OCR must be an on-demand Doctor-managed delegation Provider");
if (JSON.stringify(components.review?.provider_kinds) !== JSON.stringify(["ocr", "manual", "host"]) || components.review.preferred_provider !== "ocr" || components.review.doctor_managed !== true) errors.push("Review Provider ownership is incomplete");
if (!contracts.reviewStatuses?.includes("WAIVED") || !contracts.contracts?.reviewRecord?.required?.includes("reviewRelation")) errors.push("Review Record contract must register WAIVED and incremental fields");
if (!reviewSchema.properties?.result?.enum?.includes("WAIVED") || !reviewSchema.properties?.provider?.properties?.mode?.enum?.includes("delegation")) errors.push("Review Record schema must support WAIVED and delegation");
const buildSkill = fs.readFileSync(path.join(root, "skills", "dev-build", "SKILL.md"), "utf8");
const verifySkill = fs.readFileSync(path.join(root, "skills", "dev-verify", "SKILL.md"), "utf8");
if (!exists("scripts/doctor.mjs") || !exists("scripts/handoff.mjs") || !exists("contracts/review/validate-review.mjs") || !exists("scripts/bootstrap-browser.mjs") || !exists("providers/browser/browser.mjs")) errors.push("platform CLIs and browser bootstrap must ship inside the plugin");
if (!buildSkill.includes("does not run a full repository Code Review")) errors.push("dev-build must delegate full repository Review to dev-review");
if (!verifySkill.includes("does not perform a full repository Code Review")) errors.push("dev-verify must not duplicate full repository Review");


// ADR-0020: global scripts are infrastructure entrypoints, not a domain dump.
const globalScripts = new Set(["doctor.mjs", "handoff.mjs", "bootstrap-browser.mjs", "validate-upstream-capabilities.mjs"]);
for (const entry of fs.readdirSync(path.join(root, "scripts"), { withFileTypes: true })) {
  if (entry.isDirectory() ? entry.name !== "lib" : !entry.isFile() || !globalScripts.has(entry.name)) {
    errors.push("unexpected plugin-level script: " + entry.name + " (assign a Skill, shared contract, or Provider owner)");
  }
}
for (const route of routes.routes) {
  for (const relative of [...(route.runtimeContracts?.scripts || []), ...(route.runtimeContracts?.schemas || [])]) {
    if (!relative.startsWith("skills/" + route.name + "/") && !relative.startsWith("contracts/") && !relative.startsWith("providers/")) {
      errors.push(route.name + " runtime contract lacks a valid owner: " + relative);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(JSON.stringify({
  status: "PASS",
  hookCommands,
  nativeRoutes: routes.routes.length,
  activeHookEntries: activeHookEntries.size,
  activeSkills: skillNames.size,
  activeCommands: commandNames.size
}));
