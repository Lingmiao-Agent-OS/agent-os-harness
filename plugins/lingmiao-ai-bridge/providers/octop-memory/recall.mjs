import fs from 'node:fs';
import { loadConfig, isConfigured, recallMemory, appendLog } from './client.mjs';

function input() {
  try {
    const raw = fs.readFileSync(0, 'utf8');
    return raw.trim() ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function format(hits) {
  const lines = ['[octop memory search]'];
  for (const hit of hits) {
    const source = hit.source ? ` · ${hit.source}` : '';
    const when = hit.occurred_at ? ` @ ${String(hit.occurred_at).slice(0, 19)}` : '';
    lines.push(`- ${hit.snippet}${source}${when}`);
  }
  lines.push('仅把相关内容作为背景。需要原始证据时使用 memory_get(locator=…)。');
  return lines.join('\n');
}

const payload = input();
const cwd = payload.cwd || payload.working_directory || process.cwd();
const config = loadConfig(cwd);
const prompt = String(payload.prompt || payload.user_prompt || payload.input || '').trim();
if (!prompt || !isConfigured(config)) process.exit(0);
try {
  const result = await Promise.race([
    recallMemory(config, prompt, { maxResults: Number(process.env.OCTOP_MEMORY_RECALL_MAX_RESULTS || 5) }),
    new Promise((resolve) => setTimeout(() => resolve({ status: 'timeout', hits: [], error: 'recall timeout' }), config.timeoutMs + 100)),
  ]);
  appendLog(config, `recall status=${result.status} hits=${result.hits?.length || 0}${result.error ? ` error=${result.error}` : ''}`);
  if (!result.hits?.length) process.exit(0);
  const host = process.argv.includes('--host=codex') || process.argv.includes('--codex') ? 'codex' : 'claude-code';
  const block = format(result.hits);
  if (host === 'codex') {
    process.stdout.write(`${JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: block } })}\n`);
  } else {
    process.stdout.write(`${block}\n`);
  }
} catch (error) {
  appendLog(config, `recall exception=${error?.message || error}`);
}
process.exit(0);
