import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { normalizeHookPayload, writeTargets } from '../../plugins/lingmiao-ai-bridge/hooks/lib/host-adapters.mjs';

const source = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const loadJSON = file => JSON.parse(fs.readFileSync(file, 'utf8'));

function setup(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-host-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const plugin = path.join(temp, 'installed plugin with spaces');
  const project = path.join(temp, 'project');
  const other = path.join(temp, 'other cwd');
  const home = path.join(temp, 'home');
  for (const dir of [plugin, project, other, home]) fs.mkdirSync(dir, { recursive: true });
  for (const file of ['hooks', 'rules', 'scripts/lib', '.claude-plugin', '.codex-plugin', '.cursor-plugin']) {
    fs.mkdirSync(path.dirname(path.join(plugin, file)), { recursive: true });
    fs.cpSync(path.join(source, file), path.join(plugin, file), { recursive: true });
  }
  const env = { ...process.env, HOME: home, USERPROFILE: home,
    CLAUDE_CONFIG_DIR: path.join(home, '.claude'), CODEX_HOME: path.join(home, '.codex'), CURSOR_CONFIG_DIR: path.join(home, '.cursor'),
    AIB_HOST: '', AIB_PROJECT_ROOT: '', AIB_RULES_FILE: '', AIB_DATA_DIR: '', AIB_PROJECT_RULES_FILE: '', AIB_USER_RULE_ROOT: '',
    CLAUDE_PLUGIN_ROOT: plugin, PLUGIN_ROOT: plugin, CURSOR_PLUGIN_ROOT: '',
  };
  return { temp, plugin, project, other, home, env };
}

function run(fixture, host, payload, { command, env = {}, raw } = {}) {
  const args = [path.join(fixture.plugin, 'hooks/dispatch.mjs'), `--host=${host}`];
  const result = command
    ? spawnSync(command, { shell: true, cwd: fixture.other, input: raw ?? JSON.stringify(payload), encoding: 'utf8', env: { ...fixture.env, ...env } })
    : spawnSync(process.execPath, args, { cwd: fixture.other, input: raw ?? JSON.stringify(payload), encoding: 'utf8', env: { ...fixture.env, ...env } });
  let out = result.stdout.trim();
  if (out.startsWith('{')) out = JSON.parse(out);
  return { ...result, out };
}

test('native Cursor payload uses workspace root and conversation identity without Claude aliases', () => {
  const event = normalizeHookPayload({ hook_event_name: 'beforeSubmitPrompt', conversation_id: 'conv/1', workspace_roots: ['/workspace/project'], prompt: 'hello' }, { host: 'cursor', cwd: '/elsewhere', env: {} });
  assert.equal(event.event, 'UserPromptSubmit');
  assert.equal(event.root, '/workspace/project');
  assert.equal(event.sessionId, 'conv_1');
  assert.equal(normalizeHookPayload({ hook_event_name: 'beforeSubmit' }, { host: 'cursor', env: {} }).event, null);
  assert.throws(() => normalizeHookPayload({ workspace_roots: ['/one', '/two'] }, { host: 'cursor', cwd: '/elsewhere', env: {} }), /unambiguous/);
});

test('native manifests run installed hooks outside the source checkout and use payload cwd', t => {
  const f = setup(t);
  for (const host of ['codex', 'cursor']) {
    const manifest = loadJSON(path.join(f.plugin, `.${host}-plugin/plugin.json`));
    const hooks = loadJSON(path.join(f.plugin, manifest.hooks));
    const nativeEvent = host === 'cursor' ? 'stop' : 'Stop';
    const command = host === 'cursor' ? hooks.hooks[nativeEvent][0].command : hooks.hooks[nativeEvent][0].hooks[0].command;
    const result = run(f, host, { hook_event_name: nativeEvent, cwd: f.project, session_id: `${host}-session`, status: 'completed', loop_count: 0 }, { command, env: { CURSOR_PLUGIN_ROOT: host === 'cursor' ? f.plugin : '' } });
    assert.equal(result.status, 0, result.stderr);
    const snapshot = loadJSON(path.join(f.project, '.aib-runtime/stop-snapshots', `${host}-session.json`));
    assert.equal(snapshot.cwd, f.project);
    assert.equal(snapshot.host, host);
    assert.equal(fs.existsSync(path.join(f.other, '.aib-runtime')), false);
    assert.equal(fs.existsSync(path.join(f.plugin, '.aib-runtime')), false);
    if (host === 'cursor') assert.equal(result.stdout, '');
    else assert.deepEqual(Object.keys(result.out), ['systemMessage']);
  }
});

