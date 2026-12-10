import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  discoverSessionCandidates,
  parseSessionLog,
  selectSessionCandidate,
  updateCheckpoint,
} from '../../plugins/lingmiao-ai-bridge/scripts/lib/session-recovery.mjs';
import { runtimePath } from '../../plugins/lingmiao-ai-bridge/scripts/lib/project-storage.mjs';

const handoff = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/scripts/handoff.mjs');

function fixture(t) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'aib recovery '));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'project');
  const other = path.join(temp, 'other-worktree');
  const logs = path.join(temp, 'host-logs');
  const home = path.join(temp, 'home');
  fs.mkdirSync(root, { recursive: true }); fs.mkdirSync(other, { recursive: true }); fs.mkdirSync(logs, { recursive: true }); fs.mkdirSync(home, { recursive: true });
  for (const directory of [root, other]) {
    const result = spawnSync('git', ['init'], { cwd: directory, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    const commit = spawnSync('git', ['-c', 'user.name=AIB Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-m', 'initial'], { cwd: directory, encoding: 'utf8' });
    assert.equal(commit.status, 0, commit.stderr);
  }
  const env = {
    ...process.env, HOME: home, USERPROFILE: home, AIB_HOST: 'claude', AIB_PROJECT_ROOT: root,
    AIB_SESSION_LOG_DIRS: logs, CLAUDE_CONFIG_DIR: path.join(home, '.claude'), CODEX_HOME: '', CURSOR_CONFIG_DIR: '',
  };
  return { temp, root, other, logs, home, env };
}

test('session discovery keeps other projects and worktrees out of recovery selection', t => {
  const f = fixture(t);
  const current = path.join(f.logs, 'current.jsonl');
  const unrelated = path.join(f.logs, 'other.jsonl');
  fs.writeFileSync(current, JSON.stringify({ type: 'session_start', sessionId: 'current', cwd: f.root, timestamp: '2026-11-22T01:00:00Z' }) + '\n');
  fs.writeFileSync(unrelated, JSON.stringify({ type: 'session_start', sessionId: 'other', cwd: f.other, timestamp: '2026-11-22T02:00:00Z' }) + '\n');
  const candidates = discoverSessionCandidates({ root: f.root, host: 'claude', env: f.env });
  assert.equal(candidates.find(candidate => candidate.id === 'current').projectMatch.status, 'confirmed');
  assert.equal(candidates.find(candidate => candidate.id === 'other').projectMatch.status, 'rejected');
  const selected = selectSessionCandidate(candidates);
  assert.equal(selected.selected.id, 'current');
  assert.equal(selected.selectedBy, 'latest-confirmed');
});

test('explicit session selection isolates records in an aggregated log', async t => {
  const f = fixture(t);
  const file = path.join(f.logs, 'aggregated.jsonl');
  fs.writeFileSync(file, [
    JSON.stringify({ type: 'user', session_id: 'first', cwd: f.root, timestamp: '2026-11-22T02:00:00Z', message: { role: 'user', content: 'first session' } }),
    JSON.stringify({ type: 'user', session_id: 'second', cwd: f.root, timestamp: '2026-11-22T02:01:00Z', message: { role: 'user', content: 'second session' } }),
  ].join('\n') + '\n');
  const candidates = discoverSessionCandidates({ root: f.root, host: 'claude', env: { ...f.env, AIB_SESSION_LOG_PATH: file } });
  const selected = selectSessionCandidate(candidates, { sessionId: 'second' });
  const result = await parseSessionLog(file, { root: f.root, host: 'claude', candidate: selected.selected, sessionId: 'second' });
  assert.equal(result.status, 'PASS');
  assert.equal(result.source.sessionId, 'second');
  assert.equal(result.summary.userMessages, 1);
  assert.equal(result.confidence.confirmed.find(item => item.field === 'userGoal').value, 'second session');
});

test('long and malformed JSONL logs produce bounded recovery evidence without copying raw input', async t => {
  const f = fixture(t);
  const file = path.join(f.logs, 'long-session.jsonl');
  const lines = [
    JSON.stringify({ type: 'session_start', session_id: 'long-session', cwd: f.root, timestamp: '2026-11-22T03:00:00Z', gitBranch: 'feature/recovery' }),
    JSON.stringify({ type: 'user', session_id: 'long-session', cwd: f.root, timestamp: '2026-11-22T03:01:00Z', message: { role: 'user', content: '继续恢复当前项目并检查日志' } }),
    '{not-json',
  ];
  for (let index = 0; index < 2_000; index++) lines.push(JSON.stringify({ type: 'tool_result', session_id: 'long-session', cwd: f.root, timestamp: `2026-11-22T03:02:${String(index % 60).padStart(2, '0')}Z`, name: 'read_file', path: `src/file-${index}.mjs` }));
  fs.writeFileSync(file, `${lines.join('\n')}\n`);
  const candidates = discoverSessionCandidates({ root: f.root, host: 'claude', env: f.env });
  const candidate = candidates.find(item => item.id === 'long-session');
  const result = await parseSessionLog(file, { root: f.root, host: 'claude', candidate, maxBytes: 8 * 1024 * 1024, maxLines: 10_000 });
  assert.equal(result.status, 'PASS');
  assert.equal(result.parse.malformedLines, 1);
  assert.equal(result.timeRange.confidence, 'confirmed');
  assert.equal(result.confidence.confirmed.find(item => item.field === 'branch').value, 'feature/recovery');
  assert.ok(result.summary.eventCount > 1_000);
  assert.equal(result.rawLog.modified, false);
  assert.equal(fs.readFileSync(file, 'utf8').includes('{not-json'), true);
});

test('handoff --log selects an explicit project log outside default roots', t => {
  const f = fixture(t);
  const explicitDir = path.join(f.temp, 'explicit-host');
  fs.mkdirSync(explicitDir, { recursive: true });
  const file = path.join(explicitDir, 'explicit.jsonl');
  fs.writeFileSync(file, JSON.stringify({ type: 'session_start', session_id: 'explicit-session', cwd: f.root, timestamp: '2026-11-22T03:30:00Z' }) + '\n');
  const result = spawnSync(process.execPath, [handoff, '--recover', '--log', file, '--json'], { cwd: f.root, env: f.env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.selection.selected.id, 'explicit-session');
  assert.equal(report.recovery.status, 'PASS');
});

test('checkpoint recovery pointer preserves formal state, summaries, and previous pointer', t => {
  const f = fixture(t);
  const checkpoint = runtimePath(f.root, 'checkpoint.json');
  const summary = runtimePath(f.root, 'state', 'CURRENT_STATE.md');
  const raw = path.join(f.logs, 'raw.jsonl');
  fs.mkdirSync(path.dirname(summary), { recursive: true });
  fs.writeFileSync(summary, 'user summary must remain\n');
  fs.writeFileSync(raw, 'not-json\n');
  fs.writeFileSync(checkpoint, JSON.stringify({ featureRef: 'feature/demo', taskStatus: 'IN_PROGRESS', nextStep: { route: 'dev-build', action: 'old action', status: 'inferred' } }) + '\n');
  const result = updateCheckpoint(f.root, { route: 'aib:go', action: 'inspect recovery report', status: 'unknown', handoff: '.aib-runtime/handoff/recovery.md', confidence: 'unknown' }, { now: new Date('2026-11-22T04:00:00Z') });
  assert.equal(result.status, 'PASS');
  const updated = JSON.parse(fs.readFileSync(checkpoint, 'utf8'));
  assert.equal(updated.featureRef, 'feature/demo');
  assert.equal(updated.taskStatus, 'IN_PROGRESS');
  assert.equal(updated.nextStep.action, 'inspect recovery report');
  assert.equal(updated.nextStepHistory[0].action, 'old action');
  assert.equal(fs.readFileSync(summary, 'utf8'), 'user summary must remain\n');
  assert.equal(fs.readFileSync(raw, 'utf8'), 'not-json\n');
});

test('recovery never copies a prior checkpoint action into a newly inferred next step', async t => {
  const f = fixture(t);
  const file = path.join(f.logs, 'checkpoint.jsonl');
  fs.writeFileSync(file, JSON.stringify({ type: 'user', session_id: 'checkpoint-session', cwd: f.root, timestamp: '2026-11-22T04:30:00Z', message: { role: 'user', content: '继续 token=should-not-appear' } }) + '\n');
  const checkpoint = { nextStep: { route: 'dev-build', action: 'token=checkpoint-secret', status: 'inferred', confidence: 'inferred' } };
  const candidate = discoverSessionCandidates({ root: f.root, host: 'claude', env: { ...f.env, AIB_SESSION_LOG_PATH: file } }).find(item => item.id === 'checkpoint-session');
  const result = await parseSessionLog(file, { root: f.root, host: 'claude', candidate, checkpoint });
  assert.equal(result.status, 'PASS');
  assert.equal(result.nextStep.confidence, 'inferred');
  assert.equal(result.nextStep.route, 'aib:go');
  assert.doesNotMatch(JSON.stringify(result), /checkpoint-secret|should-not-appear/);
});

test('handoff redacts checkpoint credentials in the report without changing the checkpoint', t => {
  const f = fixture(t);
  const checkpoint = runtimePath(f.root, 'checkpoint.json');
  fs.mkdirSync(path.dirname(checkpoint), { recursive: true });
  fs.writeFileSync(checkpoint, JSON.stringify({
    apiToken: 'super-secret-token',
    taskStatus: 'IN_PROGRESS',
    nextStep: { route: 'dev-build', action: 'token=super-secret-next-step', status: 'inferred', confidence: 'inferred' },
  }) + '\n');
  const result = spawnSync(process.execPath, [handoff, '--recover', '--json'], { cwd: f.root, env: f.env, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /super-secret-token|super-secret-next-step/);
  const unchanged = JSON.parse(fs.readFileSync(checkpoint, 'utf8'));
  assert.equal(unchanged.apiToken, 'super-secret-token');
  assert.equal(unchanged.nextStep.action, 'token=super-secret-next-step');
});


function writeLog(file, records) {
  fs.mkdirSync(path.dirname(file), {recursive:true});
  fs.writeFileSync(file, records.map(record => typeof record === 'string' ? record : JSON.stringify(record)).join('\n') + '\n');
}
function runHandoff(f, args, env = {}) {
  const result = spawnSync(process.execPath,[handoff,...args,'--json'],{cwd:f.root,env:{...f.env,...env},encoding:'utf8'});
  assert.equal(result.status,0,result.stderr || result.stdout);
  return JSON.parse(result.stdout);
}
function userEvent(root, id, content, timestamp = '2026-11-22T04:00:00Z') {
  return {type:'user',session_id:id,cwd:root,timestamp,message:{role:'user',content}};
}

test('Codex rollout inherits a single session header and ignores nested tool metadata', async t => {
  const f = fixture(t);
  const file = path.join(f.logs,'rollout.jsonl');
  writeLog(file, [
    {timestamp:'2026-11-22T00:00:00Z',type:'session_meta',payload:{id:'codex-one',cwd:f.root,git:{branch:'main',commit_hash:'a'.repeat(40)}}},
    {timestamp:'2026-11-22T00:01:00Z',type:'response_item',payload:{type:'message',role:'user',content:[{type:'input_text',text:'first request'}]}},
    {timestamp:'2026-11-22T00:02:00Z',type:'response_item',payload:{type:'function_call',name:'read_file',arguments:{cwd:f.other,session_id:'fake-session'}}},
    {timestamp:'2026-11-22T00:03:00Z',type:'event_msg',payload:{type:'user_message',message:'latest request sk-123456789012'}},
  ]);
  const candidates = discoverSessionCandidates({root:f.root,host:'claude',env:f.env});
  assert.equal(candidates[0].host,'codex');
  assert.equal(candidates[0].sessionId,'codex-one');
  assert.deepEqual(candidates[0].sessionIds,['codex-one']);
  const result = await parseSessionLog(file,{root:f.root,host:'claude',env:f.env});
  assert.equal(result.status,'PASS',JSON.stringify(result));
  assert.equal(result.source.host,'codex');
  assert.equal(result.source.sessionId,'codex-one');
  assert.match(result.source.digest,/^[a-f0-9]{64}$/);
  assert.equal(result.summary.userMessages,2);
  assert.equal(result.confidence.confirmed.find(x=>x.field==='userGoal').value,'first request');
  assert.match(result.confidence.confirmed.find(x=>x.field==='latestUserRequest').value,/latest request/);
  assert.doesNotMatch(JSON.stringify(result),/sk-123456789012/);
});

test('mixed logs require an explicit session and exclude other worktrees', async t => {
  const f=fixture(t), file=path.join(f.logs,'mixed.jsonl');
  writeLog(file,[userEvent(f.root,'wanted','current-project request'),userEvent(f.other,'foreign','other-project confidential request')]);
  const candidates=discoverSessionCandidates({root:f.root,env:f.env});
  assert.equal(selectSessionCandidate(candidates).selected,null);
  assert.equal(selectSessionCandidate(candidates,{sessionId:'foreign'}).selected,null);
  const selected=selectSessionCandidate(candidates,{sessionId:'wanted',logPath:file});
  assert.ok(selected.selected);
  const report=await parseSessionLog(file,{root:f.root,env:f.env,sessionId:'wanted'});
  assert.equal(report.status,'PASS');
  assert.equal(report.summary.userMessages,1);
  assert.doesNotMatch(JSON.stringify(report),/other-project confidential request/);
  assert.equal((await parseSessionLog(file,{root:f.root,env:f.env})).status,'BLOCKED');
});

test('unproven scope, conflicting selectors and truncated bytes cannot update a checkpoint', async t => {
  const f=fixture(t);
  const file=path.join(f.logs,'known.jsonl'),unknown=path.join(f.logs,'unknown.jsonl');
  writeLog(file,[userEvent(f.root,'known','a request'),userEvent(f.root,'known','second request')]);
  writeLog(unknown,[{type:'user',session_id:'unknown',message:{role:'user',content:'unscoped private text'}}]);
  const candidates=discoverSessionCandidates({root:f.root,env:f.env});
  assert.equal(selectSessionCandidate(candidates,{sessionId:'missing',logPath:file}).selected,null);
  assert.equal(selectSessionCandidate(candidates,{excludeSessionId:'known'}).selected,null);
  const unproven=await parseSessionLog(unknown,{root:f.root,env:f.env});
  assert.equal(unproven.status,'BLOCKED');
  assert.doesNotMatch(JSON.stringify(unproven),/unscoped private text/);
  const partial=await parseSessionLog(file,{root:f.root,env:f.env,maxBytes:80});
  assert.equal(partial.status,'BLOCKED');assert.ok(partial.parse.truncated);assert.ok(partial.parse.bytesRead<=80);
  const report=runHandoff(f,['--recover','--log',file,'--max-log-bytes','80']);
  assert.equal(report.status,'BLOCKED');
  assert.equal(report.checkpointUpdate.status,'NOT_RUN');
  assert.equal(fs.existsSync(runtimePath(f.root,'checkpoint.json')),false);
});

test('source links and malformed lines do not expose raw transcript input', async t => {
  const f=fixture(t),file=path.join(f.logs,'safe.jsonl');
  writeLog(file,[userEvent(f.root,'safe','use token=private-credential'),'{broken sk-123456789012 malformed-private-text']);
  const report=await parseSessionLog(file,{root:f.root,env:f.env});
  assert.equal(report.status,'PASS');
  assert.equal(report.parse.malformedLines,1);
  assert.doesNotMatch(JSON.stringify(report),/private-credential|malformed-private-text|sk-123456789012/);
  if(process.platform!=='win32'){
    const link=path.join(f.logs,'link.jsonl');
    fs.symlinkSync(file,link);
    assert.equal((await parseSessionLog(link,{root:f.root,env:f.env})).status,'BLOCKED');
  }
});

test('read-only candidate list spans explicit hosts and excludes the active session from auto-recovery', t => {
  const f=fixture(t);
  const file=path.join(f.home,'.codex','sessions','rollout.jsonl');
  writeLog(file,[{type:'session_meta',payload:{id:'old-codex',cwd:f.root},timestamp:'2026-11-22T01:00:00Z'}]);
  writeLog(path.join(f.logs,'active.jsonl'),[userEvent(f.root,'active','current invocation','2026-11-22T02:00:00Z')]);
  const listed=runHandoff(f,['--recover','--host','all','--list']);
  assert.equal(listed.readOnly,true);
  assert.ok(listed.sessionCandidates.some(x=>x.sessionId==='old-codex'&&x.host==='codex'));
  assert.equal(fs.existsSync(path.join(f.root,'.aib-runtime')),false);
  const recovered=runHandoff(f,['--recover','--host','all'],{AIB_SESSION_ID:'active'});
  assert.equal(recovered.recovery.source.sessionId,'old-codex');
});

test('existing stale checkpoint remains byte-for-byte intact across recovery and current handoff', t => {
  const f=fixture(t),file=path.join(f.logs,'old.jsonl');
  writeLog(file,[userEvent(f.root,'old','historic goal')]);
  const checkpoint=runtimePath(f.root,'checkpoint.json');
  fs.mkdirSync(path.dirname(checkpoint),{recursive:true});
  const bytes=JSON.stringify({projectRoot:f.root,sourceRevision:'0'.repeat(40),taskRef:'task-current',nextStep:{route:'dev-build',action:'do not replace',sourceSession:'new'}})+'\n';
  fs.writeFileSync(checkpoint,bytes);
  const recovered=runHandoff(f,['--recover','--log',file]);
  assert.equal(recovered.recovery.status,'PASS');
  assert.equal(recovered.checkpointInspection.status,'stale');
  assert.equal(recovered.resume.disposition,'review-required');
  assert.equal(recovered.nextStep.route,'aib:go');
  assert.equal(recovered.checkpointUpdate.reason,'EXISTING_CHECKPOINT_PRESERVED');
  assert.equal(fs.readFileSync(checkpoint,'utf8'),bytes);
  const current=runHandoff(f,['prepare next session']);
  assert.equal(current.checkpointUpdate.reason,'EXISTING_CHECKPOINT_PRESERVED');
  assert.equal(fs.readFileSync(checkpoint,'utf8'),bytes);
});

test('identical recovery reuses one verified report and never advances checkpoint history', t => {
  const f=fixture(t), file=path.join(f.logs,'repeat.jsonl');
  writeLog(file,[userEvent(f.root,'repeat','continue task')]);
  const first=runHandoff(f,['--recover','--log',file]);
  assert.equal(first.status,'PASS');
  assert.equal(first.checkpointUpdate.status,'PASS');
  assert.equal(first.resume.disposition,'review-required');
  const checkpoint=runtimePath(f.root,'checkpoint.json');
  const index=runtimePath(f.root,'handoff','index.json');
  const saved=fs.readFileSync(checkpoint,'utf8'),savedIndex=fs.readFileSync(index,'utf8');
  const second=runHandoff(f,['--recover','--log',file]);
  assert.equal(second.reused,true);
  assert.equal(second.file,first.file);
  assert.equal(fs.readFileSync(checkpoint,'utf8'),saved);
  assert.equal(fs.readFileSync(index,'utf8'),savedIndex);
  assert.equal(JSON.parse(savedIndex).handoffs.length,1);
  fs.appendFileSync(path.join(f.root,first.file),'modified');
  const tampered=runHandoff(f,['--recover','--log',file]);
  assert.equal(tampered.status,'BLOCKED');
  assert.equal(tampered.reason,'HANDOFF_REPORT_MISSING_OR_CHANGED');
  assert.equal(fs.readFileSync(checkpoint,'utf8'),saved);
});

test('corrupt index and held write lock fail closed without replacing runtime state', t => {
  const f=fixture(t),file=path.join(f.logs,'lock.jsonl');
  writeLog(file,[userEvent(f.root,'lock','request')]);
  const index=runtimePath(f.root,'handoff','index.json'),lock=runtimePath(f.root,'handoff','.write.lock');
  fs.mkdirSync(path.dirname(index),{recursive:true});
  fs.writeFileSync(index,'{bad json');
  const broken=runHandoff(f,['--recover','--log',file]);
  assert.equal(broken.status,'BLOCKED');
  assert.equal(fs.readFileSync(index,'utf8'),'{bad json');
  assert.equal(fs.existsSync(runtimePath(f.root,'checkpoint.json')),false);
  fs.writeFileSync(lock,'other writer');
  const locked=runHandoff(f,['--recover','--log',file]);
  assert.equal(locked.reason,'HANDOFF_WRITE_LOCKED');
  assert.equal(fs.readFileSync(lock,'utf8'),'other writer');
});

test('checkpoint digest guard rejects a concurrent edit and pointer replay is idempotent', t => {
  const f=fixture(t),file=runtimePath(f.root,'checkpoint.json');
  const pointer={route:'aib:go',status:'unknown',resume:'review-required'};
  assert.equal(updateCheckpoint(f.root,pointer,{expectedDigest:null}).status,'PASS');
  const before=fs.readFileSync(file,'utf8');
  assert.equal(updateCheckpoint(f.root,pointer).changed,false);
  assert.equal(fs.readFileSync(file,'utf8'),before);
  assert.equal(updateCheckpoint(f.root,{route:'dev-build'},{expectedDigest:null}).status,'BLOCKED');
  assert.equal(fs.readFileSync(file,'utf8'),before);
});
