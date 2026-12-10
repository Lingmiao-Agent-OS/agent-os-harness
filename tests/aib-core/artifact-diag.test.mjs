import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const skill = fileURLToPath(new URL('../../plugins/lingmiao-ai-bridge/skills/artifact-diag/', import.meta.url));
const upstream = join(skill, 'upstream', 'diagram-design');
const python = process.env.AIB_PYTHON || 'python3';
const available = spawnSync(python, ['--version'], {encoding:'utf8'}).status === 0;
function run(script, file) {
  const result = spawnSync(python, [join(upstream, 'scripts', script), file], {encoding:'utf8', timeout:20000});
  assert.ifError(result.error);
  return result;
}
test('artifact-diag installed references exist', () => {
  for (const name of ['architecture','er','flowchart','layers','nested','pyramid','quadrant','sequence','state','swimlane','timeline','tree','venn']) {
    assert.ok(existsSync(join(skill, 'references', 'type-'+name+'.md')), name);
  }
  assert.ok(existsSync(join(upstream,'LICENSE')));
});
test('artifact-diag executable static validators accept pinned architecture and reject defects', {skip: !available && !process.env.CI ? 'Python 3 not installed' : false}, () => {
  assert.ok(available, 'CI must provide Python 3');
  const scratch = mkdtempSync(join(tmpdir(), 'aib-diag-'));
  try {
    const good = join(upstream,'assets','example-architecture.html');
    const source = readFileSync(good,'utf8');
    for (const script of ['self_check.py','verify_geometry.py']) {
      const result = run(script, good);
      assert.equal(result.status, 0, result.stdout+result.stderr);
    }
    const candidate = join(scratch,'candidate.html');
    writeFileSync(candidate, source.replace('</html>',''));
    let result = run('self_check.py', candidate);
    assert.equal(result.status,1,result.stdout+result.stderr);
    assert.match(result.stdout,/does not end with/);
    writeFileSync(candidate, source.replace('<body>','<body onload="alert(1)">'));
    result = run('self_check.py', candidate);
    assert.equal(result.status,1,result.stdout+result.stderr);
    assert.match(result.stdout,/executable attribute/);
    writeFileSync(candidate, '<!DOCTYPE html><html><body><svg viewBox="0 0 400 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t-title t-desc"><title id="t-title">T</title><desc id="t-desc">T.</desc><rect x="240" y="80" width="48" height="12" fill="#fff"/><rect x="100" y="60" width="160" height="64" fill="#eee"/></svg></body></html>');
    result = run('verify_geometry.py', candidate);
    assert.equal(result.status,1,result.stdout+result.stderr);
    assert.match(result.stdout,/clipped by node/);
  } finally { rmSync(scratch,{recursive:true,force:true}); }
});
