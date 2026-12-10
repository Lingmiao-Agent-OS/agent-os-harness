#!/usr/bin/env node
/** Independent Playwright CLI evidence capture for artifact-diag HTML. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { inspectBrowser } from '../../../providers/browser/browser.mjs';
import { resolveProjectRoot, runtimePath } from '../../../scripts/lib/project-storage.mjs';
import { validateEvidenceRecord } from '../../../contracts/evidence/validate-evidence.mjs';

export const DEFAULT_VIEWPORTS = [{ id: 'desktop', width: 1440, height: 900 }];
const REVISION = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/;
const SAFE_ID = /^[a-z0-9][a-z0-9._-]*$/i;
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
function fail(code, details = {}) { return Object.assign(new Error(code), { code, ...details }); }

export function parseViewportList(value) {
  if (value === undefined || value === null || value === '') return DEFAULT_VIEWPORTS.map(item => ({ ...item }));
  if (Array.isArray(value) && value.length && value.every(item => item && typeof item === 'object' && !Array.isArray(item))) {
    const result = value.map(item => ({ id: String(item.id), width: Number(item.width), height: Number(item.height) }));
    if (result.some(item => !SAFE_ID.test(item.id) || !Number.isSafeInteger(item.width) || !Number.isSafeInteger(item.height) || item.width < 240 || item.height < 320)) throw fail('INVALID_VIEWPORTS');
    if (new Set(result.map(item => item.id)).size !== result.length) throw fail('DUPLICATE_VIEWPORT_ID');
    return result;
  }
  const entries = Array.isArray(value) ? value.flatMap(item => String(item).split(',')) : String(value).split(',');
  const list = entries.map(item => item.trim()).filter(Boolean);
  if (!list.length) throw fail('VIEWPORTS_EMPTY');
  const result = list.map((entry, index) => {
    const match = entry.match(/^(?:(?<id>[a-z0-9][a-z0-9-]*)=)?(?<width>\d+)x(?<height>\d+)$/i);
    if (!match) throw fail('INVALID_VIEWPORTS');
    const width = Number(match.groups.width), height = Number(match.groups.height);
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 240 || height < 320) throw fail('INVALID_VIEWPORTS');
    const id = match.groups.id || `viewport-${index + 1}`;
    if (!SAFE_ID.test(id)) throw fail('INVALID_VIEWPORT_ID');
    return { id, width, height };
  });
  if (new Set(result.map(item => item.id)).size !== result.length) throw fail('DUPLICATE_VIEWPORT_ID');
  return result;
}

function isWithin(parent, child) {
  const base = path.resolve(parent), target = path.resolve(child);
  return target === base || target.startsWith(`${base}${path.sep}`);
}

function assertNoSymlink(file) {
  const absolute = path.resolve(file), parts = absolute.split(path.sep);
  let current = parts[0] || path.sep;
  for (const part of parts.slice(parts[0] === '' ? 1 : 0)) {
    current = path.join(current, part);
    try { if (fs.lstatSync(current).isSymbolicLink()) throw fail('UNSAFE_SYMLINK_PATH'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
}

function safeRuntimeOutput(root, outDir, runId) {
  const base = runtimePath(root);
  if (!outDir) return runtimePath(root, 'evidence', runId);
  const absolute = path.resolve(outDir), relative = path.relative(base, absolute);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw fail('UNSAFE_OUTPUT_PATH');
  assertNoSymlink(base);
  return runtimePath(root, ...relative.split(path.sep));
}

function newRunId() {
  const stamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
  return `artifact-diag-visual-${stamp}-${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
}

function writeText(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, value, { mode: 0o600 });
}
function writeJSON(file, value) { writeText(file, `${JSON.stringify(value, null, 2)}\n`); }
function relativeArtifact(output, file) { return path.relative(output, file).split(path.sep).join('/'); }

function ensureCandidate(candidate, root) {
  if (!nonempty(candidate)) throw fail('HTML_REQUIRED');
  const absolute = path.resolve(candidate);
  assertNoSymlink(absolute);
  let stat; try { stat = fs.statSync(absolute); } catch { throw fail('HTML_NOT_FOUND'); }
  if (!stat.isFile()) throw fail('HTML_NOT_FILE');
  const real = fs.realpathSync(absolute);
  if (real !== absolute || !isWithin(root, real)) throw fail('HTML_OUTSIDE_PROJECT');
  return { path: real, url: pathToFileURL(real).href };
}

function browserRunner(inspection, env) {
  if (inspection.cli) return [inspection.cli];
  return [env.AIB_NPX || 'npx', '--no-install', 'playwright', 'cli'];
}

function clip(value, limit = 1200) {
  const text = String(value || '');
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

function runCommand({ runner, args, cwd, env, timeout }) {
  const started = Date.now();
  const result = spawnSync(runner[0], [...runner.slice(1), ...args], {
    cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout, windowsHide: true, shell: false,
  });
  const timedOut = result.error?.code === 'ETIMEDOUT';
  return {
    args,
    command: [runner[0], ...runner.slice(1), ...args].join(' '),
    exitCode: timedOut ? null : (Number.isInteger(result.status) ? result.status : null),
    timedOut,
    signal: result.signal || null,
    stdout: clip(result.stdout), stderr: clip(result.stderr), error: result.error?.code || null,
    durationMs: Date.now() - started,
  };
}

function capabilityBlocked(command) {
  return command.exitCode === 127 || /unknown\s+(?:command|option)|unrecognized|unsupported|not implemented/i.test(`${command.stdout}\n${command.stderr}`);
}

function baseRecord({ candidate, commandOrUrl, status, observedAt, artifacts, required = true, reason, owner, next, observation, ...extra }) {
  const record = {
    evidenceId: `EV-ARTIFACT-DIAG-VISUAL-${observedAt.replace(/[^0-9]/g, '')}`,
    kind: 'visual', phase: 'browser', commandOrUrl, status, observedAt, sourceRevision: candidate,
    required, artifacts, ...extra,
  };
  if (reason) record.reason = reason;
  if (owner) record.owner = owner;
  if (next) record.next = next;
  if (observation) record.observation = observation;
  return record;
}

function reportMarkdown(record, inspection, candidate, output, commands = []) {
  const lines = [
    '# artifact-diag visual evidence', '', `- Status: ${record.status}`, `- Candidate: ${candidate}`,
    `- HTML: ${record.candidatePath?.path || 'unknown'}`, `- Observed: ${record.observedAt}`,
    `- Session: ${record.session || 'none'}`, `- Host verification: ${inspection?.status || 'NOT_RUN'}`, '',
    '## Viewports', '', '| Viewport | Size | Screenshot | Snapshot |', '| --- | ---: | --- | --- |',
    ...(record.viewport || []).map(item => `| ${item.id} | ${item.width}×${item.height} | ${item.screenshot || ''} | ${item.snapshot || ''} |`), '',
    '## Evidence boundary', '',
    '- This record proves the named Playwright CLI capture flow and retained artifacts.',
    '- It does not replace Archify structure/geometry validation, source-fidelity review, or human visual approval.',
    '- A missing CLI/Chromium remains BLOCKED and does not trigger an implicit installation.', '', '## Commands', '',
    ...commands.map(item => `- \`${item.command}\` → ${item.timedOut ? 'timeout' : item.exitCode}`), '',
  ];
  writeText(path.join(output, 'verification-report.md'), lines.join('\n'));
}

function validateRecord(record, candidate) {
  const errors = validateEvidenceRecord(record, { candidate });
  if (errors.length) throw fail('INVALID_VISUAL_EVIDENCE', { errors });
}

export async function runVisualEvidence({
  candidate, html, root, outDir, viewports = DEFAULT_VIEWPORTS, timeout = 30_000,
  env = process.env, run = true, observation = '',
} = {}) {
  if (!REVISION.test(candidate || '')) throw fail('CANDIDATE_SHA_REQUIRED');
  const projectRoot = resolveProjectRoot({ root, env });
  const target = ensureCandidate(html, projectRoot);
  const normalized = parseViewportList(viewports), id = newRunId();
  const output = safeRuntimeOutput(projectRoot, outDir, id), artifactsDir = path.join(output, 'artifacts');
  fs.mkdirSync(artifactsDir, { recursive: true, mode: 0o700 });
  const observedAt = new Date().toISOString(), preflightFile = path.join(artifactsDir, 'visual-preflight.json'), commandFile = path.join(artifactsDir, 'commands.json');
  let inspection = null, commands = [];

  if (!run) {
    const record = baseRecord({ candidate, commandOrUrl: 'artifact-diag visual capture (not executed)', status: 'NOT_RUN', observedAt,
      artifacts: [], required: false, reason: 'No browser flow was selected for this candidate.', owner: 'artifact-diag',
      next: 'Select a target and viewport, then rerun artifact-diag visual evidence.', candidatePath: target, viewport: normalized,
      comparison: { method: 'not-run', baselineRevision: null } });
    validateRecord(record, candidate);
    writeJSON(path.join(output, 'evidence.json'), { evidence: [record] });
    reportMarkdown(record, inspection, candidate, output);
    return { record, output, inspection, commands };
  }

  inspection = await inspectBrowser({ context: { root: projectRoot }, env, probe: true });
  writeJSON(preflightFile, inspection);
  if (inspection.status !== 'PASS' || !inspection.ok) {
    const record = baseRecord({ candidate, commandOrUrl: `playwright-cli open ${target.url}`, status: 'BLOCKED', observedAt,
      artifacts: [relativeArtifact(output, preflightFile)],
      reason: `${inspection.reason || 'Playwright browser preflight did not pass.'} Repair: ${inspection.fix || inspection.installPlan?.primary?.display || 'run Doctor browser repair.'}`,
      owner: 'dev-verify', next: inspection.fix || inspection.installPlan?.primary?.display || 'Run Doctor browser repair, then rerun this adapter.',
      observation: 'Preflight was recorded; the candidate was not opened.', candidatePath: target, viewport: normalized, browser: inspection,
      comparison: { method: 'capture-not-started', baselineRevision: null } });
    validateRecord(record, candidate);
    writeJSON(commandFile, commands); writeJSON(path.join(output, 'evidence.json'), { evidence: [record] });
    reportMarkdown(record, inspection, candidate, output, commands);
    return { record, output, inspection, commands };
  }

  const session = `aib-artifact-${id}`;
  const captureEnv = { ...env, PLAYWRIGHT_CLI_SESSION: session, PLAYWRIGHT_MCP_OUTPUT_DIR: artifactsDir,
    PLAYWRIGHT_MCP_ALLOW_UNRESTRICTED_FILE_ACCESS: '1', ...(inspection.browserPath ? { PLAYWRIGHT_MCP_EXECUTABLE_PATH: inspection.browserPath } : {}) };
  const runner = browserRunner(inspection, captureEnv), flow = [`${runner.join(' ')} open ${target.url}`];
  const command = (args, label) => { const result = runCommand({ runner, args, cwd: projectRoot, env: captureEnv, timeout }); commands.push({ label, ...result }); writeJSON(commandFile, commands); return result; };
  let failure = null, failureStatus = 'FAIL', opened = false;
  const capturedArtifacts = [relativeArtifact(output, preflightFile), relativeArtifact(output, commandFile)];
  try {
    const openedResult = command(['open', target.url], 'open');
    opened = openedResult.exitCode === 0 && !openedResult.timedOut;
    if (!opened) { failure = openedResult; failureStatus = capabilityBlocked(openedResult) ? 'BLOCKED' : 'FAIL'; }
    const captures = [];
    if (opened) {
      for (const viewport of normalized) {
        flow.push(`resize ${viewport.width} ${viewport.height}`);
        const resized = command(['resize', String(viewport.width), String(viewport.height)], `${viewport.id}:resize`);
        if (resized.exitCode !== 0 || resized.timedOut) { failure = resized; failureStatus = capabilityBlocked(resized) ? 'BLOCKED' : 'FAIL'; break; }
        const snapshotFile = path.join(artifactsDir, `${viewport.id}.snapshot.yml`);
        const snapshot = command(['snapshot', '--boxes', `--filename=${snapshotFile}`], `${viewport.id}:snapshot`);
        if (snapshot.exitCode !== 0 || snapshot.timedOut || !fs.existsSync(snapshotFile)) { failure = snapshot; failureStatus = capabilityBlocked(snapshot) ? 'BLOCKED' : 'FAIL'; break; }
        capturedArtifacts.push(relativeArtifact(output, snapshotFile));
        const screenshotFile = path.join(artifactsDir, `${viewport.id}.png`);
        const screenshot = command(['screenshot', '--full-page', `--filename=${screenshotFile}`], `${viewport.id}:screenshot`);
        if (screenshot.exitCode !== 0 || screenshot.timedOut || !fs.existsSync(screenshotFile)) { failure = screenshot; failureStatus = capabilityBlocked(screenshot) ? 'BLOCKED' : 'FAIL'; break; }
        capturedArtifacts.push(relativeArtifact(output, screenshotFile));
        const consoleFile = path.join(artifactsDir, `${viewport.id}.console.txt`), consoleResult = command(['console'], `${viewport.id}:console`);
        writeText(consoleFile, `${consoleResult.stdout}\n${consoleResult.stderr}\n`);
        capturedArtifacts.push(relativeArtifact(output, consoleFile));
        if (consoleResult.exitCode !== 0 || consoleResult.timedOut || /\[error\]|\berrors?\s*[:(]\s*[1-9]\d*/i.test(consoleResult.stdout)) { failure = consoleResult; failureStatus = capabilityBlocked(consoleResult) ? 'BLOCKED' : 'FAIL'; break; }
        const networkFile = path.join(artifactsDir, `${viewport.id}.requests.txt`), networkResult = command(['requests', '--static'], `${viewport.id}:requests`);
        writeText(networkFile, `${networkResult.stdout}\n${networkResult.stderr}\n`);
        capturedArtifacts.push(relativeArtifact(output, networkFile));
        if (networkResult.exitCode !== 0 || networkResult.timedOut) { failure = networkResult; failureStatus = capabilityBlocked(networkResult) ? 'BLOCKED' : 'FAIL'; break; }
        captures.push({ ...viewport, snapshot: relativeArtifact(output, snapshotFile), screenshot: relativeArtifact(output, screenshotFile), console: relativeArtifact(output, consoleFile), network: relativeArtifact(output, networkFile) });
      }
    }
    if (!failure && captures.length === normalized.length) {
      const artifacts = [...capturedArtifacts];
      const reviewed = nonempty(observation);
      const record = baseRecord({ candidate, commandOrUrl: flow.join(' ; '), status: reviewed ? 'PASS' : 'NOT_RUN', observedAt, artifacts,
        reason: reviewed ? undefined : 'Browser capture completed, but no semantic visual observation or baseline comparison was supplied.',
        next: reviewed ? undefined : 'Review labels, direction, spacing, clipping, crossings and responsive behavior, then rerun with --observation.',
        observation: reviewed ? observation : undefined,
        captureObservation: `Playwright CLI opened the candidate and completed the named ${captures.length}-viewport capture flow. Snapshots, screenshots, console output and network output were retained.`,
        candidatePath: target, viewport: captures, browser: inspection, session, console: { captured: true, humanReview: 'NOT_RUN' }, network: { captured: true },
        comparison: { method: 'mechanical capture; no baseline diff', baselineRevision: null }, humanVisualReview: 'NOT_RUN' });
      validateRecord(record, candidate); writeJSON(path.join(output, 'evidence.json'), { evidence: [record] }); reportMarkdown(record, inspection, candidate, output, commands);
      return { record, output, inspection, commands };
    }
  } finally { if (opened) command(['close'], 'close'); }
  const record = baseRecord({ candidate, commandOrUrl: flow.join(' ; '), status: failureStatus, observedAt,
    artifacts: capturedArtifacts,
    reason: `${failure?.label || 'Playwright CLI command'} did not complete the capture flow.${failure?.error ? ` ${failure.error}.` : ''}`,
    owner: failureStatus === 'BLOCKED' ? 'dev-verify' : 'artifact-diag', next: failureStatus === 'BLOCKED' ? 'Check the installed Playwright CLI command surface, then rerun.' : 'Repair the failing browser flow and rerun the visual evidence capture.',
    observation: `The browser flow was attempted and stopped after ${failure?.command || 'an unknown command'}. See retained command output.`, exitCode: failure?.exitCode, timedOut: Boolean(failure?.timedOut), signal: failure?.signal || null,
    candidatePath: target, viewport: normalized, browser: inspection, session, comparison: { method: 'capture-failed', baselineRevision: null } });
  validateRecord(record, candidate); writeJSON(path.join(output, 'evidence.json'), { evidence: [record] }); reportMarkdown(record, inspection, candidate, output, commands);
  return { record, output, inspection, commands };
}

