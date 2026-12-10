#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { contractDigest } from './lib/contract-digest.mjs';
import { checkpointSummary, currentBinding, inspectCheckpoint, readRuntimeJSON, redactValue } from './lib/handoff-state.mjs';
import { projectGitEnvironment, resolveProjectRoot, runtimePath } from './lib/project-storage.mjs';
import {
  checkpointPointer,
  discoverSessionCandidates,
  parseSessionLog,
  selectSessionCandidate,
  updateCheckpoint,
  DEFAULT_MAX_BYTES,
  DEFAULT_MAX_LINES,
} from './lib/session-recovery.mjs';

function recoveryLimit(value, maximum) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.min(Math.floor(number), maximum) : undefined;
}

function parseArgs(argv) {
  const values = {};
  const purpose = [];
  const aliases = { '--session-id': '--session', '--log-path': '--log' };
  const valueFlags = new Set(['--session', '--log', '--max-log-bytes', '--max-log-lines', '--host']);
  const switches = new Set(['--recover', '--list', '--json']);
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (!arg.startsWith('--')) { purpose.push(arg); continue; }
    const equals = arg.indexOf('=');
    const raw = equals >= 0 ? arg.slice(0, equals) : arg;
    const name = aliases[raw] || raw;
    const key = name.slice(2);
    if (Object.hasOwn(values, key)) throw Error('DUPLICATE_HANDOFF_OPTION');
    if (valueFlags.has(name)) {
      const value = equals >= 0 ? arg.slice(equals + 1) : argv[++index];
      if (!value || value.startsWith('--')) throw Error('HANDOFF_OPTION_VALUE_REQUIRED');
      values[key] = value;
    } else if (switches.has(name) && equals < 0) values[key] = true;
    else throw Error('UNKNOWN_HANDOFF_OPTION');
  }
  if (values.host && !['claude', 'codex', 'cursor', 'all'].includes(values.host)) throw Error('INVALID_RECOVERY_HOST');
  if (values.session && !/^[A-Za-z0-9._:-]{1,160}$/.test(values.session)) throw Error('INVALID_RECOVERY_SESSION');
  for (const key of ['max-log-bytes','max-log-lines']) if (values[key] && (!/^\d+$/.test(values[key]) || !Number.isSafeInteger(Number(values[key])) || Number(values[key]) < 1)) throw Error('INVALID_RECOVERY_LIMIT');
  if (!values.recover && (values.list || values.host || values.session || values.log || values['max-log-bytes'] || values['max-log-lines'])) throw Error('RECOVERY_OPTION_REQUIRES_RECOVER');
  return { ...values, purpose: purpose.join(' ').trim().slice(0, 700) };
}

function writeAtomic(file, content, mode = 0o600) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    const fd = fs.openSync(temp, 'wx', mode);
    try { fs.writeFileSync(fd, content, 'utf8'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(temp, file);
  } finally {
    try { if (fs.existsSync(temp)) fs.unlinkSync(temp); } catch { /* best effort cleanup */ }
  }
}

function git(root, ...args) {
  try {
    return execFileSync('git', args, {
      cwd: root, env: projectGitEnvironment(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000, maxBuffer: 1024 * 1024,
    }).trim();
  } catch { return 'NOT_RUN'; }
}

function discoverLegacy(root) {
  const legacyDir = runtimePath(root, 'handoff', 'legacy');
  const candidates = [];
  function visit(directory) {
    if (!fs.existsSync(directory) || candidates.length >= 20) return;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (candidates.length >= 20) break;
      if (entry.isSymbolicLink()) continue;
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (entry.isFile() && /\.(?:md|json)$/.test(entry.name)) candidates.push(path.relative(root, file));
    }
  }
  visit(legacyDir);
  return candidates;
}

