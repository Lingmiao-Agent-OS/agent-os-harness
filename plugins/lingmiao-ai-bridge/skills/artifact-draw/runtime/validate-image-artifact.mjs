import fs from 'node:fs';

const STATUSES = new Set(['PASS', 'FAIL', 'SKIPPED', 'NOT_RUN', 'BLOCKED']);
const OPERATIONS = new Set(['generate', 'edit', 'composite', 'variant']);
const ROLES = new Set([
  'edit-target',
  'style-reference',
  'composition-reference',
  'subject-reference',
  'supporting-insert',
]);
const SECRET_KEY = /"(?:api[_-]?key|authorization|bearer|access[_-]?token|secret)"\s*:/i;
const DATA_URI = /^data:/i;
const HASH = /^[a-f0-9]{64}$/i;
const REQUIRED_CHECKS = new Set(['technical-output', 'non-destructive-delivery']);

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function positiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function checkDimensions(value, label, errors) {
  if (!isRecord(value)) {
    errors.push(label + ' must be an object');
    return;
  }
  const hasPair = positiveInteger(value.width) && positiveInteger(value.height);
  const hasRatio = typeof value.aspectRatio === 'string' && /^[0-9]+(?::[0-9]+)?$/.test(value.aspectRatio);
  if (!hasPair && !hasRatio) {
    errors.push(label + ' must contain positive width/height or aspectRatio');
  }
}

