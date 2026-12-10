import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const skill = fs.readFileSync(path.join(plugin, 'skills/dev-discover/SKILL.md'), 'utf8');
const sourceRecord = fs.readFileSync(path.join(plugin, 'skills/dev-discover/source-record.md'), 'utf8');

test('dev-discover exposes resumable research modes and evidence firewall', () => {
  for (const mode of ['draft', 'process', 'run', 'codebase', 'refresh', 'deepen']) {
    assert.match(skill, new RegExp('`' + mode + '`'));
  }
  assert.match(skill, /\.aib-runtime\/discovery\/<slug>\/<run-id>\//);
  assert.match(skill, /sources\//);
  assert.match(skill, /digests\//);
  assert.match(skill, /claims\.jsonl/);
  assert.match(skill, /status\.json/);
  assert.match(skill, /研究防火墙/);
  assert.match(skill, /没有可追溯来源/);
  assert.match(skill, /BLOCKED/);
  assert.match(skill, /不能把整份原文塞入主上下文/);
});

test('dev-discover source record records restored upstream research capability', () => {
  assert.match(sourceRecord, /Deep Recon 的 Draft、Process、Run、Codebase/);
  assert.match(sourceRecord, /research capability restoration/);
  assert.match(sourceRecord, /immutable source snapshots/);
  assert.match(skill, /claims\.jsonl/);
});