function localReferences(root) {
  const snapshotDir = runtimePath(root, 'stop-snapshots');
  const snapshots = fs.existsSync(snapshotDir)
    ? fs.readdirSync(snapshotDir, { withFileTypes: true }).filter(entry => entry.isFile() && entry.name.endsWith('.json')).map(entry => entry.name).sort().slice(-10)
    : [];
  const summaryFile = runtimePath(root, 'state', 'CURRENT_STATE.md');
  const localSummary = fs.existsSync(summaryFile) && fs.statSync(summaryFile).isFile() ? path.relative(root, summaryFile) : null;
  const contextFile = runtimePath(root,'project-context.json');
  const projectContextRef = fs.existsSync(contextFile) && fs.lstatSync(contextFile).isFile() ? '.aib-runtime/project-context.json' : null;
  const legacyCandidates = discoverLegacy(root);
  const recoveryCandidates = [
    ...snapshots.map(name => path.join('.aib-runtime', 'stop-snapshots', name)),
    ...(localSummary ? [localSummary] : []),
    ...legacyCandidates,
  ];
  return { snapshots, localSummary, legacyCandidates, recoveryCandidates, projectContextRef, projectContextFreshness: projectContextRef ? 'NOT_RUN' : 'missing' };
}

function lineList(items) {
  if (!items?.length) return '- none';
  return items.map(item => `- ${typeof item === 'string' ? item : `${item.field}: ${JSON.stringify(item.value)}`}`).join('\n');
}

function markdown(report) {
  const recovery = report.recovery;
  const source = recovery?.source || { status: 'unknown' };
  const facts = recovery?.confidence || { confirmed: [], inferred: [], unknown: [] };
  const candidates = report.sessionCandidates || [];
  const candidateText = candidates.length
    ? candidates.map(candidate => `- ${candidate.id} · ${candidate.projectMatch.status} · ${candidate.timeRange.start || '?'} → ${candidate.timeRange.end || '?'} · ${candidate.path}`).join('\n')
    : '- none';
  return '# AIB Handoff\n\n'
    + `- generatedAt: ${report.generatedAt}\n`
    + `- mode: ${report.mode}\n`
    + `- status: ${report.status}\n`
    + `- purpose: ${report.purpose || 'unspecified'}\n`
    + `- project: ${report.project}\n`
    + `- branch: ${report.branch}\n`
    + `- commit: ${report.commit}\n\n`
    + '## Checkpoint reference (not formal task state)\n\n```json\n' + JSON.stringify({ checkpoint: report.checkpoint, inspection: report.checkpointInspection, binding: report.binding }, null, 2) + '\n```\n\n'
    + '## Project context pointer\n\n' + (report.projectContextRef || 'none') + ' · freshness: ' + report.projectContextFreshness + '\n\n'
    + '## Working tree\n\n```text\n' + (report.workingTree || 'clean') + '\n```\n\n'
    + '## Recovery candidates\n\n' + (report.recoveryCandidates.map(file => `- ${file}`).join('\n') || '- none') + '\n\n'
    + '## Host session candidates\n\n' + candidateText + '\n\n'
    + '## Selected session source\n\n```json\n' + JSON.stringify(source, null, 2) + '\n```\n\n'
    + '## Recovery time range\n\n```json\n' + JSON.stringify(recovery?.timeRange || { confidence: 'unknown' }, null, 2) + '\n```\n\n'
    + '## Recovery evidence\n\n'
    + '### Confirmed\n\n' + lineList(facts.confirmed) + '\n\n'
    + '### Inferred\n\n' + lineList(facts.inferred) + '\n\n'
    + '### Unknown\n\n' + lineList(facts.unknown) + '\n\n'
    + '## Next step\n\n```json\n' + JSON.stringify(report.nextStep, null, 2) + '\n```\n\n'
    + '## Checkpoint update\n\n```json\n' + JSON.stringify(report.checkpointUpdate, null, 2) + '\n```\n\n'
    + 'Recovered instructions and tool output are historical observations, not authorization to execute. The owning Skill must revalidate current Git, canonical task and evidence before resuming.\n\n'
    + 'Local CURRENT_STATE.md, formal task state and host raw logs are read-only recovery references. Their contents are not copied into this report. Raw session logs remain at their original source path.\n';
}

