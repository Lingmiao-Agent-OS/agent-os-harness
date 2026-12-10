#!/usr/bin/env node
'use strict';

// Optional maintenance audit. Never mutate discovered skills from a Hook.
const fs = require('node:fs');
const path = require('node:path');
const { scanSkills } = require('./lib/skill-scanner.js');
const { parseFrontmatter } = require('./lib/frontmatter-parser.js');

async function main() {
  let event = {};
  const direct = process.argv.includes('--check');
  if (!direct) {
    let raw = '';
    for await (const chunk of process.stdin) raw += chunk;
    try { event = JSON.parse(raw); } catch { return; }
    const input = event.tool_input || {};
    const name = String(input.skill || input.skill_name || input.name || '').split(':').pop();
    if (event.tool_name !== 'Skill' || (!name.startsWith('sync-') && name !== 'bump-release')) return;
  }
  const pluginRoot = path.resolve(process.env.CLAUDE_PLUGIN_ROOT || process.env.AIB_PLUGIN_ROOT || path.join(__dirname, '../..'));
  const projectRoot = path.resolve(process.env.AIB_PROJECT_ROOT || event.cwd || process.cwd());
  const registry = JSON.parse(fs.readFileSync(path.join(pluginRoot, 'config/aib-routes.json'), 'utf8'));
  const native = new Set(['go', ...registry.routes.map(route => route.name)]);
  const findings = [];
  const roots = [path.join(pluginRoot, 'skills'), path.join(projectRoot, '.claude/skills')];
  let scanned = 0;
  for (const skill of scanSkills(roots)) {
    // Do not follow a SKILL.md symlink outside the selected skill directory.
    const expected = path.resolve(skill.path);
    if (fs.realpathSync(expected) !== expected) {
      findings.push({ name: skill.name, status: 'WARN', reason: 'symlink skipped' });
      continue;
    }
    scanned++;
    const parsed = parseFrontmatter(fs.readFileSync(skill.path, 'utf8'));
    if (!parsed || !parsed.frontmatter.name || !parsed.frontmatter.description) {
      findings.push({ name: skill.name, status: 'FAIL', reason: 'missing Skill frontmatter' });
    } else if (native.has(skill.name) && parsed.frontmatter['disable-model-invocation'] === 'true') {
      findings.push({ name: skill.name, status: 'FAIL', reason: 'registered native Skill is disabled' });
    } else if (!native.has(skill.name)) {
      findings.push({ name: skill.name, status: 'WARN', reason: 'not in native route registry; left unchanged' });
    }
  }
  const status = findings.some(item => item.status === 'FAIL') ? 'FAIL' : findings.length ? 'WARN' : 'PASS';
  const report = { status, readOnly: true, scanned, registered: native.size, modified: [], findings };
  if (direct) {
    process.stdout.write(JSON.stringify(report) + '\n');
    process.exitCode = status === 'FAIL' ? 1 : 0;
  } else {
    process.stderr.write('[skill-metadata-guard] ' + JSON.stringify(report) + '\n');
  }
}

main().catch(error => {
  process.stderr.write('[skill-metadata-guard] ' + error.message + '\n');
  if (process.argv.includes('--check')) process.exitCode = 1;
});
