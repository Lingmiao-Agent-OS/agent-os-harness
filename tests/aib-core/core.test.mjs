import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const here = path.resolve(import.meta.dirname, "../../plugins/lingmiao-ai-bridge");
const dispatch = path.join(here, "hooks", "dispatch.mjs");

function run(event, payload = {}, cwd, extraEnv = {}) {
  const r = spawnSync(process.execPath, [dispatch], {
    cwd,
    input: JSON.stringify({ hook_event_name: event, session_id: "test-session", ...payload }),
    encoding: "utf8",
    env: { ...process.env, HOME: path.join(cwd, "home"), CLAUDE_CONFIG_DIR: path.join(cwd, "home/.claude"), CODEX_HOME: "", AIB_HOST: "claude", AIB_DATA_DIR: path.join(cwd, "private-aib"), AIB_PROJECT_ROOT: cwd, ...extraEnv },
  });
  return { r, out: r.stdout ? JSON.parse(r.stdout) : null };
}

test("hooks.json has exactly six dispatch registrations", () => {
  const h = JSON.parse(fs.readFileSync(path.join(here, "hooks", "hooks.json")));
  const entries = Object.entries(h.hooks);
  assert.deepEqual(entries.map(([k]) => k), ["SessionStart", "UserPromptSubmit", "PreToolUse", "PreCompact", "Stop", "SessionEnd"]);
  assert.equal(entries.reduce((n, [, v]) => n + v.reduce((m, c) => m + c.hooks.length, 0), 0), 6);
  for (const [, v] of entries) assert.match(v[0].hooks[0].command, /hooks\/dispatch\.mjs/);
});

test("active plugin roots expose only the retained Hook runtime and native boundary", () => {
  const allowedHooks = new Set(["cmm", "lib", "dispatch.mjs", "hooks-codex.json", "hooks-cursor.json", "hooks.json", "skill-metadata-guard"]);
  const actualHooks = new Set(fs.readdirSync(path.join(here, "hooks")));
  assert.deepEqual([...actualHooks].sort(), [...allowedHooks].sort());

  assert.deepEqual(fs.readdirSync(path.join(here, "config")).sort(), ["aib-components.json", "aib-contracts.json", "aib-routes.json", "upstream-capabilities.json"]);

  for (const retiredPath of ["bin", "vendor", ".bmad", "hooks/ctx", "hooks/package.json", "hooks/scripts", "scripts/hooks-doctor.mjs", "scripts/migrate-to-aib-router.sh", "scripts/sync"]) {
    assert.equal(fs.existsSync(path.join(here, retiredPath)), false, `retired path remains active: ${retiredPath}`);
  }
  assert.equal(fs.existsSync(path.join(here, "archive")), false, "active plugin archive directory must be removed");

  const h = JSON.parse(fs.readFileSync(path.join(here, "hooks", "hooks.json")));
  const manifest = JSON.parse(fs.readFileSync(path.join(here, ".claude-plugin", "plugin.json")));
  assert.ok(manifest.mcpServers["codebase-memory"].args.some((arg) => arg.includes("hooks/cmm/launch.mjs")));
  assert.equal(fs.existsSync(path.join(here, "hooks/cmm/launch.mjs")), true);
  assert.ok(manifest.mcpServers["context-mode"].args.some((arg) => arg.includes("mcp/context-mode/start.mjs")));
  assert.equal(fs.existsSync(path.join(here, "mcp/context-mode/start.mjs")), true);
  assert.equal(fs.existsSync(path.join(here, "mcp/context-mode/server.bundle.mjs")), true);
  assert.equal(fs.existsSync(path.join(here, "mcp/context-mode/cli.bundle.mjs")), true);
  assert.equal(fs.existsSync(path.join(here, "mcp/context-mode/package.json")), true);
  assert.equal(manifest.mcpServers["image-mcp"].type, "http");
  assert.equal(manifest.mcpServers["image-mcp"].headers["X-Img-Delivery"], "inline");
  assert.equal(fs.existsSync(path.join(here, "providers/octop-memory/client.mjs")), true);
  assert.doesNotMatch(JSON.stringify(h), /octop-memory/);
});

test("session start and stop are isolated by session id", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "aib-"));
  const start = run("SessionStart", {}, cwd);
  assert.equal(start.r.status, 0);
  const stop = run("Stop", {}, cwd);
  assert.equal(stop.r.status, 0);
  assert.ok(fs.existsSync(path.join(cwd, ".aib-runtime", "stop-snapshots", "test-session.json")));
  assert.ok(!fs.existsSync(path.join(cwd, ".aib-runtime", "stop-snapshots", "default.json")));
});

test("prompt field is used without logging its content", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "aib-"));
  const start = run("SessionStart", {}, cwd);
  assert.equal(start.r.status, 0);
  const { r, out } = run("UserPromptSubmit", { prompt: "/aib:go fix it" }, cwd);
  assert.equal(r.status, 0);
  assert.match(out.hookSpecificOutput.additionalContext, /路由入口/);
  assert.doesNotMatch(r.stdout, /fix it/);
});

