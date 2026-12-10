#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const purposes = new Set(['align', 'design', 'debug', 'verify', 'review']);
const kinds = new Set(['architecture', 'flow', 'sequence', 'state', 'dataflow', 'causal', 'timeline', 'wireframe']);
const formats = new Set(['mermaid', 'svg']);
const statuses = new Set(['draft', 'accepted', 'verified', 'stale', 'superseded']);
const sha = value => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const timestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const id = (value, prefix) => typeof value === 'string' && new RegExp('^' + prefix + '[A-Za-z0-9._-]{1,128}$').test(value);

const required = [
  'schema', 'id', 'revision', 'purpose', 'kind', 'format', 'source',
  'title', 'summary', 'facts', 'hypotheses', 'assumptions', 'claims',
  'related', 'evidenceRefs', 'contextHash', 'status', 'createdAt', 'updatedAt'
];

function pushText(errors, value, field, max = 2000) {
  if (!nonempty(value) || value.length > max) errors.push(field + ': expected nonempty bounded text');
}

function unsafeSource(value, format) {
  if (format === 'mermaid') {
    return /<\s*\/?[a-z][^>]*>|\bclick\b|\bcallback\b|javascript:|https?:\/\/|%%\s*\{|\bdata:image\b/i.test(value);
  }
  return /<\s*script\b|<\s*foreignObject\b|\bon[a-z]+\s*=|javascript:|(?:xlink:)?href\s*=\s*["']https?:|<\s*image\b[^>]*(?:href|xlink:href)\s*=/i.test(value);
}

export function validateVisualizationArtifact(value) {
  const errors = [];
  if (!object(value)) {
    return { status: 'BLOCKED', validationScope: 'machine-contract', errors: ['artifact must be an object'], liveVerificationStatus: 'NOT_RUN' };
  }
  for (const key of required) if (!Object.hasOwn(value, key)) errors.push(key + ': required');
  if (value.schema !== 'aib.visualization/v1') errors.push('schema: expected aib.visualization/v1');
  if (!id(value.id, 'va_')) errors.push('id: invalid');
  if (!Number.isInteger(value.revision) || value.revision < 1) errors.push('revision: expected positive integer');
  if (!purposes.has(value.purpose)) errors.push('purpose: invalid');
  if (!kinds.has(value.kind)) errors.push('kind: invalid');
  if (!formats.has(value.format)) errors.push('format: invalid');
  pushText(errors, value.source, 'source', 50000);
  pushText(errors, value.title, 'title', 240);
  pushText(errors, value.summary, 'summary', 2000);
  if (!Array.isArray(value.facts) || value.facts.length > 100) errors.push('facts: expected bounded array');
  else value.facts.forEach((fact, index) => {
    if (!object(fact) || !id(fact.id, 'f_') || !nonempty(fact.text) || fact.text.length > 1000) errors.push('facts[' + index + ']: invalid');
    if (!Array.isArray(fact.evidenceRefs) || fact.evidenceRefs.length < 1 || fact.evidenceRefs.some(ref => !nonempty(ref) || ref.length > 240)) errors.push('facts[' + index + '].evidenceRefs: at least one bounded reference required');
  });
  if (!Array.isArray(value.hypotheses) || value.hypotheses.length > 100) errors.push('hypotheses: expected bounded array');
  else value.hypotheses.forEach((hypothesis, index) => {
    if (!object(hypothesis) || !id(hypothesis.id, 'h_') || !nonempty(hypothesis.text) || hypothesis.text.length > 1000 || !['open', 'supported', 'rejected'].includes(hypothesis.status)) errors.push('hypotheses[' + index + ']: invalid');
    if (!Array.isArray(hypothesis.evidenceRefs) || hypothesis.evidenceRefs.some(ref => !nonempty(ref) || ref.length > 240)) errors.push('hypotheses[' + index + '].evidenceRefs: invalid');
  });
  for (const [key, max] of [['assumptions', 100], ['claims', 100], ['evidenceRefs', 100]]) {
    if (!Array.isArray(value[key]) || value[key].length > max) errors.push(key + ': expected bounded array');
  }
  if (Array.isArray(value.claims)) value.claims.forEach((claim, index) => {
    if (!object(claim) || !nonempty(claim.text) || claim.text.length > 1000 || !['high', 'medium', 'low'].includes(claim.confidence) || !['fact', 'inference', 'proposal'].includes(claim.kind)) errors.push('claims[' + index + ']: invalid');
  });
  if (!object(value.related)) errors.push('related: expected object');
  else {
    for (const key of ['projectId', 'worktree', 'runId', 'sourceSha', 'candidateId', 'candidateSha']) if (!(key in value.related)) errors.push('related.' + key + ': required');
    for (const key of ['sourceSha', 'candidateSha']) if (value.related[key] !== null && !sha(value.related[key])) errors.push('related.' + key + ': invalid SHA');
  }
  if (!Array.isArray(value.evidenceRefs) || value.evidenceRefs.some(ref => !nonempty(ref) || ref.length > 240)) errors.push('evidenceRefs: invalid');
  if (typeof value.contextHash !== 'string' || !/^sha256:[a-f0-9]{64}$/.test(value.contextHash)) errors.push('contextHash: expected sha256 digest');
  if (!statuses.has(value.status)) errors.push('status: invalid');
  if (!timestamp(value.createdAt) || !timestamp(value.updatedAt)) errors.push('createdAt/updatedAt: expected timestamps');
  if (nonempty(value.source) && formats.has(value.format) && unsafeSource(value.source, value.format)) errors.push('source: unsafe markup, directive or external resource');
  const duplicateIds = values => {
    const ids = values.filter(object).map(item => item.id).filter(nonempty);
    return new Set(ids).size !== ids.length;
  };
  if (Array.isArray(value.facts) && duplicateIds(value.facts)) errors.push('facts: duplicate IDs');
  if (Array.isArray(value.hypotheses) && duplicateIds(value.hypotheses)) errors.push('hypotheses: duplicate IDs');
  return {
    status: errors.length ? 'BLOCKED' : 'PASS',
    validationScope: 'machine-contract',
    errors,
    liveVerificationStatus: 'NOT_RUN'
  };
}

function main() {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== '--file' || !args[1] || args[1].startsWith('--')) throw new Error('Use --file <artifact.json>');
  const file = path.resolve(args[1]);
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  const result = validateVisualizationArtifact(value);
  console.log(JSON.stringify(result));
  process.exitCode = result.status === 'PASS' ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch {
    console.log(JSON.stringify({ status: 'BLOCKED', validationScope: 'machine-contract', errors: ['VISUALIZATION_READ_FAILED'], liveVerificationStatus: 'NOT_RUN' }));
    process.exitCode = 1;
  }
}
