import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSchema as sharedSchema } from '../../plugins/lingmiao-ai-bridge/contracts/lib/schema-validation.mjs';
import { validateSchema as reviewSchema } from '../../plugins/lingmiao-ai-bridge/contracts/review/validate-review.mjs';
import { contractDigest } from '../../plugins/lingmiao-ai-bridge/scripts/lib/contract-digest.mjs';
import { contractDigest as verifyDigest } from '../../plugins/lingmiao-ai-bridge/contracts/verification/verify-contract.mjs';
import { contractDigest as deliveryDigest } from '../../plugins/lingmiao-ai-bridge/contracts/delivery/delivery-contract.mjs';

const plugin = fileURLToPath(new URL('../../plugins/lingmiao-ai-bridge/', import.meta.url));
const read = relative => fs.readFileSync(path.join(plugin, relative), 'utf8');
const json = relative => JSON.parse(read(relative));

test('plugin-level scripts are limited to infrastructure entrypoints; routes use owned implementations', () => {
  const entries = fs.readdirSync(path.join(plugin, 'scripts'), {withFileTypes:true});
  assert.deepEqual(entries.filter(x => x.isFile()).map(x => x.name).sort(),
    ['bootstrap-browser.mjs', 'doctor.mjs', 'handoff.mjs', 'validate-upstream-capabilities.mjs']);
  for (const route of json('config/aib-routes.json').routes) {
    for (const f of [...(route.runtimeContracts?.scripts || []), ...(route.runtimeContracts?.schemas || [])]) {
      assert.ok(f.startsWith('skills/' + route.name + '/') || f.startsWith('contracts/') || f.startsWith('providers/'), route.name + ': ' + f);
      assert.ok(fs.statSync(path.join(plugin, f)).isFile(), f);
    }
  }
  for (const f of ['skills/dev-discover/scripts/discovery-run.mjs', 'skills/dev-mvp/scripts/validate-mvp-contract.mjs',
    'skills/dev-doc/scripts/validate-doc-impact.mjs', 'skills/artifact-diag/runtime/artifact-diag-visual.mjs',
    'providers/ocr/cnb-runner/cnb-review.mjs', 'providers/browser/browser.mjs', 'providers/graphify/graphify.mjs']) {
    assert.ok(fs.statSync(path.join(plugin, f)).isFile(), f);
  }
});

test('generic schema and project Git helpers remain domain-independent and exports are compatible', () => {
  const rule = { type:'object', required:['x'], properties:{x:{type:'integer'}}, additionalProperties:false };
  assert.deepEqual(sharedSchema({x:1}, rule), []);
  assert.deepEqual(reviewSchema({x:1}, rule), sharedSchema({x:1}, rule));
  assert.deepEqual(reviewSchema({x:'wrong'}, rule), sharedSchema({x:'wrong'}, rule));
  assert.throws(() => sharedSchema({}, {unknownKeyword:true}), /Unsupported schema keyword/);
  const sample = { z:[3,{b:1,a:2}], a:'same' };
  assert.equal(deliveryDigest(sample), contractDigest(sample));
  assert.equal(verifyDigest(sample), contractDigest(sample));
  assert.equal(contractDigest(sample), contractDigest({a:'same',z:[3,{a:2,b:1}]}));
  const graphify = read('providers/graphify/graphify.mjs');
  assert.match(graphify, /scripts\/lib\/project-git\.mjs/);
  assert.doesNotMatch(graphify, /doc-contract\.mjs/);
  const git = read('scripts/lib/project-git.mjs');
  assert.doesNotMatch(git, /contracts\/(?:documents|delivery|review)\//);
  assert.doesNotMatch(read('contracts/documents/doc-contract.mjs'), /review\/validate-review\.mjs/);
});
