import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const routes = JSON.parse(fs.readFileSync(path.join(plugin, 'config/aib-routes.json'), 'utf8'));
const route = (name) => routes.routes.find((item) => item.name === name);
const hasAll = (items, expected) => expected.every((value) => items.includes(value));

test('route registry carries the complete discovery and prototype context boundary', () => {
  const discover = route('dev-discover');
  assert.ok(hasAll(discover.inputs, [
    'natural-language',
    'meeting-notes',
    'research',
    'existing-project',
    'existing-prototype',
    'discovery-record',
  ]));
  const prototype = route('dev-prototype');
  assert.ok(hasAll(prototype.inputs, ['repository', 'project-context', 'design-tokens']));
  assert.ok(hasAll(prototype.next, ['dev-blueprint', 'dev-refine', 'dev-discover']));
  const blueprint = route('dev-blueprint');
  assert.deepEqual(blueprint.modes, ['create', 'update', 'validate']);
  assert.ok(hasAll(blueprint.runtimeContracts.scripts, ['skills/dev-blueprint/scripts/validate-blueprint.mjs', 'skills/dev-blueprint/scripts/validate-blueprint-set.mjs', 'skills/dev-blueprint/scripts/validate-blueprint-contract.mjs']));
  assert.ok(hasAll(blueprint.runtimeContracts.schemas, ['skills/dev-blueprint/schemas/blueprint-set.schema.json']));
  assert.equal(blueprint.interaction.validateReadOnly, true);
  const refine = route('dev-refine');
  assert.deepEqual(refine.modes, ['create', 'update', 'validate']);
  assert.ok(hasAll(refine.runtimeContracts.scripts, ['contracts/feature/validate-feature.mjs', 'contracts/feature/validate-feature-set.mjs']));
  assert.equal(refine.interaction.validateReadOnly, true);
  assert.equal(refine.interaction.stableIdsOnUpdate, true);
  assert.equal(refine.interaction.handoff, 'dev-spec-or-dev-prototype');
  const mvp = route('dev-mvp');
  assert.deepEqual(mvp.modes, ['create', 'update', 'validate']);
  assert.ok(hasAll(mvp.runtimeContracts.scripts, ['skills/dev-mvp/scripts/validate-mvp-contract.mjs']));
  assert.equal(mvp.interaction.validateReadOnly, true);
  assert.equal(mvp.interaction.stableIdsOnUpdate, true);
  assert.equal(mvp.interaction.handoff, 'dev-refine-or-dev-verify');
  assert.deepEqual(prototype.modes, ['product', 'surface', 'logic']);
  assert.ok(hasAll(prototype.runtimeContracts.scripts, ['contracts/ui/validate-prototype.mjs', 'skills/dev-prototype/scripts/prototype-audit.mjs', 'contracts/ui/validate-ui-fidelity.mjs', 'contracts/ui/prototype-replay.mjs']));
  assert.ok(hasAll(prototype.runtimeContracts.schemas, ['contracts/ui/prototype-baseline.schema.json', 'contracts/ui/ui-fidelity.schema.json']));
  assert.equal(prototype.interaction.variantReview, 'baseline-variant-verdict');
  assert.equal(prototype.interaction.targetProfiles, 'explicit-all');
  assert.equal(prototype.interaction.overlayCatalog, 'required');
  assert.equal(prototype.interaction.nativeDialogPolicy, 'forbidden');
});

test('implementation and verification routes expose their required context', () => {
  const build = route('dev-build');
  assert.ok(hasAll(build.inputs, ['feature-spec', 'tasks', 'tasks-dag', 'bug-record', 'project-context', 'ui-fidelity-contract']));
  assert.ok(hasAll(build.runtimeContracts.scripts, ['contracts/ui/validate-ui-fidelity.mjs']));
  assert.ok(hasAll(build.runtimeContracts.schemas, ['contracts/ui/ui-fidelity.schema.json']));
  const verify = route('dev-verify');
  assert.ok(hasAll(verify.inputs, ['commit', 'candidate', 'feature-spec', 'tasks', 'bug-record', 'mvp-contract', 'project-context', 'ui-fidelity-contract', 'prototype-baseline', 'verification-profile', 'acceptance-matrix', 'evidence-baseline']));
  assert.ok(hasAll(verify.outputs, ['evidence-index', 'verification-report', 'docs-impact-check']));
  assert.ok(hasAll(verify.runtimeContracts.scripts, ['contracts/evidence/validate-evidence.mjs', 'contracts/ui/validate-ui-fidelity.mjs', 'contracts/ui/prototype-replay.mjs', 'contracts/feature/validate-feature.mjs', 'contracts/task/validate-task-dag.mjs', 'contracts/delivery/validate-delivery.mjs']));
  assert.ok(hasAll(verify.runtimeContracts.schemas, ['contracts/evidence/evidence.schema.json', 'contracts/feature/feature.schema.json', 'contracts/task/task-dag.schema.json', 'contracts/ui/ui-fidelity.schema.json']));
  assert.ok(hasAll(verify.next, ['dev-review', 'dev-build', 'dev-debug', 'dev-doc']));
});

