import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { extractFeatureSpec, validateFeature, validateFeatureFile } from '../../plugins/lingmiao-ai-bridge/contracts/feature/validate-feature.mjs';

const fixture = () => ({ featureRef: 'FEAT-42', title: 'Submit a draft', behavior: ['B-1: Submit current draft'], rules: ['R-1: Idempotent revision'], states: ['S-1: Draft to submitted'], permissions: ['P-1: Workspace member only'], exceptions: ['E-1: Reject stale revision'], acceptance: ['AC-1: Submission succeeds once', 'AC-2: Other workspace is denied'], docsImpact: 'api', contractVersion: 'dev-spec/v1' });
const markdown = value => ['---', ...Object.entries(value).flatMap(([key, value]) => Array.isArray(value) ? [key + ':', ...value.map(item => '  - ' + JSON.stringify(item))] : [key + ': ' + JSON.stringify(value)]), '---', '', '## Outcome and scope', 'Submit the approved draft.'].join('\n');

test('Feature machine contract validates native JSON and Markdown without modifying the source', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-feature-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const content = markdown(fixture());
  const file = path.join(root, 'feature-spec.md'); fs.writeFileSync(file, content);
  assert.deepEqual({ ...extractFeatureSpec(content) }, fixture());
  assert.equal(validateFeatureFile(file).status, 'PASS');
  assert.equal(fs.readFileSync(file, 'utf8'), content);
  assert.deepEqual(validateFeature(extractFeatureSpec(JSON.stringify(fixture()))).acceptanceRefs, ['AC-1', 'AC-2']);
  const cli = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/contracts/feature/validate-feature.mjs');
  const run = spawnSync(process.execPath, [cli, '--input', file, '--json'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr + run.stdout);
  assert.equal(JSON.parse(run.stdout).validationScope, 'machine-contract');
});

test('Feature rejects empty contracts, unsupported versions, duplicate IDs and invented fields', () => {
  for (const mutate of [x => { x.acceptance = []; }, x => { x.acceptance = ['']; }, x => { x.acceptance = ['works']; }, x => { x.acceptance = ['AC-1: A', 'AC-1: B']; }, x => { x.featureRef = ' '; }, x => { x.contractVersion = 'upstream/v1'; }, x => { x.docsImpact = 'unknown'; }, x => { x.formalTaskState = 'done'; }, x => { x.rules = []; }]) {
    const value = fixture(); mutate(value); assert.equal(validateFeature(value).status, 'FAIL', JSON.stringify(value));
  }
  for (const value of [null, [], false, 'spec']) assert.equal(validateFeature(value).status, 'FAIL');
});

test('Feature preserves refine IDs and requires reasons for inapplicable categories', () => {
  const value = fixture(); value.contractVersion = 'dev-refine/v1';
  for (const [key, prefix] of Object.entries({ behavior: 'BHV', rules: 'RULE', states: 'ST', permissions: 'PERM', exceptions: 'EX' })) value[key] = [prefix + '-1: Existing boundary'];
  assert.equal(validateFeature(value).status, 'PASS');
  value.states = [];
  assert.equal(validateFeature(value).status, 'FAIL');
  assert.equal(validateFeature(value, { body: '## States and transitions\nNot applicable: this read-only projection has no lifecycle.\n## Permissions\nMember access.' }).status, 'PASS');
  value.notApplicable = { states: 'Read-only projection has no lifecycle.' };
  assert.equal(validateFeature(value).status, 'PASS');
});

test('Feature parser rejects duplicate keys, nested YAML, aliases and malformed JSON instead of guessing', () => {
  for (const content of [markdown(fixture()).replace('title:', 'featureRef:'), '---\nfeatureRef: &shared FEAT-42\n---', '---\nfeatureRef:\n  nested: value\n---', '{"featureRef":', '## Prose without contract', '---\nfeatureRef: true\n---', '---\nfeatureRef: x\n  - orphan\n---']) assert.throws(() => extractFeatureSpec(content));
  assert.equal(extractFeatureSpec("---\nfeatureRef: 'FEAT-42'\ntitle: 'Owner''s draft'\nbehavior: []\n---").title, "Owner's draft");
});


test('Feature malformed-input diagnostics do not echo credential-like input', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-feature-secret-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'bad.json');
  fs.writeFileSync(file, '{"token":"sensitive-feature-token", broken');
  const result = validateFeatureFile(file);
  assert.equal(result.status, 'FAIL');
  assert.doesNotMatch(JSON.stringify(result), /sensitive-feature-token/);
});

test('Feature rejects duplicate JSON fields, example-only applicability and sensitive diagnostic identifiers', () => {
  const json = JSON.stringify(fixture());
  assert.throws(() => extractFeatureSpec(json.replace('"title":', '"title":"overridden","title":')));
  const value = fixture(); value.states = [];
  for (const body of ['```md\n## States and transitions\nNot applicable: example only\n```', '<!--\n## States and transitions\nNot applicable: commented example\n-->', '    ## States and transitions\n    Not applicable: indented example']) assert.equal(validateFeature(value, { body }).status, 'FAIL');
  value['ghp_sensitive_identifier_for_diagnostics'] = true;
  assert.doesNotMatch(JSON.stringify(validateFeature(value)), /ghp_sensitive/);
  value.acceptance = ['AC-secret_sensitive_marker: a', 'AC-secret_sensitive_marker: b'];
  assert.doesNotMatch(JSON.stringify(validateFeature(value)), /secret_sensitive_marker/);
});

test('Feature CLI rejects repeated or conflicting input options instead of selecting one authority', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-feature-cli-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const valid = path.join(root, 'valid.json'), invalid = path.join(root, 'invalid.json');
  fs.writeFileSync(valid, JSON.stringify(fixture())); fs.writeFileSync(invalid, '{}');
  const cli = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/contracts/feature/validate-feature.mjs');
  for (const args of [['--input=' + valid, '--input=' + invalid], ['--input', valid, '--input=' + invalid], ['--input', valid, '--unknown']]) {
    const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
    assert.notEqual(result.status, 0); assert.equal(JSON.parse(result.stdout).status, 'FAIL');
  }
});
