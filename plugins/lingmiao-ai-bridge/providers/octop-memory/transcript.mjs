import crypto from 'node:crypto';

function hash(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 24);
}

function textFrom(value) {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(textFrom).filter(Boolean).join('\n');
  if (!value || typeof value !== 'object') return '';
  if (typeof value.text === 'string') return value.text;
  if (typeof value.value === 'string') return value.value;
  for (const key of ['content', 'message', 'output', 'input', 'parts']) {
    if (value[key] !== undefined) {
      const text = textFrom(value[key]);
      if (text.trim()) return text;
    }
  }
  return '';
}

function timestamp(record) {
  const value = record.timestamp || record.created_at || record.createdAt || record.time || record.ts;
  if (!value) return new Date().toISOString();
  if (typeof value === 'number') return new Date(value < 10_000_000_000 ? value * 1000 : value).toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? new Date().toISOString() : parsed.toISOString();
}

function eventFrom(role, content, record, source, lineStart, lineEnd, sequence) {
  const body = textFrom(content).trim();
  if (!body) return null;
  const eventType = role === 'user' ? 'user_message' : 'assistant_message';
  const explicitId = record.event_id || record.id || record.uuid || record.message_id || record.item_id || '';
  const eventId = `${source}:${explicitId || `line-${lineStart}-${hash(body)}`}:${eventType}`;
  return {
    event_id: eventId,
    event_type: eventType,
    content: body,
    occurred_at: timestamp(record),
    source,
    offset: lineStart,
    sequence,
    payload: {
      role,
      sidechain: Boolean(record.isSidechain || record.sidechain || record.is_sidechain),
    },
  };
}

function claudeRecord(record, source, lineStart, lineEnd, sequence) {
  const role = record.type === 'user' ? 'user' : record.type === 'assistant' ? 'assistant' : '';
  if (!role) return null;
  const message = record.message || record;
  const content = message.content ?? record.content ?? message.text;
  const event = eventFrom(role, content, record, source, lineStart, lineEnd, sequence);
  if (!event) return null;
  if (Array.isArray(content) && content.some((item) => item?.type === 'tool_result')) event.event_type = 'tool_result';
  if (Array.isArray(content) && content.some((item) => item?.type === 'tool_use')) event.event_type = 'tool_call';
  return event;
}

function codexRecord(record, source, lineStart, lineEnd, sequence) {
  const payload = record.payload || record;
  const payloadType = String(payload.type || record.type || '');
  let role = payload.role || record.role || '';
  if (payloadType === 'user_message' || payloadType === 'user_prompt') role = 'user';
  if (payloadType === 'assistant_message' || payloadType === 'agent_message') role = 'assistant';
  if (payloadType === 'message' && !role) role = payload.role || '';
  if (!['user', 'assistant'].includes(role)) return null;
  const content = payload.content ?? payload.message ?? payload.text ?? record.content ?? record.message;
  const event = eventFrom(role, content, { ...record, ...payload }, source, lineStart, lineEnd, sequence);
  if (!event) return null;
  if (payloadType.includes('tool') || payloadType === 'function_call' || payloadType === 'function_call_output') {
    event.event_type = payloadType.includes('output') ? 'tool_result' : 'tool_call';
  }
  return event;
}

function splitComplete(buffer, startOffset) {
  const slice = buffer.subarray(startOffset);
  const lines = [];
  let lineStart = 0;
  for (let index = 0; index < slice.length; index += 1) {
    if (slice[index] !== 0x0a) continue;
    const lineEnd = index + 1;
    lines.push({
      bytes: slice.subarray(lineStart, index),
      start: startOffset + lineStart,
      end: startOffset + lineEnd,
    });
    lineStart = lineEnd;
  }
  return { lines, nextOffset: startOffset + lineStart };
}

export function parseTranscript(buffer, { source, startOffset = 0, sessionId = '' } = {}) {
  const parser = source === 'codex' ? codexRecord : claudeRecord;
  const { lines, nextOffset } = splitComplete(buffer, Math.max(0, startOffset));
  const events = [];
  let sequence = 0;
  let malformed = 0;
  for (const line of lines) {
    const raw = line.bytes.toString('utf8').trim();
    if (!raw) continue;
    let record;
    try { record = JSON.parse(raw); } catch { malformed += 1; continue; }
    const event = parser(record, source, line.start, line.end, sequence);
    sequence += 1;
    if (!event) continue;
    event.session_id = sessionId;
    events.push(event);
  }
  return {
    events,
    nextOffset,
    partialBytes: buffer.length - nextOffset,
    malformed,
    parser: source === 'codex' ? 'codex-jsonl' : 'claude-code-jsonl',
  };
}

export function detectSource(filePath, hint = '') {
  if (hint) return hint;
  return /(?:^|[\\/])(?:\.codex|rollout-)/i.test(filePath) ? 'codex' : 'claude-code';
}

export { textFrom };
