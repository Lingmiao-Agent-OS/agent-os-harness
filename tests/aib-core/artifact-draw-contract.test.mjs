import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { validateImageArtifact } from '../../plugins/lingmiao-ai-bridge/skills/artifact-draw/runtime/validate-image-artifact.mjs';

const plugin = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge');
const routes = JSON.parse(fs.readFileSync(path.join(plugin, 'config/aib-routes.json'), 'utf8'));
const route = routes.routes.find((item) => item.name === 'artifact-draw');

const baseRecord = {
  schemaVersion: 2,
  artifactId: 'img-001',
  operation: 'generate',
  intentClass: 'illustration-story',
  prompt: 'A quiet paper collage of a mountain cabin at dawn.',
  avoid: ['extra text', 'watermark'],
  references: [
    { id: 'ref-style', role: 'style-reference', ordinal: 1, source: 'attachment:style-1' },
  ],
  request: {
    size: {
      requested: { width: 1024, height: 1024 },
      observed: { width: 1024, height: 1024 },
    },
    transparent: false,
    outputFormat: 'png',
    lockedElements: [],
    exactContent: [],
  },
  capabilitySnapshot: {
    provider: 'approved-image-provider',
    operations: ['generate', 'edit', 'composite', 'variant'],
    sizeRules: 'provider-supported dimensions',
    alpha: true,
    references: 4,
    variants: 4,
  },
  result: {
    provider: {
      name: 'approved-image-provider',
      route: 'host-native',
      model: 'configured-model',
      parameters: { quality: 'standard' },
    },
    outputs: [{
      location: 'artifacts/image-001.png',
      mime: 'image/png',
      width: 1024,
      height: 1024,
      bytes: 123456,
      sha256: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      transparent: false,
    }],
  },
  validation: {
    checks: [
      { name: 'subject', status: 'PASS' },
      { name: 'composition', status: 'PASS' },
      { name: 'style', status: 'PASS' },
      { name: 'references', status: 'PASS' },
      { name: 'transparency', status: 'SKIPPED', note: 'opaque output requested' },
      { name: 'technical-output', status: 'PASS' },
      { name: 'non-destructive-delivery', status: 'PASS' },
    ],
    reviewedAt: '2026-11-27T00:00:00Z',
  },
  provenance: {
    createdAt: '2026-11-27T00:00:00Z',
    promptHash: 'sha256:prompt-001',
    sourceHashes: ['sha256:source-001'],
  },
  status: 'PASS',
};

test('artifact-draw route exposes a generic v2 contract', () => {
  assert.ok(route);
  assert.deepEqual(route.modes, ['generate', 'edit', 'composite', 'variant', 'validate']);
  assert.ok(route.outputs.includes('image-artifact'));
  assert.ok(route.outputs.includes('prompt-record'));
  assert.ok(route.outputs.includes('validation-evidence'));
  assert.equal(route.interaction.providerPolicy, 'at-least-one-approved-image-provider');
  assert.ok(route.runtimeContracts.scripts.includes('skills/artifact-draw/runtime/validate-image-artifact.mjs'));
  assert.ok(route.runtimeContracts.schemas.includes('skills/artifact-draw/runtime/image-artifact.schema.json'));
  assert.ok(!route.aliases.some((alias) => /candy|game|游戏/i.test(alias)));
});

test('valid generation receipt passes read-only validation', () => {
  const result = validateImageArtifact(baseRecord);
  assert.equal(result.ok, true, result.errors.join('; '));
  assert.deepEqual(result.errors, []);
});

test('edit, composite and variant invariants are enforced', () => {
  const edit = structuredClone(baseRecord);
  edit.operation = 'edit';
  edit.references = [{ id: 'ref-style', role: 'style-reference' }];
  assert.equal(validateImageArtifact(edit).ok, false);
  const composite = structuredClone(baseRecord);
  composite.operation = 'composite';
  composite.references = [{ id: 'one', role: 'supporting-insert' }];
  assert.equal(validateImageArtifact(composite).ok, false);
  const variant = structuredClone(baseRecord);
  variant.operation = 'variant';
  assert.equal(validateImageArtifact(variant).ok, false);
  variant.parentArtifactId = baseRecord.artifactId;
  assert.equal(validateImageArtifact(variant).ok, true);
});

test('provider receipt rejects secrets, inline base64 and mismatched alpha', () => {
  const secret = structuredClone(baseRecord);
  secret.result.provider.parameters.api_key = 'should-never-be-recorded';
  assert.match(validateImageArtifact(secret).errors.join('\n'), /credential-shaped key/);

  const inline = structuredClone(baseRecord);
  inline.result.outputs[0].location = 'data:image/png;base64,AAAA';
  assert.match(validateImageArtifact(inline).errors.join('\n'), /inline base64/);

  const alpha = structuredClone(baseRecord);
  alpha.request.transparent = true;
  alpha.result.outputs[0].transparent = false;
  assert.match(validateImageArtifact(alpha).errors.join('\n'), /transparent/);
});



test('PASS receipts require non-skipped delivery checks and nonempty output bytes', () => {
  const skipped = structuredClone(baseRecord);
  skipped.validation.checks = skipped.validation.checks.map((check) => (
    check.name === 'technical-output' ? { ...check, status: 'SKIPPED' } : check
  ));
  assert.match(validateImageArtifact(skipped).errors.join('\\n'), /technical-output.*non-destructive-delivery/);

  const empty = structuredClone(baseRecord);
  empty.result.outputs[0].bytes = 0;
  assert.match(validateImageArtifact(empty).errors.join('\\n'), /bytes must be greater than zero/);
});

test('malformed validation entries fail structurally without throwing', () => {
  const malformed = structuredClone(baseRecord);
  malformed.validation.checks = [null];
  const result = validateImageArtifact(malformed);
  assert.equal(result.ok, false);
  assert.match(result.errors.join('\\n'), /validation is missing technical-output/);
});

test('skill stays domain-neutral and files remain installed inside the plugin', () => {
  const skill = fs.readFileSync(path.join(plugin, 'skills/artifact-draw/SKILL.md'), 'utf8');
  assert.doesNotMatch(skill, /candy-adventure-world|game-specific|游戏项目/i);
  for (const file of [
    'skills/artifact-draw/runtime/image-artifact.schema.json',
    'skills/artifact-draw/runtime/validate-image-artifact.mjs',
  ]) assert.ok(fs.statSync(path.join(plugin, file)).isFile(), file);
});