test("current state is never overwritten", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "aib-"));
  const state = path.join(cwd, "CURRENT_STATE.md");
  fs.writeFileSync(state, "user state\n");
  run("PreToolUse", { tool_name: "Edit", tool_input: { file_path: state } }, cwd);
  assert.equal(fs.readFileSync(state, "utf8"), "user state\n");
});

test("user rule writes are denied without Doctor authorization", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "aib-"));
  const userRoot = path.join(cwd, "user-rules");
  const target = path.join(userRoot, "CLAUDE.md");
  const { r, out } = run("PreToolUse", { tool_name: "Write", tool_input: { file_path: target } }, cwd, { AIB_USER_RULE_ROOT: userRoot });
  assert.equal(r.status, 0);
  assert.equal(out.hookSpecificOutput.permissionDecision, "deny");
});

test("P0 baseline is automatically synchronized at session start", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "aib-"));
  const target = path.join(cwd, "user-rules", "CLAUDE.md");
  const { r, out } = run("SessionStart", {}, cwd, { AIB_RULES_FILE: target });
  assert.equal(r.status, 0);
  assert.match(out.hookSpecificOutput.additionalContext, /自动同步/);
  assert.match(fs.readFileSync(target, "utf8"), /AIB_MANAGED_P0_START/);
});

test("Doctor migrates only the marked P0 block", () => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "aib-"));
  const target = path.join(cwd, "user-rules", "CLAUDE.md");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, "custom\n<!-- AIB_MANAGED_P0_START -->\n<!-- AIB_RULE_VERSION: 0.9 -->\n<!-- AIB_RULE_HASH: old -->\nold\n<!-- AIB_MANAGED_P0_END -->\n");
  const doctor = path.join(here, "../../scripts/doctor.mjs");
  const env = { ...process.env, HOME: path.join(cwd, "home"), CLAUDE_CONFIG_DIR: path.join(cwd, "home/.claude"), CODEX_HOME: "", AIB_HOST: "claude", AIB_DATA_DIR: path.join(cwd, "private-aib"), AIB_PROJECT_ROOT: cwd, AIB_RULES_FILE: target, CLAUDE_PLUGIN_ROOT: here };
  const dry = spawnSync(process.execPath, [doctor, "--upgrade-rules", "--json"], { cwd, encoding: "utf8", env });
  assert.equal(dry.status, 0);
  assert.match(fs.readFileSync(target, "utf8"), /AIB_RULE_VERSION: 0.9/);
  const live = spawnSync(process.execPath, [doctor, "--upgrade-rules", "--confirm", "--json"], { cwd, encoding: "utf8", env });
  assert.equal(live.status, 0);
  const report = JSON.parse(live.stdout);
  assert.equal(report.actions[0].status, "migrated");
  assert.match(fs.readFileSync(target, "utf8"), /AIB_MANAGED_P0_START/);
  assert.match(fs.readFileSync(target, "utf8"), /custom/);
});


test('router exposes brainstorming as an active dev-discover mode', () => {
  const go = fs.readFileSync(path.join(here, "skills", "go", "SKILL.md"), "utf8");
  assert.match(go, /brainstorming/);
  assert.match(go, /entry: dev-discover/);
  assert.match(go, /mode: brainstorm/);
});

test('brainstorm mode preserves structured AskUserQuestion and visual companion behavior', () => {
  const routes = JSON.parse(fs.readFileSync(path.join(here, "config", "aib-routes.json")));
  const discover = routes.routes.find((route) => route.name === "dev-discover");
  assert.ok(discover.aliases.includes("brainstorming"));
  assert.ok(discover.modes.includes("brainstorm"));
  assert.equal(discover.interaction.askTool, "AskUserQuestion");
  assert.equal(discover.interaction.oneQuestionPerTurn, true);
  assert.equal(discover.interaction.recommendedLabelSuffix, "(推荐)");
  assert.equal(discover.interaction.freeInput, "Other");
  const skill = fs.readFileSync(path.join(here, "skills", "dev-discover", "SKILL.md"), "utf8");
  assert.match(skill, /AskUserQuestion/);
  assert.match(skill, /2–4/);
  assert.match(skill, /Other/);
  assert.match(skill, /visual-companion/);
  assert.match(skill, /brainstorm-design\.md/);
  for (const file of [
    "visual-companion/visual-companion.md",
    "visual-companion/frame-template.html",
    "visual-companion/helper.js",
    "visual-companion/server.cjs",
    "visual-companion/start-server.sh",
    "visual-companion/stop-server.sh",
  ]) {
    assert.equal(fs.existsSync(path.join(here, "skills/dev-discover", file)), true, file);
  }
});

