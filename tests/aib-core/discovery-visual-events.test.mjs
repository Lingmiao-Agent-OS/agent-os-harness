import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const visual = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/skills/dev-discover/visual-companion');
const { normalizeChoiceEvent, appendEvent } = require(path.join(visual, 'events.cjs'));
const { acquire, release } = require(path.join(visual, 'startup-lock.cjs'));
const identity = (name, html) => ({ name, sha256: crypto.createHash('sha256').update(html).digest('hex') });

test('visual choice events support both public APIs, bind a screen revision, and reject stale or unknown choices', () => {
  const screen = identity('layout.html', '<p>layout</p>');
  const click = normalizeChoiceEvent({ type: 'click', choice: 'a', screen, token: 'discard-me' }, screen, 10);
  assert.equal(click.choice, 'a'); assert.equal(click.receivedAt, 10); assert.equal('token' in click, false);
  assert.equal(normalizeChoiceEvent({ type: 'choice', value: 'b', screen }, screen).choice, 'b');
  assert.equal(normalizeChoiceEvent({ type: 'choice', value: 'b' }, screen), null);
  assert.equal(normalizeChoiceEvent({ type: 'choice', value: 'b', screen: identity('old.html', '<p>old</p>') }, screen), null);
  assert.equal(normalizeChoiceEvent({ type: 'choice', value: 'b', screen }, identity('layout.html', '<p>revised</p>')), null);
  assert.equal(normalizeChoiceEvent({ type: 'choice', value: { token: 'not-a-choice' }, screen }, screen), null);
});

