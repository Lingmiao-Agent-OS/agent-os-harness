#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateSchema } from '../lib/schema-validation.mjs';
import { contractDigest as digest } from '../../scripts/lib/contract-digest.mjs';

const schema = JSON.parse(fs.readFileSync(new URL('./project-runtime-rules.schema.json', import.meta.url), 'utf8'));
const STATUSES = new Set(['PASS', 'NOT_RUN', 'BLOCKED']);
const COMMAND_STATUSES = new Set(['PASS', 'NOT_RUN', 'BLOCKED', 'SKIPPED']);
const SHA = value => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
const DIGEST = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const TEXT = value => typeof value === 'string' && value.trim().length > 0;
const OBJECT = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const TIME = value => typeof value === 'string'
  && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
  && Number.isFinite(Date.parse(value));

function omitContractDigest(value) {
  const copy = JSON.parse(JSON.stringify(value));
  if (OBJECT(copy?.digests)) delete copy.digests.contractDigest;
  return copy;
}

export function canonicalRulesDigest(value) {
  return digest(omitContractDigest(value));
}

export function rulesErrors(value, { now = new Date() } = {}) {
  const errors = validateSchema(value, schema);
  if (errors.length) return errors;
  if (!TIME(value.observedAt) || Date.parse(value.observedAt) > now.getTime()) {
    errors.push('observedAt must be a valid non-future timestamp');
  }
  if (value.source.revision !== null && value.source.revision !== undefined && !SHA(value.source.revision)) {
    errors.push('source.revision must be a commit SHA or null');
  }
  if (value.source.digest !== value.digests.policyDigest && value.digests.policyDigest !== null) {
    errors.push('source.digest must match digests.policyDigest when policyDigest is present');
  }
  const ids = value.commands.map(command => command.id);
  if (new Set(ids).size !== ids.length) errors.push('commands contains duplicate ids');
  const refs = value.references;
  if (new Set(refs).size !== refs.length) errors.push('references contains duplicate entries');
  for (const command of value.commands) {
    if (!COMMAND_STATUSES.has(command.status)) errors.push('command has an unsupported status');
    if (!command.references.length) errors.push('command references must not be empty');
  }
  if (!DIGEST(value.digests.contractDigest) || value.digests.contractDigest !== canonicalRulesDigest(value)) {
    errors.push('digests.contractDigest does not match canonical rules projection');
  }
  return errors;
}

export function validateProjectRuntimeRules(value, options = {}) {
  const errors = rulesErrors(value, options);
  return {
    status: errors.length ? 'BLOCKED' : 'PASS',
    contract: 'aib/project-runtime-rules/v1',
    errors,
    canonicalDigest: errors.length ? null : canonicalRulesDigest(value),
  };
}

function parseArgs(args) {
  if (args.length !== 2 || args[0] !== '--file' || !args[1] || args[1].startsWith('--')) {
    throw new Error('Use --file <project-runtime-rules.json>');
  }
  return args[1];
}

function main() {
  const file = parseArgs(process.argv.slice(2));
  const value = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  const result = validateProjectRuntimeRules(value);
  console.log(JSON.stringify({ ...result, projection: value }, null, 2));
  process.exitCode = result.status === 'PASS' ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.log(JSON.stringify({
      status: 'BLOCKED',
      contract: 'aib/project-runtime-rules/v1',
      errors: [error.code || error.message],
    }));
    process.exitCode = 1;
  }
}