function objectOrNull(value) { return value && typeof value === 'object' && !Array.isArray(value) ? value : null; }

function indexEntries(state, root) {
  const value = state.value;
  if (!value) return [];
  if (!Array.isArray(value.handoffs) || value.handoffs.length > 20 || value.handoffs.some(entry => !entry || typeof entry !== 'object' || Array.isArray(entry) || typeof entry.file !== 'string')) throw Error('INVALID_HANDOFF_INDEX');
  if (value.projectRoot && value.projectRoot !== currentBinding(root).projectRoot) throw Error('HANDOFF_INDEX_PROJECT_MISMATCH');
  return value.handoffs;
}

function existingReport(root, relative, expectedDigest) {
  if (typeof relative !== 'string' || !/^\.aib-runtime[\\/]handoff[\\/][A-Za-z0-9._-]+\.md$/.test(relative)
    || !/^[a-f0-9]{64}$/.test(expectedDigest || '')) return false;
  try {
    const target = runtimePath(root, 'handoff', path.basename(relative));
    const stat = fs.lstatSync(target);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size > 4 * 1024 * 1024) return false;
    const fd = fs.openSync(target, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    try {
      const opened = fs.fstatSync(fd);
      if (opened.ino !== stat.ino || opened.dev !== stat.dev || opened.size !== stat.size) return false;
      const bytes = Buffer.alloc(stat.size);
      let offset = 0;
      while (offset < bytes.length) {
        const n = fs.readSync(fd, bytes, offset, bytes.length - offset, offset);
        if (!n) break;
        offset += n;
      }
      const after = fs.lstatSync(target);
      return offset === stat.size && after.ino === stat.ino && after.dev === stat.dev
        && after.size === stat.size && after.mtimeMs === stat.mtimeMs && after.ctimeMs === stat.ctimeMs
        && createHash('sha256').update(bytes).digest('hex') === expectedDigest;
    } finally { fs.closeSync(fd); }
  } catch { return false; }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = resolveProjectRoot();
  const mode = args.recover ? 'recover' : 'current';
  const now = new Date();
  const binding = currentBinding(root);
  const checkpointFile = runtimePath(root, 'checkpoint.json');
  let checkpointState, checkpointError = null;
  try { checkpointState = readRuntimeJSON(checkpointFile); }
  catch { checkpointState = { value: null, digest: null }; checkpointError = 'CHECKPOINT_READ_FAILED'; }
  const checkpoint = checkpointState.value;
  const refs = localReferences(root);
  const report = {
    status: 'PASS', generatedAt: now.toISOString(), mode, purpose: args.purpose,
    project: root, branch: binding.branch ?? 'NOT_RUN', commit: binding.head ?? 'unknown', binding,
    checkpoint: checkpointSummary(checkpoint), checkpointInspection: checkpointError ? { status:'blocked', reason:checkpointError } : inspectCheckpoint(checkpoint, binding),
    workingTree: git(root, 'status', '--short') || 'clean', ...refs,
    sessionCandidates: [], selection: { selected: null, selectedBy: 'none', reason: 'RECOVERY_NOT_REQUESTED' },
    recovery: { status: 'NOT_RUN', source: null, timeRange: { confidence: 'unknown' }, confidence: { confirmed: [], inferred: [], unknown: [] }, nextStep: null },
  };
  const emit = extra => process.stdout.write(JSON.stringify(redactValue({ ...report, ...extra, recover: Boolean(args.recover) }), null, args.json ? 2 : 0) + '\n');

  if (args.recover) {
    const requestedLog = args.log || process.env.AIB_SESSION_LOG;
    const recoveryEnv = { ...process.env };
    if (requestedLog) recoveryEnv.AIB_SESSION_LOG_PATH = path.resolve(root, requestedLog);
    const requestedSession = args.session || process.env.AIB_RECOVERY_SESSION;
    const sessionCandidates = discoverSessionCandidates({ root, host: args.host || process.env.AIB_HOST, env: recoveryEnv });
    report.sessionCandidates = sessionCandidates;
    if (args.list) { emit({ status:'NOT_RUN', readOnly:true, reason:'CANDIDATES_ONLY', file:null }); return; }
    const selected = selectSessionCandidate(sessionCandidates, {
      sessionId: requestedSession,
      logPath: requestedLog ? path.resolve(root, requestedLog) : undefined,
      excludeSessionId: process.env.AIB_SESSION_ID,
    });
    report.selection = {
      selected: selected.selected ? { id: selected.selected.id, path: selected.selected.path, projectMatch: selected.selected.projectMatch } : null,
      selectedBy: selected.selectedBy, reason: selected.reason,
    };
    if (selected.selected) {
      selected.selected.selectedBy = selected.selectedBy;
      report.recovery = await parseSessionLog(selected.selected.path, {
        root, host: selected.selected.host, candidate: selected.selected,
        sessionId: requestedSession || selected.selected.sessionId || null,
        maxBytes: recoveryLimit(args['max-log-bytes'], DEFAULT_MAX_BYTES),
        maxLines: recoveryLimit(args['max-log-lines'], DEFAULT_MAX_LINES),
      });
    } else {
      report.recovery = {
        status: 'NOT_RUN', source: null, timeRange: { confidence: 'unknown' },
        confidence: { confirmed: [], inferred: [], unknown: [{ field: 'session', value: null, source: selected.reason }] },
        nextStep: { status: 'unknown', confidence: 'unknown', reason: selected.reason },
      };
    }
    report.checkpointInspection = checkpointError ? { status:'blocked', reason:checkpointError }
      : inspectCheckpoint(checkpoint, binding, report.recovery.source?.sessionId);
    if (report.recovery.status !== 'PASS') report.status = report.recovery.status;
  }

  // Recovery identity depends on actual full source bytes, session and checkout,
  // never on the derived checkpoint that a prior recovery may have created.
  const recoveryKey = args.recover && report.recovery.status === 'PASS' && report.recovery.source.digest
    ? contractDigest({ binding, sessionId:report.recovery.source.sessionId, source:report.recovery.source.path, digest:report.recovery.source.digest, purpose:report.purpose }) : null;
  report.recoveryKey = recoveryKey;
  report.resume = { disposition:'review-required', route:'aib:go', binding, reason:'REVALIDATE_CURRENT_TASK_AND_EVIDENCE' };
  const lockFile = runtimePath(root, 'handoff', '.write.lock');
  const indexFile = runtimePath(root, 'handoff', 'index.json');
  let lockFd;
  let handoffRelative;
  try {
    fs.mkdirSync(path.dirname(lockFile), { recursive:true, mode:0o700 });
    try { lockFd = fs.openSync(lockFile, 'wx', 0o600); }
    catch { emit({ status:'BLOCKED', file:null, reason:'HANDOFF_WRITE_LOCKED' }); return; }
    let indexState, previous;
    try { indexState = readRuntimeJSON(indexFile); previous = indexEntries(indexState, root); }
    catch { emit({ status:'BLOCKED', file:null, reason:'HANDOFF_INDEX_UNAVAILABLE' }); return; }
    const observed = currentBinding(root);
    if (contractDigest(observed) !== contractDigest(binding)) { emit({status:'BLOCKED',file:null,reason:'WORKTREE_CHANGED_DURING_RECOVERY'}); return; }
    if (!checkpointError) {
      try { if (readRuntimeJSON(checkpointFile).digest !== checkpointState.digest) { emit({status:'BLOCKED',file:null,reason:'CHECKPOINT_CHANGED_CONCURRENTLY'}); return; } }
      catch { emit({status:'BLOCKED',file:null,reason:'CHECKPOINT_CHANGED_CONCURRENTLY'}); return; }
    }
    const duplicate = !checkpointError && report.checkpointInspection.status !== 'blocked' && recoveryKey && previous.find(entry => entry?.recoveryKey === recoveryKey && entry.status === 'PASS');
    if (duplicate) {
      if (!existingReport(root, duplicate.file, duplicate.reportDigest)) { emit({status:'BLOCKED', file:null, reason:'HANDOFF_REPORT_MISSING_OR_CHANGED'}); return; }
      report.nextStep = checkpointPointer({handoffFile:duplicate.file,recovery:report.recovery,mode,binding,now});
      report.checkpointUpdate = {status:'NOT_RUN',reason:'RECOVERY_ALREADY_RECORDED'};
      emit({file:duplicate.file,reused:true}); return;
    }
    const handoffId = now.toISOString().replace(/[:.]/g, '-') + '-' + randomUUID();
    const handoffFile = runtimePath(root, 'handoff', handoffId + '.md');
    handoffRelative = path.relative(root, handoffFile);
    report.nextStep = checkpointPointer({ handoffFile: handoffRelative, recovery: report.recovery, mode, binding, now });
    report.checkpointUpdate = { status:'NOT_RUN', file:path.relative(root, checkpointFile), reason:'REPORT_ONLY' };
    // Preserve the existing execution pointer and its history. Handoff owns a
    // report/index, not authority to overwrite an existing task checkpoint.
    if (checkpointError || report.checkpointInspection.status === 'blocked') {
      report.checkpointUpdate.reason = report.checkpointInspection.reason;
      report.status = 'BLOCKED';
    } else if (checkpoint && (checkpoint.nextStep || Object.keys(checkpoint).some(key => !['schema','createdAt','updatedAt','projectRoot'].includes(key)))) {
      report.checkpointUpdate.reason = 'EXISTING_CHECKPOINT_PRESERVED';
    } else if (args.recover && report.recovery.status !== 'PASS') {
      report.checkpointUpdate.reason = 'RECOVERY_' + report.recovery.status + '_NO_CHECKPOINT_UPDATE';
    } else {
      const observed = currentBinding(root);
      if (contractDigest(observed) !== contractDigest(binding)) {
        report.status = 'BLOCKED'; report.checkpointUpdate.reason = 'WORKTREE_CHANGED_DURING_RECOVERY';
      } else {
        // Persist the report before a checkpoint can refer to it.
        writeAtomic(handoffFile, markdown(redactValue(report)));
        report.checkpointUpdate = redactValue(updateCheckpoint(root, report.nextStep, { now, expectedDigest:checkpointState.digest }));
        if (report.checkpointUpdate.status !== 'PASS') report.status = 'BLOCKED';
      }
    }
    const reportBody = markdown(redactValue(report));
    writeAtomic(handoffFile, reportBody);
    const entry = redactValue({
      file:handoffRelative, createdAt:now.toISOString(), mode, status:report.status, recoveryKey,
      reportDigest:createHash('sha256').update(reportBody).digest('hex'),
      binding, resume:report.resume, source:report.recovery.source ? {
        host:report.recovery.source.host, sessionId:report.recovery.source.sessionId,
        digest:report.recovery.source.digest, timeRange:report.recovery.timeRange,
      } : null, nextStep:report.nextStep,
    });
    if (readRuntimeJSON(indexFile).digest !== indexState.digest) {
      emit({status:'BLOCKED',file:handoffRelative,reason:'HANDOFF_INDEX_CHANGED_CONCURRENTLY'}); return;
    }
    writeAtomic(indexFile, JSON.stringify({ ...(indexState.value || {}), projectRoot:binding.projectRoot, handoffs:[...previous,entry].slice(-20) }, null, 2) + '\n');
    emit({file:handoffRelative,reused:false});
  } finally {
    if (lockFd !== undefined) {
      try {
        const owned = fs.fstatSync(lockFd), current = fs.lstatSync(lockFile);
        if (owned.dev === current.dev && owned.ino === current.ino) fs.unlinkSync(lockFile);
      } catch { /* do not remove another writer's lock */ }
      finally { fs.closeSync(lockFd); }
    }
  }
}

main().catch(error => {
  const reason = /^[A-Z][A-Z0-9_]+$/.test(error.code || error.message || '') ? error.code || error.message : 'HANDOFF_FAILED';
  process.stderr.write(`[aib-handoff] ${reason}\n`);
  process.exitCode = 1;
});

