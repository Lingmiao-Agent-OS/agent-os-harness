import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const routes = JSON.parse(fs.readFileSync(path.join(plugin, 'config/aib-routes.json'), 'utf8'));
const go = routes.entrypoints['aib:go'];
const skill = fs.readFileSync(path.join(plugin, 'skills/go/SKILL.md'), 'utf8');
const route = name => routes.routes.find(item => item.name === name);

test('aib:go exposes a scoped status vocabulary without widening its read surface', () => {
  assert.equal(go.kind, 'router');
  assert.equal(go.does_not_execute, true);
  assert.deepEqual(go.status_file_allowlist, [
    '.aib-runtime/checkpoint.json',
    '.aib-runtime/project-context.json',
    '.aib-runtime/handoff/index.json',
  ]);
  assert.deepEqual(go.statusSignalVocabulary.allowed, [
    'checkpoint', 'task', 'bug', 'project-context', 'brownfield', 'handoff', 'docs',
    'evidence', 'review', 'release', 'feature', 'failure', 'recover', 'artifact', 'none',
  ]);
  assert.deepEqual(go.statusSignalVocabulary.runtime, {
    checkpoint: '.aib-runtime/checkpoint.json',
    projectContext: '.aib-runtime/project-context.json',
    handoff: '.aib-runtime/handoff/index.json',
  });
  assert.equal(go.statusSignalVocabulary.policy.unscoped, 'do-not-scan; require-explicit-reference-or-menu');
  assert.equal(go.statusSignalVocabulary.policy.stale, 'do-not-continue; route-to-owning-skill');
  assert.match(skill, /contract: aib-go\/v4/);
  assert.match(skill, /does not inspect arbitrary/);
  assert.match(skill, /Formal artifacts such as Features, Tasks, Bugs/);
  assert.match(skill, /never triggers a repository scan/);
});

test('continuation menu follows the recovered checkpoint phase', () => {
  const continuation = routes.menu.find(item => item.id === 'continue');
  assert.deepEqual(continuation.stateRouting, {
    build: 'dev-build',
    verify: 'dev-verify',
    review: 'dev-review',
    ship: 'dev-ship',
    unknown: 'aib:handoff',
  });
  for (const name of Object.values(continuation.stateRouting)) {
    assert.ok(route(name) || routes.entrypoints[name], name);
  }
  assert.match(skill, /follow the checkpoint phase/);
});

test('state-aware verification menu selects Verify, Review or Ship by evidence state', () => {
  const verify = routes.menu.find(item => item.id === 'verify');
  assert.deepEqual(verify.stateRouting, {
    noEvidence: 'dev-verify',
    evidenceReadyNoCurrentReview: 'dev-review',
    reviewPassOrApprovedWaived: 'dev-ship',
  });
  for (const name of Object.values(verify.stateRouting)) assert.ok(route(name), name);
  assert.match(skill, /missing evidence/);
  assert.match(skill, /current Review missing/);
  assert.match(skill, /Review\n  Record/);
});

test('native route fixtures cover artifact-draw v2, debug, docs and recovery boundaries', () => {
  const draw = route('artifact-draw');
  assert.deepEqual(draw.modes, ['generate', 'edit', 'composite', 'variant', 'validate']);
  assert.equal(draw.interaction.capabilityDiscovery, 'required-before-invocation');
  assert.equal(draw.interaction.nonDestructive, 'baseline-preserved-unless-explicit-replacement');
  assert.deepEqual(draw.interaction.referenceRoles, [
    'edit-target',
    'style-reference',
    'composition-reference',
    'subject-reference',
    'supporting-insert',
  ]);
  assert.equal(draw.interaction.validateReadOnly, true);

  const debug = route('dev-debug');
  assert.ok(debug.aliases.includes('bug'));
  assert.match(debug.intent, /CI|浏览器|线上|性能/);
  assert.ok(debug.next.includes('dev-verify'));
  assert.ok(!debug.next.includes('dev-ship'));

  const docs = route('dev-doc');
  assert.deepEqual(docs.modes, ['context', 'maintain', 'publish', 'migrate']);
  assert.ok(docs.inputs.includes('project-context-index'));
  assert.ok(docs.outputs.includes('doc-audit'));
  assert.ok(docs.runtimeContracts.scripts.includes('contracts/documents/doc-contract.mjs'));
  assert.ok(docs.runtimeContracts.scripts.includes('skills/dev-doc/scripts/validate-project-context.mjs'));
  assert.ok(docs.runtimeContracts.scripts.includes('skills/dev-doc/scripts/validate-doc-impact.mjs'));
  assert.ok(docs.runtimeContracts.schemas.includes('contracts/documents/project-context.schema.json'));
  assert.ok(docs.runtimeContracts.schemas.includes('contracts/documents/doc-audit.schema.json'));

  assert.equal(routes.entrypoints['aib:handoff'].recover_alias, '--recover');
  assert.match(skill, /Honor an explicit .*native route request/);
  assert.match(skill, /Preserve the Feature\/Bug\/MVP\/document boundary/);
  assert.match(skill, /ask exactly one focused question/);
  assert.match(skill, /state-aware menu/);
});

test('router output and boundaries remain single-entry and route-only', () => {
  assert.match(skill, /\[Route\]/);
  assert.match(skill, /entry: <one native route or aib:handoff\/aib:doctor>/);
  assert.match(skill, /The selected Skill owns/);
  assert.match(skill, /The router never writes/);
  assert.match(skill, /The router does not .*invoke a legacy workflow/s);
  assert.match(skill, /maintain a task ledger/);
});

test('handoff v2 recovery is a review-required signal, not task execution authority', () => {
  const recovery=routes.entrypoints['aib:handoff'].recovery;
  assert.equal(recovery.version,'aib-session-recovery/v2');
  assert.equal(recovery.resume,'review-required');
  assert.equal(recovery.checkpointPointer,'preserve-existing; initialize-empty-by-compare-and-swap');
  assert.equal(go.statusSignalVocabulary.policy.recoveredHandoff,'review-required; revalidate-by-owning-skill');
  assert.match(skill,/Recovered handoff.*review-required/s);
  assert.match(skill,/recovery BLOCKED is not a task failure/);
});
