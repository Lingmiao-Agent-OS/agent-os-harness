import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { dispositions, validateUpstreamCapabilities } from '../../plugins/lingmiao-ai-bridge/scripts/validate-upstream-capabilities.mjs';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
function fixture(t) {
  const repositoryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-capabilities-'));
  t.after(() => fs.rmSync(repositoryRoot, { recursive: true, force: true }));
  const root = path.join(repositoryRoot, 'plugins/aib');
  for (const dir of ['config', 'skills/dev-example', 'scripts']) fs.mkdirSync(path.join(root, dir), { recursive: true });
  fs.mkdirSync(path.join(repositoryRoot, 'tests/aib-core'), { recursive: true });
  const revision = 'a'.repeat(40);
  const source = { id: 'source-example', repository: 'upstream/example', revision, path: 'skills/example/SKILL.md', blobSha: 'b'.repeat(40), readAt: '2026-11-22', url: 'https://github.com/upstream/example/blob/' + revision + '/skills/example/SKILL.md' };
  const capability = { id: 'recover', title: 'Recover a bounded operation', sourceRefs: [source.id], disposition: 'adapted', rationale: 'Use the existing AIB worktree runtime.', implementationKind: 'runtime', implementations: [{ path: 'scripts/recover.mjs', anchor: 'export function recover' }], tests: [{ path: 'tests/aib-core/recover.test.mjs', anchor: 'recovers after interruption', kind: 'behavior' }], gap: '', priority: 'none', hostVerification: 'NOT_RUN' };
  const registry = { version: '2.0', policy: { dispositions }, audit: { baseRevision: 'c'.repeat(40) }, sources: [source], skills: [{ skill: 'dev-example', sources: [source.id], capabilities: [capability] }] };
  fs.writeFileSync(path.join(root, 'config/aib-routes.json'), JSON.stringify({ routes: [{ name: 'dev-example' }] }));
  fs.writeFileSync(path.join(root, 'skills/dev-example/SKILL.md'), '# Example workflow');
  fs.writeFileSync(path.join(root, 'skills/dev-example/source-record.md'), source.repository + ' ' + revision + ' ' + source.path + '\n<!-- aib-capability-ids: ["recover"] -->\n<!-- aib-source-ids: ["source-example"] -->');
  fs.writeFileSync(path.join(root, 'scripts/recover.mjs'), 'export function recover() {}');
  fs.writeFileSync(path.join(repositoryRoot, 'tests/aib-core/recover.test.mjs'), "test('recovers after interruption', () => {});");
  const run = () => { fs.writeFileSync(path.join(root, 'config/upstream-capabilities.json'), JSON.stringify(registry)); return validateUpstreamCapabilities(root); };
  return { root, repositoryRoot, registry, capability, source, run };
}

test('upstream capability registry covers every active dev Skill with implementation and test references', () => {
  const result = validateUpstreamCapabilities(plugin, { requireTests: true });
  assert.equal(result.status, 'PASS', result.errors.join('\n'));
  assert.equal(result.skills, result.activeDevSkills);
  assert.equal(result.testsExecuted, false);
  assert.equal(result.hostVerification, 'NOT_RUN');
});

test('upstream audit reports structural evidence without certifying runtime or host execution', t => {
  const f = fixture(t); const result = f.run();
  assert.equal(result.status, 'PASS', result.errors.join('\n'));
  assert.equal(result.validationScope, 'structural-traceability');
  assert.equal(result.testReferences, 'CHECKED');
  assert.equal(result.testsExecuted, false);
  assert.equal(result.hostVerification, 'NOT_RUN');
  assert.equal(result.structuralGateReady, true);
});

test('upstream audit rejects empty coverage, duplicate capabilities and mutable disposition policy', async t => {
  for (const [name, change] of Object.entries({
    emptySources: f => { f.registry.skills[0].sources = []; },
    emptyCapabilities: f => { f.registry.skills[0].capabilities = []; },
    missingReviewedCapability: f => { f.capability.id = 'silently-replaced'; },
    duplicate: f => { f.registry.skills[0].capabilities.push({ ...f.capability }); },
    fakeDisposition: f => { f.capability.disposition = 'documented'; f.registry.policy.dispositions = [...dispositions, 'documented']; },
    unpinned: f => { f.source.revision = 'main'; },
    missingBlob: f => { delete f.source.blobSha; },
    noReason: f => { f.capability.rationale = ''; },
    hostPass: f => { f.capability.hostVerification = 'PASS'; },
  })) await t.test(name, t => { const f = fixture(t); change(f); assert.equal(f.run().status, 'FAIL'); });
});