function usage() { return `artifact-diag visual evidence\nUsage:\n  node skills/artifact-diag/runtime/artifact-diag-visual.mjs --html <candidate.html> --candidate <full-sha> [options]\n\nOptions:\n  --root <directory>          Project root (default current project)\n  --out <runtime directory>   Directory below .aib-runtime/evidence\n  --viewport <list>           e.g. mobile=390x844,desktop=1440x900\n  --timeout <milliseconds>    Per-command timeout (default 30000)\n  --no-run                    Record NOT_RUN without opening a browser\n  --json                      Print the evidence record\n`; }

export async function main(argv = process.argv.slice(2)) {
  const options = { viewport: [] };
  for (let index = 0; index < argv.length; index++) {
    const key = argv[index];
    if (key === '--help') { console.log(usage()); return 0; }
    if (key === '--no-run') { options.noRun = true; continue; }
    if (key === '--json') { options.json = true; continue; }
    if (!['--html', '--candidate', '--root', '--out', '--viewport', '--timeout', '--observation'].includes(key) || !argv[index + 1] || argv[index + 1].startsWith('--')) throw fail('INVALID_ARGUMENTS');
    if (key === '--viewport') options.viewport.push(argv[++index]); else options[key] = argv[++index];
  }
  if (!options['--html'] || !options['--candidate']) throw fail('HTML_AND_CANDIDATE_REQUIRED');
  const timeout = Number(options['--timeout'] || 30000);
  if (!Number.isSafeInteger(timeout) || timeout < 1000) throw fail('INVALID_TIMEOUT');
  const result = await runVisualEvidence({ html: options['--html'], candidate: options['--candidate'], root: options['--root'], outDir: options['--out'], viewports: options.viewport.length ? options.viewport : DEFAULT_VIEWPORTS, timeout, run: !options.noRun, observation: options['--observation'] || '' });
  if (options.json) console.log(JSON.stringify(result.record, null, 2));
  return result.record.status === 'PASS' ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode = await main(); }
  catch (error) { console.log(JSON.stringify({ status: 'BLOCKED', errors: [error.code || error.message || 'INVALID_ARGUMENTS'] })); process.exitCode = 1; }
}
