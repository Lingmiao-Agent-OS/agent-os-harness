import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { resolveProjectRoot } from '../../scripts/lib/project-storage.mjs';

const canonicalEvents = ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PreCompact', 'Stop', 'SessionEnd'];
export const HOST_EVENTS = Object.freeze({
  claude: Object.fromEntries(canonicalEvents.map(event => [event, event])),
  codex: Object.fromEntries(canonicalEvents.map(event => [event, event])),
  cursor: {
    sessionStart: 'SessionStart', beforeSubmitPrompt: 'UserPromptSubmit',
    preToolUse: 'PreToolUse', preCompact: 'PreCompact', stop: 'Stop', sessionEnd: 'SessionEnd',
  },
});

const object = value => value && typeof value === 'object' && !Array.isArray(value);
const string = value => typeof value === 'string' ? value : '';

export function hostFrom({ argv = [], env = process.env, payload = {} } = {}) {
  const explicit = argv.find(arg => arg.startsWith('--host='))?.slice(7)
    || (argv.includes('--host') ? argv[argv.indexOf('--host') + 1] : '')
    || env.AIB_HOST;
  const host = explicit || (payload.cursor_version || env.CURSOR_PLUGIN_ROOT ? 'cursor' : 'claude');
  if (!Object.hasOwn(HOST_EVENTS, host)) throw new Error(`Unsupported AIB host: ${host}`);
  return host;
}

function workingDirectory(payload, env, cwd) {
  if (string(payload.cwd)) return path.resolve(cwd, payload.cwd);
  const roots = Array.isArray(payload.workspace_roots)
    ? payload.workspace_roots.filter(root => typeof root === 'string' && path.isAbsolute(root)) : [];
  if (roots.length === 1) return path.resolve(roots[0]);
  if (roots.length > 1 && !env.AIB_PROJECT_ROOT && !roots.some(root => cwd === root || cwd.startsWith(root + path.sep))) {
    throw new Error('Cursor multi-root event has no unambiguous working directory');
  }
  return path.resolve(cwd);
}

export function normalizeHookPayload(payload, { host = 'claude', env = process.env, cwd = process.cwd() } = {}) {
  if (!object(payload)) throw new Error('Hook input must be a JSON object');
  if (!HOST_EVENTS[host]) throw new Error(`Unsupported AIB host: ${host}`);
  const sourceEvent = string(payload.hook_event_name || payload.event || payload.type || env.AIB_HOOK_EVENT);
  const event = HOST_EVENTS[host][sourceEvent] || null;
  const rawSid = string(payload.session_id || payload.sessionId || payload.conversation_id || env.AIB_SESSION_ID)
    || `unknown-${crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 16)}`;
  let toolInput = payload.tool_input;
  if (typeof toolInput === 'string') {
    try { toolInput = JSON.parse(toolInput); } catch { toolInput = {}; }
  }
  const eventCwd = workingDirectory(payload, env, cwd);
  return {
    host, sourceEvent, event,
    cwd: eventCwd,
    root: resolveProjectRoot({ cwd, root: eventCwd, env }),
    sessionId: rawSid.replace(/[^A-Za-z0-9._-]/g, '_').slice(0, 120),
    prompt: string(payload.prompt || payload.user_prompt || payload.content),
    toolName: string(payload.tool_name || payload.tool),
    toolInput: object(toolInput) ? toolInput : {},
  };
}

/** Native wire responses only. Observation hooks must never manufacture a new turn. */
export function serializeHookOutput(event, { context = '', deny = '' } = {}) {
  if (!event.event) return '';
  if (event.host === 'cursor') {
    if (event.event === 'PreToolUse') {
      return JSON.stringify(deny
        ? { permission: 'deny', user_message: deny, agent_message: deny }
        : { permission: 'allow' });
    }
    if (event.event === 'SessionStart') return context ? JSON.stringify({ additional_context: context }) : '';
    if (event.event === 'UserPromptSubmit') return deny
      ? JSON.stringify({ continue: false, user_message: deny })
      : JSON.stringify({ continue: true });
    // preCompact/sessionEnd are observations; stop.followup_message would run another turn.
    return '';
  }
  if (deny && event.event === 'PreToolUse') {
    return JSON.stringify({ hookSpecificOutput: {
      hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: deny,
    } });
  }
  if (deny && event.event === 'UserPromptSubmit') {
    return JSON.stringify({ decision: 'block', reason: deny });
  }
  if (!context) return '';
  if (['SessionStart', 'UserPromptSubmit', 'PreToolUse'].includes(event.event)) {
    return JSON.stringify({ hookSpecificOutput: { hookEventName: event.event, additionalContext: context } });
  }
  if (event.event === 'PreCompact' && event.host === 'claude') return context.slice(0, 10000);
  if (event.event === 'PreCompact' || event.event === 'Stop') return JSON.stringify({ systemMessage: context });
  return '';
}

/** File paths explicitly named by native edit tools, including Codex apply_patch. */
export function writeTargets(event) {
  if (event.event !== 'PreToolUse') return [];
  const input = event.toolInput;
  if (event.toolName === 'apply_patch') {
    const patch = string(input.command || input.patch || input.input);
    return [...patch.matchAll(/^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+)$/gm)]
      .map(match => match[1].replace(/\r$/, ''));
  }
  if (!['Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'Delete'].includes(event.toolName)) return [];
  const targets = [input.file_path, input.path, input.file, input.target_file, input.filePath, input.notebook_path];
  if (Array.isArray(input.edits)) {
    for (const edit of input.edits) if (object(edit)) targets.push(edit.file_path, edit.path);
  }
  return targets.filter(value => typeof value === 'string' && value.length > 0);
}

/** Resolve existing ancestors too, so a symlinked parent cannot bypass a path check. */
export function canonicalPath(file, cwd = process.cwd()) {
  let current = path.resolve(cwd, file);
  const suffix = [];
  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    suffix.unshift(path.basename(current));
    current = parent;
  }
  try { current = fs.realpathSync(current); } catch { /* The unresolved path remains comparable. */ }
  return path.join(current, ...suffix);
}