test('review and ship routes retain delivery authority inputs', () => {
  const review = route('dev-review');
  assert.ok(hasAll(review.inputs, ['commit', 'evidence', 'tasks', 'feature-spec', 'bug-record', 'project-context']));
  const ship = route('dev-ship');
  assert.ok(hasAll(ship.inputs, ['evidence-index', 'commit', 'review-record', 'feature-or-bug', 'task-dag', 'project-context']));
});

test('blueprint working memory is project runtime data', () => {
  const blueprint = fs.readFileSync(path.join(plugin, 'skills/dev-blueprint/SKILL.md'), 'utf8');
  const storage = fs.readFileSync(path.join(plugin, 'protocols/runtime-storage.md'), 'utf8');
  const source = fs.readFileSync(path.join(plugin, 'skills/dev-build/source-record.md'), 'utf8');
  assert.match(blueprint, /\.aib-runtime\/blueprint\/<slug>\/memlog\.md/);
  assert.doesNotMatch(blueprint, /blueprint-memlog\.md/);
  assert.match(storage, /\.aib-runtime\/blueprint\/<run>\//);
  assert.match(source, /not a current dependency/);
  assert.match(source, /protocols\/runtime-storage\.md/);
});


test('native runtime contract paths resolve inside the standalone plugin and Bug cannot bypass Review', () => {
  const routes = JSON.parse(fs.readFileSync(path.join(plugin, 'config/aib-routes.json'), 'utf8'));
  const names = new Set(routes.routes.map(route => route.name));
  for (const route of routes.routes) {
    for (const next of route.next || []) assert.ok(names.has(next), route.name + ' -> ' + next);
    for (const file of [...(route.runtimeContracts?.scripts || []), ...(route.runtimeContracts?.schemas || [])]) {
      assert.ok(!path.isAbsolute(file) && !file.split('/').includes('..'));
      assert.ok(fs.statSync(path.join(plugin, file)).isFile(), file);
    }
  }
  assert.ok(!routes.routes.find(route => route.name === 'dev-debug').next.includes('dev-ship'));
  for (const name of ['dev-refine', 'dev-spec', 'dev-tasks', 'dev-build', 'dev-verify', 'dev-review', 'dev-ship', 'dev-debug']) assert.ok(routes.routes.find(route => route.name === name).runtimeContracts.scripts.length);
});

test('artifact routes expose their installed runtime contracts and evidence outputs', () => {
  const ppt = route('artifact-ppt');
  assert.ok(hasAll(ppt.outputs, ['presentation-artifact', 'presentation-evidence', 'docs-impact']));
  assert.ok(hasAll(ppt.runtimeContracts.scripts, [
    'skills/artifact-ppt/runtime/deck-gates.mjs',
    'skills/artifact-ppt/runtime/deck-renderer.mjs',
    'skills/artifact-ppt/runtime/deck-render.mjs',
    'skills/artifact-ppt/runtime/calibrate.mjs',
  ]));
  assert.ok(hasAll(ppt.runtimeContracts.schemas, ['skills/artifact-ppt/runtime/deck.schema.json']));

  const diag = route('artifact-diag');
  assert.ok(hasAll(diag.outputs, ['diagram-artifact', 'diagram-evidence', 'docs-impact']));
  assert.ok(hasAll(diag.runtimeContracts.scripts, [
    'skills/artifact-diag/runtime/archify/archify-render.mjs',
    'skills/artifact-diag/runtime/archify/architecture-renderer.mjs',
    'skills/artifact-diag/runtime/artifact-diag-visual.mjs',
  ]));
  assert.ok(hasAll(diag.runtimeContracts.schemas, ['skills/artifact-diag/runtime/archify/architecture.schema.json']));
});