test('upstream runtime claims require actual script files and behavioral test references', async t => {
  for (const [name, change] of Object.entries({
    headingOnly: f => { f.capability.implementations = [{ path: 'skills/dev-example/SKILL.md', anchor: '# Example' }]; },
    absentScript: f => { fs.unlinkSync(path.join(f.root, 'scripts/recover.mjs')); },
    emptyScript: f => { fs.writeFileSync(path.join(f.root, 'scripts/recover.mjs'), ''); },
    noCodeAnchor: f => { delete f.capability.implementations[0].anchor; },
    absentAnchor: f => { f.capability.implementations[0].anchor = 'not implemented'; },
    staticOnly: f => { f.capability.tests[0].kind = 'static'; },
    absentTest: f => { fs.unlinkSync(path.join(f.repositoryRoot, 'tests/aib-core/recover.test.mjs')); },
    absentTestCase: f => { f.capability.tests[0].anchor = 'unwritten behavior'; },
    traversal: f => { f.capability.implementations[0].path = '../../secret'; },
    symlink: f => { const p = path.join(f.root, 'scripts/recover.mjs'); fs.unlinkSync(p); fs.symlinkSync('/etc/passwd', p); },
  })) await t.test(name, t => { const f = fixture(t); change(f); assert.equal(f.run().status, 'FAIL'); });
});

test('upstream audit rejects source-record drift and undeclared active Skills', async t => {
  await t.test('source record must bind the exact revision', t => { const f = fixture(t); fs.writeFileSync(path.join(f.root, 'skills/dev-example/source-record.md'), 'upstream/example skills/example/SKILL.md main'); assert.equal(f.run().status, 'FAIL'); });
  await t.test('reviewed sources cannot silently disappear', t => { const f = fixture(t); const p = path.join(f.root, 'skills/dev-example/source-record.md'); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace('["source-example"]', '["source-example","source-removed"]')); const result = f.run(); assert.equal(result.status, 'FAIL'); assert.ok(result.errors.some(error => error.includes('source inventory differs'))); });
  await t.test('all active Skills need coverage', t => { const f = fixture(t); fs.mkdirSync(path.join(f.root, 'skills/dev-uncovered')); assert.equal(f.run().status, 'FAIL'); });
  await t.test('all active Skills need routes', t => { const f = fixture(t); fs.writeFileSync(path.join(f.root, 'config/aib-routes.json'), '{"routes":[]}'); assert.equal(f.run().status, 'FAIL'); });
});

test('upstream audit can validate an installed payload while explicitly leaving repository tests unrun', t => {
  const f = fixture(t); fs.rmSync(path.join(f.repositoryRoot, 'tests'), { recursive: true });
  const result = f.run(); assert.equal(result.status, 'PASS'); assert.equal(result.testReferences, 'NOT_RUN');
  assert.equal(validateUpstreamCapabilities(f.root, { requireTests: true }).status, 'FAIL');
});

test('upstream audit exposes unresolved P1 gaps as release blockers', t => {
  const f = fixture(t); f.capability.disposition = 'missing'; f.capability.gap = 'No recovery implementation'; f.capability.priority = 'P1';
  const result = f.run(); assert.equal(result.status, 'PASS'); assert.equal(result.structuralGateReady, false); assert.equal(result.blockers.length, 1);
});

test('upstream audit handles malformed data without leaking source JSON', t => {
  const f = fixture(t); fs.writeFileSync(path.join(f.root, 'config/upstream-capabilities.json'), '{"secret":"sensitive-value", broken');
  const result = validateUpstreamCapabilities(f.root); assert.equal(result.status, 'FAIL'); assert.doesNotMatch(JSON.stringify(result), /sensitive-value/);
  fs.writeFileSync(path.join(f.root, 'config/upstream-capabilities.json'), 'null');
  assert.equal(validateUpstreamCapabilities(f.root).status, 'FAIL');
});