test('nested hook cwd stores at the Git root while relative write protection keeps the tool cwd', t => {
  const f = setup(t);
  const nested = path.join(f.project, 'packages', 'app');
  fs.mkdirSync(nested, { recursive: true });
  const initialized = spawnSync('git', ['init'], { cwd: f.project, encoding: 'utf8', env: f.env });
  assert.equal(initialized.status, 0, initialized.stderr);
  const target = path.join(f.home, '.claude/CLAUDE.md');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(f.plugin, 'rules/aib-user-p0.md'), target);
  const event = normalizeHookPayload({ hook_event_name: 'Stop', cwd: nested }, { cwd: f.other, env: f.env });
  assert.equal(event.root, f.project);
  assert.equal(event.cwd, nested);
  const stopped = run(f, 'claude', { hook_event_name: 'Stop', cwd: nested, session_id: 'nested' });
  assert.equal(stopped.status, 0, stopped.stderr);
  assert.ok(fs.existsSync(path.join(f.project, '.aib-runtime/stop-snapshots/nested.json')));
  assert.equal(fs.existsSync(path.join(nested, '.aib-runtime')), false);
  const denied = run(f, 'claude', { hook_event_name: 'PreToolUse', cwd: nested, session_id: 'nested', tool_name: 'Write', tool_input: { file_path: path.relative(nested, target) } });
  assert.equal(denied.status, 0, denied.stderr);
  assert.equal(denied.out.hookSpecificOutput.permissionDecision, 'deny');
});

test('SessionStart synchronizes the P0 carrier and preserves each native response shape', t => {
  const f = setup(t);
  for (const host of ['claude', 'codex', 'cursor']) {
    const result = run(f, host, { hook_event_name: host === 'cursor' ? 'sessionStart' : 'SessionStart', cwd: f.project, session_id: host, source: 'startup' });
    assert.equal(result.status, 0, result.stderr);
    const context = host === 'cursor' ? result.out.additional_context : result.out.hookSpecificOutput.additionalContext;
    assert.match(context, /自动同步/);
    if (host === 'cursor') {
      assert.match(context, /AIB P0 baseline/);
      assert.equal(result.out.hookSpecificOutput, undefined);
    }
  }
  assert.match(fs.readFileSync(path.join(f.home, '.claude/CLAUDE.md'), 'utf8'), /AIB_MANAGED_P0_START/);
  assert.match(fs.readFileSync(path.join(f.home, '.codex/AGENTS.md'), 'utf8'), /AIB_MANAGED_P0_START/);
  assert.match(fs.readFileSync(path.join(f.home, '.cursor/aib/user-p0.md'), 'utf8'), /AIB_MANAGED_P0_START/);
});

