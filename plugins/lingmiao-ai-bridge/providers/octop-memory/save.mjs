import fs from 'node:fs';
import { loadConfig, saveMemory } from './client.mjs';

function arg(name, fallback = '') {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] || fallback : fallback;
}
const contentArg = arg('--content');
const content = contentArg || fs.readFileSync(0, 'utf8').trim();
if (!content) {
  console.error(JSON.stringify({ status: 'error', error: 'content is required' }));
  process.exit(2);
}
const result = await saveMemory(loadConfig(arg('--cwd', process.cwd())), {
  content,
  kind: arg('--kind', 'Decision'),
  title: arg('--title', ''),
  evidence: arg('--evidence', ''),
  source: 'explicit-command',
  sessionId: arg('--session-id', ''),
});
console.log(JSON.stringify({ status: result.status, error: result.error || undefined }));
process.exit(result.status === 'ok' ? 0 : 1);
