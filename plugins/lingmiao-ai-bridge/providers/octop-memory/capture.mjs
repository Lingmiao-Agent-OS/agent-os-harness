import fs from 'node:fs';
import { loadConfig, isConfigured, projectContext, appendLog, captureEvents, sessionCursor, saveSessionCursor } from './client.mjs';
import { detectSource, parseTranscript } from './transcript.mjs';

function readInput() {
  try {
    const raw = fs.readFileSync(0, 'utf8');
    return raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

const payload = readInput();
const cwd = payload.cwd || payload.working_directory || payload.workspace_root || process.cwd();
const config = loadConfig(cwd);
if (!isConfigured(config)) process.exit(0);
const source = payload.source || process.env.OCTOP_MEMORY_HOST || detectSource(payload.transcript_path || '', '');
const transcriptPath = payload.transcript_path || payload.transcriptPath || payload.rollout_path || '';
const sessionId = String(payload.session_id || payload.sessionId || 'unknown');
if (!transcriptPath) {
  appendLog(config, `capture skipped source=${source} reason=no-transcript-path`);
  process.exit(0);
}

let buffer;
try { buffer = fs.readFileSync(transcriptPath); } catch (error) {
  appendLog(config, `capture skipped source=${source} session=${sessionId} reason=read-failed`);
  process.exit(0);
}
let startOffset = sessionCursor(config, sessionId, transcriptPath);
if (startOffset > buffer.length || (startOffset > 0 && buffer[startOffset - 1] !== 0x0a)) startOffset = 0;
let parsed = parseTranscript(buffer, { source, startOffset, sessionId });
if (!parsed.events.length && buffer.length > startOffset) {
  await sleep(Number(process.env.OCTOP_MEMORY_CAPTURE_DELAY_MS || 250));
  try { buffer = fs.readFileSync(transcriptPath); } catch { /* keep first read */ }
  parsed = parseTranscript(buffer, { source, startOffset, sessionId });
}
for (const event of parsed.events) {
  event.payload = { ...event.payload, branch: projectContext(cwd).branch };
}
const result = await captureEvents(config, parsed.events);
if (result.status === 'ok' || result.status === 'queued') saveSessionCursor(config, sessionId, transcriptPath, parsed.nextOffset);
appendLog(config, `capture source=${source} session=${sessionId} parsed=${parsed.events.length} accepted=${result.accepted} queued=${result.queued} status=${result.status}${result.error ? ` error=${result.error}` : ''}`);
process.exit(0);