test('visual event journal preserves earlier screens and refuses symlink/hardlink writes', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-visual-events-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const events = path.join(root, 'events');
  appendEvent(events, { type: 'choice', choice: 'a', screen: identity('one.html', 'one') });
  appendEvent(events, { type: 'screen-added', screen: identity('two.html', 'two') });
  assert.equal(fs.readFileSync(events, 'utf8').trim().split('\n').length, 2);
  assert.equal(fs.statSync(events).mode & 0o777, 0o600);
  const outside = path.join(root, 'outside'); fs.writeFileSync(outside, 'preserve');
  fs.unlinkSync(events); fs.symlinkSync(outside, events);
  assert.throws(() => appendEvent(events, { choice: 'b' })); assert.equal(fs.readFileSync(outside, 'utf8'), 'preserve');
  fs.unlinkSync(events); fs.linkSync(outside, events);
  assert.throws(() => appendEvent(events, { choice: 'b' })); assert.equal(fs.readFileSync(outside, 'utf8'), 'preserve');
});

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function until(predicate, label) {
  for (let n = 0; n < 150; n++) { if (predicate()) return; await delay(20); }
  throw new Error(label);
}
async function launch(t, root, session, extraEnv = {}) {
  const child = spawn('bash', [path.join(visual, 'start-server.sh'), '--project-dir', root, '--resume-session', session, '--foreground'], {
    cwd: root, env: { ...process.env, AIB_PROJECT_ROOT: '', BRAINSTORM_PORT: '', BRAINSTORM_TOKEN: '', BRAINSTORM_OPEN: '0', BRAINSTORM_OPEN_CMD: '', BRAINSTORM_DIR: '', AIB_DISABLE_TELEMETRY: '1', CODEX_CI: '', ...extraEnv }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '', errors = '', info;
  child.stdout.on('data', (chunk) => { output += chunk; for (const line of output.split('\n')) { try { const value = JSON.parse(line); if (value.type === 'server-started') info = value; } catch {} } });
  child.stderr.on('data', (chunk) => { errors += chunk; });
  const stop = async () => {
    const file = path.join(session, 'state/server.pid');
    if (fs.existsSync(file)) { const pid = Number(fs.readFileSync(file, 'utf8')); if (pid > 0) { try { process.kill(pid, 'SIGTERM'); } catch {} } }
    await until(() => child.exitCode !== null || child.signalCode !== null, 'companion shutdown timeout').catch(() => child.kill());
  };
  t.after(stop);
  await until(() => info || child.exitCode !== null, `server failed: ${errors}`);
  assert.ok(info, output + errors); return { child, info, stop };
}
async function connection(info) {
  const url = new URL(info.url); const socket = net.createConnection({ host: '127.0.0.1', port: info.port });
  await new Promise((resolve, reject) => { socket.once('connect', resolve); socket.once('error', reject); });
  const accepted = new Promise((resolve, reject) => {
    let data = ''; const timer = setTimeout(() => reject(new Error('WS handshake timeout')), 2000);
    socket.on('data', (chunk) => { data += chunk.toString(); if (data.includes('\r\n\r\n')) { clearTimeout(timer); data.startsWith('HTTP/1.1 101') ? resolve() : reject(new Error('WS rejected')); } });
  });
  socket.write(`GET /${url.search} HTTP/1.1\r\nHost: ${url.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${Buffer.alloc(16, 1).toString('base64')}\r\nSec-WebSocket-Version: 13\r\nOrigin: ${url.origin}\r\n\r\n`); await accepted;
  return socket;
}
function send(socket, event) {
  const body = Buffer.from(JSON.stringify(event)); const mask = Buffer.from([1, 2, 3, 4]);
  const header = Buffer.alloc(body.length < 126 ? 2 : 4); header[0] = 0x81;
  if (body.length < 126) header[1] = 0x80 | body.length; else { header[1] = 0xfe; header.writeUInt16BE(body.length, 2); }
  const masked = Buffer.from(body); for (let i = 0; i < masked.length; i++) masked[i] ^= mask[i % 4];
  socket.write(Buffer.concat([header, mask, masked]));
}

test('actual companion preserves choices across new screens and resumes the same session without opening a browser', { skip: process.platform === 'win32' }, async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-visual-session-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const session = path.join(root, '.aib-runtime/brainstorm/session-test'); const content = path.join(session, 'content'); const state = path.join(session, 'state');
  fs.mkdirSync(content, { recursive: true }); fs.mkdirSync(state);
  const html = '<p data-choice="a">First choice</p>'; fs.writeFileSync(path.join(content, 'first.html'), html);
  const browserMarker = path.join(root, 'browser-was-opened');
  const first = await launch(t, root, session, { BRAINSTORM_OPEN_CMD: `touch '${browserMarker.replace(/'/g, "'\\''")}'` }); assert.equal(first.info.screen_dir, content);
  const socket = await connection(first.info); t.after(() => socket.destroy());
  send(socket, { type: 'choice', value: 'a', screen: identity('first.html', html) });
  const events = path.join(state, 'events'); await until(() => fs.existsSync(events), 'choice was not saved');
  assert.equal(JSON.parse(fs.readFileSync(events, 'utf8').split('\n')[0]).choice, 'a');
  const next = '<p data-choice="b">Second choice</p>'; fs.writeFileSync(path.join(content, 'second.html'), next);
  await until(() => fs.readFileSync(events, 'utf8').includes('screen-added'), 'screen event absent');
  assert.equal(fs.existsSync(browserMarker), false, 'BRAINSTORM_OPEN=0 must disable browser launch');
  send(socket, { type: 'choice', value: 'stale', screen: identity('first.html', html) });
  send(socket, { type: 'click', choice: 'b', screen: identity('second.html', next) });
  await until(() => fs.readFileSync(events, 'utf8').includes('"choice":"b"'), 'second choice absent');
  assert.equal(fs.readFileSync(events, 'utf8').includes('"choice":"stale"'), false);
  assert.equal(fs.readFileSync(events, 'utf8').includes('"choice":"a"'), true);
  const owner = fs.readFileSync(path.join(state, 'server-instance-id'), 'utf8');
  const live = spawnSync('bash', [path.join(visual, 'start-server.sh'), '--project-dir', root, '--resume-session', session, '--foreground'], { encoding: 'utf8', env: { ...process.env, AIB_PROJECT_ROOT: '' }, timeout: 5000 });
  assert.notEqual(live.status, 0); assert.equal(fs.readFileSync(path.join(state, 'server-instance-id'), 'utf8'), owner);
  socket.destroy(); await first.stop(); const saved = fs.readFileSync(events);
  const restarted = await launch(t, root, session); assert.equal(restarted.info.screen_dir, content);
  assert.deepEqual(fs.readFileSync(events), saved); assert.equal(fs.existsSync(path.join(state, 'server-stopped')), false);
  await restarted.stop();
});

test('visual resume refuses another project and unsafe session paths before mutation', { skip: process.platform === 'win32' }, (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-visual-isolation-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const other = path.join(root, 'other-session'); fs.mkdirSync(other);
  const result = spawnSync('bash', [path.join(visual, 'start-server.sh'), '--project-dir', root, '--resume-session', other, '--foreground'], { encoding: 'utf8', env: { ...process.env, AIB_PROJECT_ROOT: '' }, timeout: 5000 });
  assert.notEqual(result.status, 0); assert.deepEqual(fs.readdirSync(other), []);
});

test('visual browser opt-in parses false values and invokes only an explicit test launcher when enabled', { skip: process.platform === 'win32' }, async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-visual-opt-in-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const marker = path.join(root, 'launcher-called'), launcher = path.join(root, 'marker-only.sh');
  fs.writeFileSync(launcher, `#!/bin/sh\nprintf called > '${marker}'\n`);
  for (const enabled of ['0', '1']) {
    const session = path.join(root, '.aib-runtime/brainstorm/session-' + enabled), content = path.join(session, 'content');
    fs.mkdirSync(content, { recursive: true }); fs.mkdirSync(path.join(session, 'state'));
    const running = await launch(t, root, session, { BRAINSTORM_OPEN: enabled, BRAINSTORM_OPEN_CMD: `sh '${launcher}'` });
    fs.writeFileSync(path.join(content, 'question.html'), '<p>test-only screen</p>');
    await until(() => fs.existsSync(path.join(session, 'state/events')), 'screen was not observed');
    if (enabled === '1') await until(() => fs.existsSync(marker), 'explicit test launcher was not invoked');
    else { await delay(100); assert.equal(fs.existsSync(marker), false); }
    await running.stop();
  }
});