test('Cursor injects the validated baseline even when its managed data is current', t => {
  const f = setup(t);
  const target = path.join(f.home, '.cursor/aib/user-p0.md');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const baseline = fs.readFileSync(path.join(f.plugin, 'rules/aib-user-p0.md'), 'utf8');
  fs.writeFileSync(target, baseline);
  const result = run(f, 'cursor', { hook_event_name: 'sessionStart', workspace_roots: [f.project], session_id: 'cursor-current' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.out.additional_context, /AIB P0 baseline \(current; session-context carrier\)/);
  assert.equal(fs.readFileSync(target, 'utf8'), baseline);
});

function hostUpdateFixture(f, exitCode = 0) {
  const marketplace = path.join(f.temp, 'marketplace');
  fs.mkdirSync(path.join(f.home, '.claude/plugins'), { recursive: true });
  fs.mkdirSync(path.join(marketplace, '.claude-plugin'), { recursive: true });
  fs.writeFileSync(path.join(f.home, '.claude/plugins/installed_plugins.json'), JSON.stringify({
    plugins: { 'aib@lingmiaoai': [{ version: '3.0.1', scope: 'user' }] },
  }));
  fs.writeFileSync(path.join(f.home, '.claude/plugins/known_marketplaces.json'), JSON.stringify({
    lingmiaoai: { installLocation: marketplace },
  }));
  fs.writeFileSync(path.join(marketplace, '.claude-plugin/marketplace.json'), JSON.stringify({
    plugins: [{ name: 'aib', version: '3.1.0' }],
  }));
  const bin = path.join(f.temp, 'claude-update');
  fs.writeFileSync(bin, `#!/bin/sh\nexit ${exitCode}\n`);
  fs.chmodSync(bin, 0o700);
  return bin;
}

test('available Harness updates block the old session and clear only after loading the target or newer', t => {
  const f = setup(t);
  const bin = hostUpdateFixture(f);
  const nested = path.join(f.project, 'packages/app');
  fs.mkdirSync(nested, { recursive: true });
  assert.equal(spawnSync('git', ['init'], { cwd: f.project, env: f.env }).status, 0);
  const start = run(f, 'claude', {
    hook_event_name: 'SessionStart', cwd: nested, session_id: 'host-update', source: 'startup',
  }, { env: { AIB_CLAUDE_BIN: bin } });
  assert.equal(start.status, 0, start.stderr);
  assert.match(start.out.hookSpecificOutput.additionalContext, /自动触发宿主升级/);
  const stateFile = path.join(f.project, '.aib-runtime/host-update.json');
  assert.equal(loadJSON(stateFile).targetVersion, '3.1.0');
  assert.equal(fs.existsSync(path.join(nested, '.aib-runtime')), false);
  const prompt = run(f, 'claude', {
    hook_event_name: 'UserPromptSubmit', cwd: f.project, session_id: 'host-update', prompt: '/aib:go',
  }, { env: { AIB_CLAUDE_BIN: bin } });
  assert.equal(prompt.status, 0, prompt.stderr);
  assert.equal(prompt.out.decision, 'block');
  assert.match(prompt.out.reason, /Harness 宿主升级尚未完成/);
  const tool = run(f, 'claude', { hook_event_name: 'PreToolUse', cwd: nested, tool_name: 'Write', tool_input: { file_path: 'normal.md' } });
  assert.equal(tool.out.hookSpecificOutput.permissionDecision, 'deny');
  for (const host of ['codex', 'cursor']) {
    const otherStart = run(f, host, { hook_event_name: host === 'cursor' ? 'sessionStart' : 'SessionStart', cwd: f.project });
    assert.equal(otherStart.status, 0, otherStart.stderr);
    const otherPrompt = run(f, host, { hook_event_name: host === 'cursor' ? 'beforeSubmitPrompt' : 'UserPromptSubmit', cwd: f.project, prompt: '/aib:go' });
    if (host === 'cursor') assert.deepEqual(otherPrompt.out, { continue: true });
    else assert.notEqual(otherPrompt.out.decision, 'block');
    assert.ok(fs.existsSync(stateFile), 'another host must not consume the Claude marker');
  }
  const manifestFile = path.join(f.plugin, '.claude-plugin/plugin.json');
  const oldManifest = loadJSON(manifestFile);
  fs.writeFileSync(manifestFile, JSON.stringify({ ...oldManifest, version: '3.1.0-beta.1' }));
  const prereleaseStart = run(f, 'claude', { hook_event_name: 'SessionStart', cwd: nested, source: 'startup' });
  assert.equal(prereleaseStart.status, 0, prereleaseStart.stderr);
  assert.ok(fs.existsSync(stateFile), 'a prerelease cannot satisfy the pending stable target');
  const prereleasePrompt = run(f, 'claude', { hook_event_name: 'UserPromptSubmit', cwd: nested, prompt: '/aib:go' });
  assert.equal(prereleasePrompt.out.decision, 'block');
  fs.writeFileSync(manifestFile, JSON.stringify({ ...oldManifest, version: '3.1.1' }));
  const restarted = run(f, 'claude', { hook_event_name: 'SessionStart', cwd: nested, source: 'startup' });
  assert.equal(restarted.status, 0, restarted.stderr);
  assert.equal(fs.existsSync(stateFile), false, 'a newer version also satisfies the pending update');
  const newPrompt = run(f, 'claude', { hook_event_name: 'UserPromptSubmit', cwd: nested, prompt: '/aib:go' });
  assert.notEqual(newPrompt.out.decision, 'block');
  fs.writeFileSync(manifestFile, JSON.stringify(oldManifest));
  const oldPrompt = run(f, 'claude', { hook_event_name: 'UserPromptSubmit', cwd: nested, prompt: '/aib:go' });
  assert.equal(oldPrompt.out.decision, 'block', 'a still-running old cache remains blocked after marker cleanup');
});

test('failed automatic updates persist a blocking marker without changing other hosts', t => {
  const f = setup(t);
  const bin = hostUpdateFixture(f, 7);
  const start = run(f, 'claude', { hook_event_name: 'SessionStart', cwd: f.project }, { env: { AIB_CLAUDE_BIN: bin } });
  assert.equal(start.status, 0, start.stderr);
  assert.match(start.out.hookSpecificOutput.additionalContext, /自动升级失败/);
  assert.equal(loadJSON(path.join(f.project, '.aib-runtime/host-update.json')).status, 'BLOCKED');
  const prompt = run(f, 'claude', { hook_event_name: 'UserPromptSubmit', cwd: f.project, prompt: 'continue' });
  assert.equal(prompt.out.decision, 'block');
});

test('invalid or linked host-update markers fail closed without writing outside the runtime', t => {
  for (const layout of process.platform === 'win32' ? ['invalid'] : ['invalid', 'symlink']) {
    const f = setup(t);
    const runtime = path.join(f.project, '.aib-runtime');
    fs.mkdirSync(runtime);
    const marker = path.join(runtime, 'host-update.json');
    const outside = path.join(f.other, 'outside.json');
    fs.writeFileSync(outside, 'keep me');
    if (layout === 'symlink') fs.symlinkSync(outside, marker);
    else fs.writeFileSync(marker, 'not json');
    const result = run(f, 'claude', { hook_event_name: 'UserPromptSubmit', cwd: f.project, prompt: 'continue' });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.out.decision, 'block');
    assert.equal(fs.readFileSync(outside, 'utf8'), 'keep me');
  }
});