function validateImageArtifact(record) {
  const errors = [];
  const warnings = [];

  if (!isRecord(record)) {
    return { ok: false, errors: ['record must be an object'], warnings };
  }

  for (const field of [
    'schemaVersion',
    'artifactId',
    'operation',
    'intentClass',
    'prompt',
    'references',
    'request',
    'result',
    'validation',
    'status',
  ]) {
    if (!(field in record)) errors.push('missing required field: ' + field);
  }

  if (record.schemaVersion !== 2) errors.push('schemaVersion must be 2');
  if (typeof record.artifactId !== 'string' || !record.artifactId.trim()) errors.push('artifactId must be nonblank');
  if (!OPERATIONS.has(record.operation)) errors.push('operation must be generate, edit, composite, or variant');
  if (typeof record.intentClass !== 'string' || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(record.intentClass)) {
    errors.push('intentClass must be a lowercase slug');
  }
  if (typeof record.prompt !== 'string' || !record.prompt.trim()) errors.push('prompt must be nonblank');
  if (record.status !== undefined && !STATUSES.has(record.status)) errors.push('status is invalid');

  if (!Array.isArray(record.references)) {
    errors.push('references must be an array');
  } else {
    const ids = new Set();
    const ordinals = new Set();
    for (const [index, reference] of record.references.entries()) {
      const label = 'references[' + index + ']';
      if (!isRecord(reference)) {
        errors.push(label + ' must be an object');
        continue;
      }
      if (typeof reference.id !== 'string' || !reference.id.trim()) errors.push(label + '.id must be nonblank');
      if (!ROLES.has(reference.role)) errors.push(label + '.role is invalid');
      if (ids.has(reference.id)) errors.push(label + '.id is duplicated');
      ids.add(reference.id);
      if (reference.ordinal !== undefined) {
        if (!Number.isInteger(reference.ordinal) || reference.ordinal < 1) errors.push(label + '.ordinal must be positive');
        if (ordinals.has(reference.ordinal)) errors.push(label + '.ordinal is duplicated');
        ordinals.add(reference.ordinal);
      }
    }
    if (record.operation === 'edit' && !record.references.some((item) => item.role === 'edit-target')) {
      errors.push('edit requires an edit-target reference');
    }
    if (record.operation === 'composite' && record.references.length < 2) {
      errors.push('composite requires at least two references');
    }
  }

  if (record.operation === 'variant' && (typeof record.parentArtifactId !== 'string' || !record.parentArtifactId.trim())) {
    errors.push('variant requires parentArtifactId');
  }

  if (!isRecord(record.request)) {
    errors.push('request must be an object');
  } else {
    if (!isRecord(record.request.size)) {
      errors.push('request.size must be an object');
    } else {
      checkDimensions(record.request.size.requested, 'request.size.requested', errors);
      if (record.request.size.observed !== undefined) {
        checkDimensions(record.request.size.observed, 'request.size.observed', errors);
      }
    }
    if (typeof record.request.transparent !== 'boolean') errors.push('request.transparent must be boolean');
    if (record.request.exactContent !== undefined && !Array.isArray(record.request.exactContent)) {
      errors.push('request.exactContent must be an array');
    }
  }

  if (record.capabilitySnapshot !== undefined) {
    const capabilities = record.capabilitySnapshot;
    if (!isRecord(capabilities)) {
      errors.push('capabilitySnapshot must be an object');
    } else {
      if (!Array.isArray(capabilities.operations) || !capabilities.operations.every((item) => OPERATIONS.has(item))) {
        errors.push('capabilitySnapshot.operations must list supported operations');
      } else if (!capabilities.operations.includes(record.operation)) {
        errors.push('provider capability snapshot does not include the requested operation');
      }
      if (typeof capabilities.sizeRules !== 'string' || !capabilities.sizeRules.trim()) {
        errors.push('capabilitySnapshot.sizeRules must be recorded');
      }
      if (typeof capabilities.alpha !== 'boolean') errors.push('capabilitySnapshot.alpha must be boolean');
      if (!Number.isInteger(capabilities.references) || capabilities.references < 0) {
        errors.push('capabilitySnapshot.references must be a nonnegative integer');
      } else if (Array.isArray(record.references) && record.references.length > capabilities.references) {
        errors.push('reference count exceeds provider capability snapshot');
      }
      if (record.request?.transparent === true && capabilities.alpha === false) {
        errors.push('transparent output requested from a provider without alpha support');
      }
    }
  } else {
    warnings.push('capabilitySnapshot is absent; provider discovery evidence is incomplete');
  }

  if (!isRecord(record.result)) {
    errors.push('result must be an object');
  } else {
    const provider = record.result.provider;
    if (!isRecord(provider)) {
      errors.push('result.provider must be an object');
    } else {
      if (typeof provider.name !== 'string' || !provider.name.trim()) errors.push('result.provider.name is required');
      if (typeof provider.route !== 'string' || !provider.route.trim()) errors.push('result.provider.route is required');
    }
    if (!Array.isArray(record.result.outputs) || record.result.outputs.length === 0) {
      errors.push('result.outputs must contain at least one output');
    } else {
      for (const [index, output] of record.result.outputs.entries()) {
        const label = 'result.outputs[' + index + ']';
        if (!isRecord(output)) {
          errors.push(label + ' must be an object');
          continue;
        }
        if (typeof output.location !== 'string' || !output.location.trim()) errors.push(label + '.location is required');
        if (DATA_URI.test(output.location || '')) errors.push(label + '.location must not contain inline base64 data');
        if (typeof output.mime !== 'string' || !/^image\//.test(output.mime)) errors.push(label + '.mime must be an image MIME');
        if (!positiveInteger(output.width) || !positiveInteger(output.height)) errors.push(label + ' dimensions must be positive');
        if (!Number.isInteger(output.bytes) || output.bytes < 0) errors.push(label + '.bytes must be a nonnegative integer');
        if (record.status === 'PASS' && Number.isInteger(output.bytes) && output.bytes === 0) errors.push(label + '.bytes must be greater than zero for PASS records');
        if (typeof output.sha256 !== 'string' || !HASH.test(output.sha256)) errors.push(label + '.sha256 must be a SHA-256 digest');
        if (typeof output.transparent !== 'boolean') errors.push(label + '.transparent must be boolean');
        if (record.request?.transparent === true && output.transparent !== true) {
          errors.push(label + '.transparent must be true when requested');
        }
        const observed = record.request?.size?.observed;
        if (observed?.width && output.width !== observed.width) warnings.push(label + ' differs from request.size.observed.width');
        if (observed?.height && output.height !== observed.height) warnings.push(label + ' differs from request.size.observed.height');
      }
    }
  }

  if (!isRecord(record.validation) || !Array.isArray(record.validation.checks) || record.validation.checks.length === 0) {
    errors.push('validation.checks must contain at least one check');
  } else {
    const checkNames = new Set();
    for (const [index, check] of record.validation.checks.entries()) {
      const label = 'validation.checks[' + index + ']';
      if (!isRecord(check)) {
        errors.push(label + ' must be an object');
        continue;
      }
      if (typeof check.name !== 'string' || !check.name.trim()) errors.push(label + '.name is required');
      if (!STATUSES.has(check.status)) errors.push(label + '.status is invalid');
      checkNames.add(check.name);
    }
    for (const required of REQUIRED_CHECKS) {
      if (!checkNames.has(required)) errors.push('validation is missing ' + required);
    }
    if (record.status === 'PASS') {
      const failing = record.validation.checks.filter((check) => isRecord(check) && ['FAIL', 'BLOCKED', 'NOT_RUN'].includes(check.status));
      if (failing.length) errors.push('PASS record cannot contain failing or unrun validation checks');
      const missingRequiredPass = record.validation.checks.filter((check) => isRecord(check) && REQUIRED_CHECKS.has(check.name) && check.status !== 'PASS');
      if (missingRequiredPass.length) errors.push('PASS record requires technical-output and non-destructive-delivery checks to PASS');
    }
  }

  const serialized = JSON.stringify(record);
  if (SECRET_KEY.test(serialized)) errors.push('record contains a credential-shaped key');
  if (/"(?:base[_-]?url|endpoint)"\s*:\s*"[^"]+"/i.test(serialized)) warnings.push('provider endpoint-like metadata should be minimized');
  if (/([?&](?:token|sig|signature|key)=)/i.test(serialized)) errors.push('record contains a credential-bearing URL');

  return { ok: errors.length === 0, errors, warnings };
}

function main() {
  const input = process.argv[2];
  if (!input) {
    console.error('Usage: node validate-image-artifact.mjs <record.json>');
    process.exitCode = 2;
    return;
  }
  let record;
  try {
    record = JSON.parse(fs.readFileSync(input, 'utf8'));
  } catch (error) {
    console.error(JSON.stringify({ ok: false, errors: ['invalid JSON: ' + error.message] }, null, 2));
    process.exitCode = 1;
    return;
  }
  const result = validateImageArtifact(record);
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.ok ? 0 : 1;
}

export { validateImageArtifact };

if (process.argv[1]?.endsWith('validate-image-artifact.mjs')) main();