test('visual startup lock rejects overlapping launchers and unknown owners and recovers a proven dead owner', { skip: process.platform === 'win32' }, t => {
  const session = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-visual-lock-')); t.after(() => fs.rmSync(session, { recursive: true, force: true })); fs.mkdirSync(path.join(session, 'state'));
  const token = acquire(session, process.pid); assert.throws(() => acquire(session, process.pid));
  assert.throws(() => release(session, 'wrong-token')); release(session, token);
  const child = spawnSync(process.execPath, ['-e', '']); assert.equal(child.status, 0);
  const file = path.join(session, 'state/startup.lock'); fs.writeFileSync(file, JSON.stringify({ pid: child.pid, host: os.hostname(), token: 'dead-launcher' }));
  const recovered = acquire(session, process.pid); release(session, recovered);
  fs.writeFileSync(file, JSON.stringify({ pid: child.pid, host: 'another-host', token: 'unknown-launcher' }));
  assert.throws(() => acquire(session, process.pid)); assert.equal(fs.existsSync(file), true);
});

test('concurrent visual resume starts exactly one server and preserves matching PID and instance ownership', { skip: process.platform === 'win32' }, async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-visual-concurrent-')); t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const session = path.join(root, '.aib-runtime/brainstorm/session-concurrent'), state = path.join(session, 'state');
  fs.mkdirSync(path.join(session, 'content'), { recursive: true }); fs.mkdirSync(state);
  const env = { ...process.env, AIB_PROJECT_ROOT: '', BRAINSTORM_PORT: '', BRAINSTORM_TOKEN: '', BRAINSTORM_OPEN: '0', BRAINSTORM_OPEN_CMD: '', BRAINSTORM_DIR: '', AIB_DISABLE_TELEMETRY: '1', CODEX_CI: '' };
  const children = [0, 1].map(() => { const child = spawn('bash', [path.join(visual, 'start-server.sh'), '--project-dir', root, '--resume-session', session, '--foreground'], { cwd: root, env }); const record = { child, output: '', errors: '' }; child.stdout.on('data', chunk => { record.output += chunk; }); child.stderr.on('data', chunk => { record.errors += chunk; }); return record; });
  t.after(async () => { for (const record of children) { if (record.child.exitCode === null) record.child.kill(); } const file = path.join(state, 'server.pid'); if (fs.existsSync(file)) try { process.kill(Number(fs.readFileSync(file, 'utf8')), 'SIGTERM'); } catch {} });
  await until(() => children.some(x => x.output.includes('server-started')) && children.some(x => x.child.exitCode !== null), 'concurrent resume did not resolve');
  const started = children.filter(x => x.output.includes('server-started')); assert.equal(started.length, 1);
  assert.equal(children.filter(x => x.child.exitCode !== null && x.child.exitCode !== 0).length, 1);
  const pid = Number(fs.readFileSync(path.join(state, 'server.pid'), 'utf8')), owner = fs.readFileSync(path.join(state, 'server-instance-id'), 'utf8').trim();
  const args = spawnSync('ps', ['-p', String(pid), '-o', 'args='], { encoding: 'utf8' }); assert.equal(args.status, 0); assert.ok(args.stdout.includes(`--brainstorm-server-id=${owner}`));
  process.kill(pid, 'SIGTERM'); await until(() => started[0].child.exitCode !== null, 'winning launcher did not stop');
});