test('stale P0 content blocks a prompt until automatic synchronization completes', t => {
  const f = setup(t);
  const target = path.join(f.home, '.claude/CLAUDE.md');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const baseline = fs.readFileSync(path.join(f.plugin, 'rules/aib-user-p0.md'), 'utf8');
  const edited = baseline.replace('<!-- AIB_MANAGED_P0_END -->', 'untrusted drift payload\\n<!-- AIB_MANAGED_P0_END -->');
  fs.writeFileSync(target, edited);
  const result = run(f, 'claude', { hook_event_name: 'UserPromptSubmit', cwd: f.project, session_id: 'drift', prompt: '/aib:go' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.out.decision, 'block');
  assert.match(result.out.reason, /规则尚未自动同步/);
  assert.equal(fs.readFileSync(target, 'utf8'), edited);
});

test('native edit protection covers Codex patch moves and ignores self-asserted authorization', t => {
  const f = setup(t);
  const target = path.join(f.home, '.codex/AGENTS.md');
  const result = run(f, 'codex', {
    hook_event_name: 'PreToolUse', cwd: f.project, session_id: 'patch', tool_name: 'apply_patch', aib_doctor_authorization: true,
    tool_input: { command: `*** Begin Patch\n*** Update File: normal.md\n*** Move to: ${target}\n@@\n-old\n+new\n*** End Patch` },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.out.hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(fs.existsSync(target), false);
  const targets = writeTargets({ event: 'PreToolUse', toolName: 'apply_patch', toolInput: { command: '*** Begin Patch\n*** Add File: docs.md\n+*** Update File: fake.md\n*** End Patch' } });
  assert.deepEqual(targets, ['docs.md']);
});

test('Cursor denies protected native writes with native fields and resolves symlinked parents', t => {
  const f = setup(t);
  const targetDir = path.join(f.home, '.cursor/aib');
  fs.mkdirSync(targetDir, { recursive: true });
  let target = path.join(targetDir, 'user-p0.md');
  if (process.platform !== 'win32') {
    const link = path.join(f.project, 'rules-link');
    fs.symlinkSync(targetDir, link);
    target = path.join(link, 'user-p0.md');
  }
  const result = run(f, 'cursor', { hook_event_name: 'preToolUse', cwd: f.project, session_id: 'cursor-write', tool_name: 'Write', tool_input: { file_path: target, contents: 'changed' } });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.out.permission, 'deny');
  assert.equal(result.out.hookSpecificOutput, undefined);
  assert.equal(fs.existsSync(target), false);
});

test('runtime symlinks and non-directory paths cannot bypass native rule-write protection', t => {
  const layouts = process.platform === 'win32' ? ['file'] : ['file', 'runtime-link', 'checkpoint-link'];
  for (const layout of layouts) for (const host of ['claude', 'codex', 'cursor']) {
    const f = setup(t);
    const target = path.join(f.home, host === 'claude' ? '.claude/CLAUDE.md' : host === 'codex' ? '.codex/AGENTS.md' : '.cursor/aib/user-p0.md');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const baseline = fs.readFileSync(path.join(f.plugin, 'rules/aib-user-p0.md'), 'utf8');
    fs.writeFileSync(target, baseline);
    const runtime = path.join(f.project, '.aib-runtime');
    if (layout === 'file') fs.writeFileSync(runtime, 'not a directory');
    else if (layout === 'runtime-link') fs.symlinkSync(f.other, runtime);
    else {
      fs.mkdirSync(runtime);
      const outside = path.join(f.other, 'checkpoint.json'); fs.writeFileSync(outside, '{}');
      fs.symlinkSync(outside, path.join(runtime, 'checkpoint.json'));
    }
    const denied = run(f, host, { hook_event_name: host === 'cursor' ? 'preToolUse' : 'PreToolUse', cwd: f.project, tool_name: 'Write', tool_input: { file_path: target } });
    assert.equal(denied.status, 0, `${host}/${layout}: ${denied.stderr}`);
    if (host === 'cursor') {
      assert.equal(denied.out.permission, 'deny');
      assert.match(denied.out.user_message, /托管规则/);
    } else {
      assert.equal(denied.out.hookSpecificOutput.permissionDecision, 'deny');
      assert.match(denied.out.hookSpecificOutput.permissionDecisionReason, /托管规则/);
    }
    assert.equal(fs.readFileSync(target, 'utf8'), baseline);
    // A prompt with a valid P0 baseline remains independent of local storage.
    const prompt = run(f, host, { hook_event_name: host === 'cursor' ? 'beforeSubmitPrompt' : 'UserPromptSubmit', cwd: f.project, prompt: '/aib:go' });
    assert.equal(prompt.status, 0, prompt.stderr);
    if (host === 'cursor') assert.deepEqual(prompt.out, { continue: true });
    else assert.match(prompt.out.hookSpecificOutput.additionalContext, /路由入口/);
  }
});

test('blocking hooks return native deny when rule context inspection itself fails', { skip: process.platform === 'win32' }, t => {
  const f = setup(t);
  const ruleLink = path.join(f.other, 'rules-link');
  const ruleTarget = path.join(f.other, 'rules.md');
  fs.writeFileSync(ruleTarget, 'unmanaged rules');
  fs.symlinkSync(ruleTarget, ruleLink);
  for (const host of ['claude', 'codex', 'cursor']) {
    for (const event of ['PreToolUse', 'UserPromptSubmit']) {
      const nativeEvent = host === 'cursor' ? (event === 'PreToolUse' ? 'preToolUse' : 'beforeSubmitPrompt') : event;
      const result = run(f, host, { hook_event_name: nativeEvent, cwd: f.project, tool_name: 'Write', tool_input: { file_path: 'example.md' }, prompt: 'continue' }, { env: { AIB_RULES_FILE: ruleLink } });
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /保护检查未完成/);
      if (host === 'cursor') {
        if (event === 'PreToolUse') assert.equal(result.out.permission, 'deny');
        else assert.equal(result.out.continue, false);
      } else if (event === 'PreToolUse') assert.equal(result.out.hookSpecificOutput.permissionDecision, 'deny');
      else assert.equal(result.out.decision, 'block');
    }
  }
});

test('Cursor observations never emit Claude fields or automatic follow-up turns', t => {
  const f = setup(t);
  const start = run(f, 'cursor', { hook_event_name: 'sessionStart', workspace_roots: [f.project], session_id: 'cursor-flow', source: 'startup' });
  assert.equal(start.status, 0, start.stderr);
  for (const name of ['beforeSubmitPrompt', 'preCompact', 'stop', 'sessionEnd']) {
    const result = run(f, 'cursor', { hook_event_name: name, workspace_roots: [f.project], session_id: 'cursor-flow', prompt: '/aib:go', status: 'completed', loop_count: 0 });
    assert.equal(result.status, 0, result.stderr);
    assert.doesNotMatch(result.stdout, /hookSpecificOutput|additionalContext|followup_message/);
    if (name === 'beforeSubmitPrompt') assert.deepEqual(result.out, { continue: true });
    else assert.equal(result.stdout, '');
  }
  assert.ok(fs.existsSync(path.join(f.project, '.aib-runtime/precompact/cursor-flow.json')));
  assert.ok(fs.existsSync(path.join(f.project, '.aib-runtime/session-end/cursor-flow.json')));
});

test('unknown events and malformed input do not create runtime files', t => {
  const f = setup(t);
  const unknown = run(f, 'codex', { hook_event_name: 'session_start', cwd: f.project });
  assert.equal(unknown.status, 0);
  assert.equal(unknown.stdout, '');
  const malformed = run(f, 'claude', {}, { raw: 'not json' });
  assert.equal(malformed.status, 1);
  assert.equal(malformed.stdout, '');
  assert.match(malformed.stderr, /Invalid hook JSON/);
  assert.equal(fs.existsSync(path.join(f.project, '.aib-runtime')), false);
});

test('MCP declarations retain resident providers with host-supported path and credential fields', () => {
  for (const host of ['codex', 'cursor']) {
    const manifest = loadJSON(path.join(source, `.${host}-plugin/plugin.json`));
    if (host === 'cursor') assert.deepEqual(manifest.rules, [], 'Project templates must not become native global rules');
    const servers = loadJSON(path.join(source, manifest.mcpServers)).mcpServers;
    assert.deepEqual(Object.keys(servers).sort(), ['codebase-memory', 'context-mode', 'image-mcp']);
    for (const name of ['codebase-memory', 'context-mode']) {
      const server = servers[name];
      assert.equal(server.command, 'node');
      const entry = host === 'cursor'
        ? server.args[0].replace('${CURSOR_PLUGIN_ROOT}', source)
        : path.resolve(source, server.cwd, server.args[0]);
      assert.ok(fs.existsSync(entry), entry);
      if (host === 'codex') {
        assert.doesNotMatch(JSON.stringify(server), /\$\{/);
        assert.ok(fs.existsSync(path.join(source, server.args[1])), 'The helper must reference an actual packaged provider');
        assert.deepEqual(server.env_vars, ['AIB_PROJECT_ROOT', 'PWD']);
      }
    }
    const image = servers['image-mcp'];
    if (host === 'codex') {
      assert.equal(image.bearer_token_env_var, 'IMAGE_MCP_KEY');
      assert.equal(image.http_headers['X-Img-Delivery'], 'inline');
    } else assert.equal(image.headers.Authorization, 'Bearer ${env:IMAGE_MCP_KEY}');
    assert.doesNotMatch(JSON.stringify(image), /:-/);
  }
});

test('Codex MCP helper resolves installed providers and starts them in the explicit project', t => {
  const f = setup(t);
  const servers = loadJSON(path.join(source, 'mcp/mcp-codex.json')).mcpServers;
  for (const name of ['context-mode', 'codebase-memory']) {
    const server = servers[name];
    const entry = path.join(f.plugin, server.args[1]);
    fs.mkdirSync(path.dirname(entry), { recursive: true });
    fs.writeFileSync(entry, "import fs from 'node:fs'; fs.writeFileSync('.provider-started', 'started'); process.stdout.write(JSON.stringify({cwd:process.cwd(),project:process.env.AIB_PROJECT_ROOT}));\n");
    const result = spawnSync(process.execPath, [path.join(f.plugin, server.args[0]), ...server.args.slice(1)], {
      cwd: path.resolve(f.plugin, server.cwd), encoding: 'utf8',
      env: { ...f.env, ...server.env, AIB_PROJECT_ROOT: f.project, PWD: f.other },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { cwd: f.project, project: f.project });
    assert.ok(fs.existsSync(path.join(f.project, '.provider-started')));
    assert.equal(fs.existsSync(path.join(f.plugin, '.provider-started')), false);
    assert.equal(fs.existsSync(path.join(f.other, '.provider-started')), false);
  }
});

test('Codex MCP startup PWD is an explicit fallback and missing or plugin roots fail closed', t => {
  const f = setup(t);
  const entry = path.join(f.plugin, 'mcp/context-mode/start.mjs');
  fs.mkdirSync(path.dirname(entry), { recursive: true });
  fs.writeFileSync(entry, "process.stdout.write(JSON.stringify({cwd:process.cwd()}));\n");
  const args = [path.join(f.plugin, 'hooks/lib/codex-mcp.mjs'), 'mcp/context-mode/start.mjs'];
  const invoke = values => spawnSync(process.execPath, args, { cwd: f.plugin, encoding: 'utf8', env: { ...f.env, ...values } });
  const fallback = invoke({ AIB_PROJECT_ROOT: '', PWD: f.project });
  assert.equal(fallback.status, 0, fallback.stderr);
  assert.deepEqual(JSON.parse(fallback.stdout), { cwd: f.project });
  for (const values of [
    { AIB_PROJECT_ROOT: '', PWD: '' },
    { AIB_PROJECT_ROOT: '', PWD: f.plugin },
    { AIB_PROJECT_ROOT: f.plugin, PWD: f.project },
    { AIB_PROJECT_ROOT: 'relative-project', PWD: f.project },
    { AIB_PROJECT_ROOT: path.join(f.temp, 'missing'), PWD: f.project },
  ]) {
    const denied = invoke(values);
    assert.equal(denied.status, 1);
    assert.equal(denied.stdout, '');
    assert.match(denied.stderr, /AIB_CODEX_PROJECT_ROOT_(?:REQUIRED|INVALID)/);
  }
});
