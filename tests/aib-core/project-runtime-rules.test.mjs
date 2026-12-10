import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  canonicalRulesDigest,
  rulesErrors,
  validateProjectRuntimeRules,
} from '../../plugins/lingmiao-ai-bridge/contracts/project-runtime-rules/validate-project-runtime-rules.mjs';

const fixturePath = new URL('../../plugins/lingmiao-ai-bridge/contracts/project-runtime-rules/fixtures/project-runtime-rules.pass.json', import.meta.url);
const fixture = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
const now = new Date('2026-11-28T01:00:00Z');

test('validates a read-only project runtime rules projection', () => {
  const result = validateProjectRuntimeRules(fixture, { now });
  assert.equal(result.status, 'PASS');
  assert.equal(result.contract, 'aib/project-runtime-rules/v1');
  assert.deepEqual(result.errors, []);
  assert.equal(result.canonicalDigest, fixture.digests.contractDigest);
  assert.equal(fixture.owner, 'harness');
  assert.equal(fixture.readOnly, true);
  assert.deepEqual(fixture.commands.map(command => command.category), ['P1', 'P2']);
});

test('rejects a writable projection and tampered digest', () => {
  const value = structuredClone(fixture);
  value.readOnly = false;
  value.digests.contractDigest = canonicalRulesDigest(value);
  let errors = rulesErrors(value, { now });
  assert.ok(errors.some(error => /readOnly/.test(error)));

  value.readOnly = true;
  value.digests.contractDigest = '0'.repeat(64);
  errors = rulesErrors(value, { now });
  assert.ok(errors.some(error => /contractDigest/.test(error)));
});

test('rejects future observations, duplicate commands and duplicate hosts', () => {
  const value = structuredClone(fixture);
  value.observedAt = '2026-11-28T02:00:00Z';
  value.digests.contractDigest = canonicalRulesDigest(value);
  value.commands.push(structuredClone(value.commands[0]));
  value.digests.contractDigest = canonicalRulesDigest(value);
  const errors = rulesErrors(value, { now });
  assert.ok(errors.some(error => /future/.test(error)));
  assert.ok(errors.some(error => /duplicate ids/.test(error)));
  const duplicateHost = structuredClone(fixture);
  duplicateHost.hosts.push(duplicateHost.hosts[0]);
  duplicateHost.digests.contractDigest = canonicalRulesDigest(duplicateHost);
  assert.ok(rulesErrors(duplicateHost, { now }).includes('$.hosts: duplicate items'));
});