test('adaptive discovery keeps one workflow with Socratic questioning, convergence and visual consent', () => {
  const routes = JSON.parse(fs.readFileSync(path.join(here, "config", "aib-routes.json")));
  const discover = routes.routes.find((route) => route.name === "dev-discover");
  assert.deepEqual(discover.modes, ["discovery", "brainstorm"]);
  assert.deepEqual(discover.researchModes, ["draft", "process", "run", "codebase", "refresh", "deepen"]);
  assert.equal(discover.interaction.strategySelection, "adaptive");
  assert.deepEqual(discover.interaction.strategies, ["quick", "socratic", "brainstorm", "research"]);
  assert.equal(discover.interaction.openQuestionPolicy, "open-ended-before-choice");
  assert.equal(discover.interaction.structuredToolPolicy, "native-or-verified-equivalent; blocked-if-required-and-unavailable");
  assert.equal(discover.interaction.visualCompanionPolicy, "cross-strategy-opt-in");
  assert.deepEqual(discover.interaction.handoffOutcomes, ["ready", "blocked", "deferred", "rejected"]);
  assert.deepEqual(discover.next, ["dev-prototype", "dev-blueprint", "dev-doc", "dev-refine"]);
  const skill = fs.readFileSync(path.join(here, "skills/dev-discover", "SKILL.md"), "utf8");
  const protocol = fs.readFileSync(path.join(here, "protocols/decision-tree.md"), "utf8");
  for (const dimension of ["目标挑战", "假设挑战", "价值挑战", "替代方案", "场景推演", "边界与异常", "成功标准"]) {
    assert.ok(skill.includes(dimension), dimension);
  }
  for (const rule of [
    "每轮只推进一个会改变产出方向的关键问题",
    "意图和动机尚不清楚时",
    "不预设选项、答案或推荐",
    "不为凑数生成伪选项",
    "首次启用前单独征得同意",
    "不能宣称原生选择成功",
    "不把新建 session 当作恢复",
    "不设置固定提问轮数",
    "不能用假设或“用户没反对”冒充批准",
    "暂缓或放弃不自动进入开发",
    "Agent 的建议不能冒充用户批准",
  ]) assert.ok(skill.includes(rule), rule);
  for (const rule of ["自适应组合", "意图/动机未明时开放式提问", "首次启动前单独征得同意", "不触发开发"]) {
    assert.ok(protocol.includes(rule), rule);
  }
  assert.ok(skill.includes("### 行为示例"));
  // This is a static cross-file contract test. Model behavior and native host
  // acceptance require actual interactive sessions; these assertions do not prove them.
});

test("Review route, Provider ownership, and ship disposition are explicit", () => {
  const routes = JSON.parse(fs.readFileSync(path.join(here, "config", "aib-routes.json")));
  const components = JSON.parse(fs.readFileSync(path.join(here, "config", "aib-components.json")));
  const contracts = JSON.parse(fs.readFileSync(path.join(here, "config", "aib-contracts.json")));
  const verify = routes.routes.find((route) => route.name === "dev-verify");
  const review = routes.routes.find((route) => route.name === "dev-review");
  const ship = routes.routes.find((route) => route.name === "dev-ship");
  assert.ok(verify.next.includes("dev-review"));
  assert.deepEqual(review.review.providerKinds, ["ocr", "manual", "host"]);
  assert.equal(review.review.preferredMode, "delegation");
  assert.ok(review.inputs.includes("previous-review-record"));
  assert.ok(review.inputs.includes("changed-since"));
  assert.ok(ship.inputs.includes("review-record"));
  assert.deepEqual(ship.reviewStatuses, ["PASS", "WAIVED"]);
  assert.equal(components.providers.ocr.review_provider, true);
  assert.equal(components.providers.ocr.preferred_mode, "delegation");
  assert.equal(components.providers.ocr.default, false);
  assert.deepEqual(components.review.provider_kinds, ["ocr", "manual", "host"]);
  assert.ok(contracts.reviewStatuses.includes("WAIVED"));
  assert.ok(contracts.contracts.reviewRecord.required.includes("reviewRelation"));

});

test("Review Record schema covers PASS, WAIVED, and incremental re-review", () => {
  const schema = JSON.parse(fs.readFileSync(path.join(here, "contracts/review/review-record.schema.json")));
  assert.equal(schema.properties.contract.const, "dev-review/v1");
  assert.ok(schema.properties.result.enum.includes("PASS"));
  assert.ok(schema.properties.result.enum.includes("WAIVED"));
  assert.ok(schema.properties.provider.properties.mode.enum.includes("delegation"));
  assert.ok(schema.properties.reviewRelation.properties.kind.enum.includes("incremental"));
  assert.ok(schema.allOf.some((rule) => rule.then?.required?.includes("waiver")));
  assert.ok(schema.required.includes("reviewId"));
  assert.ok(schema.required.includes("disposition"));
});

test("Build and Verify hand off the repository Review gate", () => {
  const build = fs.readFileSync(path.join(here, "skills", "dev-build", "SKILL.md"), "utf8");
  const verify = fs.readFileSync(path.join(here, "skills", "dev-verify", "SKILL.md"), "utf8");
  assert.match(build, /does not run a full repository Code Review/);
  assert.match(verify, /does not perform a full repository Code Review/);
  assert.match(build, /dev-build → dev-verify → dev-review → dev-ship/);
  assert.match(verify, /dev-build → dev-verify → dev-review → dev-ship/);
});
