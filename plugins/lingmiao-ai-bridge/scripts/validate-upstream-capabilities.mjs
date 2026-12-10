#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseContractJSON } from './lib/contract-json.mjs';

const defaultRoot = path.resolve(import.meta.dirname, '..');
export const dispositions = ['adopted', 'adapted', 'replaced', 'retired', 'not-applicable', 'missing'];
const kinds = ['agent-workflow', 'runtime', 'provider-boundary'];
const inactive = new Set(['retired', 'not-applicable', 'missing']);
const text = value => typeof value === 'string' && value.trim().length > 0;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const array = value => Array.isArray(value) ? value : [];
const safeRelative = value => text(value) && !path.isAbsolute(value) && !value.includes('\\') && value.split('/').every(part => part && part !== '.' && part !== '..');
const sha = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);

function readJSON(file) {
  try { return parseContractJSON(fs.readFileSync(file, 'utf8')); }
  catch { throw new Error('unreadable or invalid JSON: ' + path.basename(file)); }
}

function artifact(root, entry, label, errors) {
  if (!object(entry) || !safeRelative(entry.path)) { errors.push(label + ' requires a safe relative file path'); return ''; }
  let file = root;
  for (const part of entry.path.split('/')) {
    file = path.join(file, part);
    try { if (fs.lstatSync(file).isSymbolicLink()) { errors.push(label + ' must not traverse a symlink'); return ''; } }
    catch { errors.push(label + ' is missing: ' + entry.path); return ''; }
  }
  try {
    if (!fs.statSync(file).isFile()) throw new Error('not a file');
    const body = fs.readFileSync(file, 'utf8');
    if (!body.trim()) errors.push(label + ' is empty: ' + entry.path);
    if (entry.anchor !== undefined && (!text(entry.anchor) || !body.includes(entry.anchor))) errors.push(label + ' anchor is absent: ' + entry.path);
    return body;
  } catch { errors.push(label + ' is not a readable file: ' + entry.path); return ''; }
}

export function validateUpstreamCapabilities(root = defaultRoot, options = {}) {
  const errors = [];
  const blockers = [];
  let registry, routes, activeDevSkills;
  try {
    registry = readJSON(path.join(root, 'config/upstream-capabilities.json'));
    routes = readJSON(path.join(root, 'config/aib-routes.json'));
    activeDevSkills = fs.readdirSync(path.join(root, 'skills'), { withFileTypes: true }).filter(entry => entry.isDirectory() && entry.name.startsWith('dev-')).map(entry => entry.name);
  } catch (error) { return { status: 'FAIL', errors: [error.message], skills: 0, validationScope: 'structural-traceability' }; }
  if (!object(registry) || registry.version !== '2.0') errors.push('upstream capability registry version must be 2.0');
  if (!object(routes) || !Array.isArray(routes.routes)) errors.push('route registry must contain routes');
  if (JSON.stringify(registry?.policy?.dispositions) !== JSON.stringify(dispositions)) errors.push('disposition policy must use the fixed six-value vocabulary');
  if (!sha(registry?.audit?.baseRevision)) errors.push('audit requires the exact AIB baseRevision');
  const repositoryRoot = options.repositoryRoot || path.resolve(root, '../..');
  const checkTestFiles = fs.existsSync(path.join(repositoryRoot, 'tests/aib-core'));
  if (options.requireTests && !checkTestFiles) errors.push('repository test files are required for this audit');
  const sourceMap = new Map();
  if (!Array.isArray(registry?.sources) || !registry.sources.length) errors.push('registry requires pinned implementation sources');
  for (const source of array(registry?.sources)) {
    if (!object(source) || !text(source.id)) { errors.push('source requires a stable id'); continue; }
    if (sourceMap.has(source.id)) errors.push('duplicate source: ' + source.id);
    sourceMap.set(source.id, source);
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(source.repository || '')) errors.push(source.id + ' requires repository owner/name');
    if (!sha(source.revision) || !sha(source.blobSha)) errors.push(source.id + ' requires exact revision and blob SHA');
    if (!safeRelative(source.path)) errors.push(source.id + ' requires safe upstream path');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(source.readAt || '') || Number.isNaN(Date.parse(source.readAt))) errors.push(source.id + ' requires a valid read date');
    const url = 'https://github.com/' + source.repository + '/blob/' + source.revision + '/' + source.path;
    if (source.url !== url) errors.push(source.id + ' URL must identify its exact pinned source');
  }
  const entries = array(registry?.skills);
  if (!entries.length) errors.push('registry requires nonempty Skill entries');
  const routeNames = new Set(array(routes?.routes).map(route => route?.name));
  const active = new Set(activeDevSkills);
  const seen = new Set();
  let capabilityCount = 0;
  for (const entry of entries) {
    if (!object(entry) || !/^dev-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.skill || '')) { errors.push('registry entries require a safe dev-* Skill name'); continue; }
    const skill = entry.skill;
    if (seen.has(skill)) errors.push('duplicate Skill entry: ' + skill);
    seen.add(skill);
    if (!active.has(skill)) errors.push(skill + ' is not an active dev Skill');
    if (!routeNames.has(skill)) errors.push(skill + ' has no native route');
    const skillText = artifact(root, { path: 'skills/' + skill + '/SKILL.md' }, skill, errors);
    const sourceText = artifact(root, { path: 'skills/' + skill + '/source-record.md' }, skill + ' provenance', errors);
    let recordedIds;
    try { recordedIds = JSON.parse(sourceText.match(/<!-- aib-capability-ids: (\[[^\n]*\]) -->/)?.[1] || 'null'); } catch {}
    const declaredIds = array(entry.capabilities).map(capability => capability?.id).sort();
    if (!Array.isArray(recordedIds) || recordedIds.some(id => !text(id)) || JSON.stringify([...recordedIds].sort()) !== JSON.stringify(declaredIds)) errors.push(skill + ' capability inventory differs from its reviewed source record');
    if (!Array.isArray(entry.sources) || !entry.sources.length) errors.push(skill + ' requires pinned source references');
    const declaredSources = new Set(array(entry.sources));
    if (declaredSources.size !== array(entry.sources).length) errors.push(skill + ' has duplicate source references');
    let recordedSources;
    try { recordedSources = parseContractJSON(sourceText.match(/<!-- aib-source-ids: (\[[^\n]*\]) -->/)?.[1] || 'null'); } catch {}
    if (!Array.isArray(recordedSources) || recordedSources.some(id => !text(id)) || JSON.stringify([...recordedSources].sort()) !== JSON.stringify([...declaredSources].sort())) errors.push(skill + ' source inventory differs from its reviewed source record');
    for (const id of declaredSources) {
      const source = sourceMap.get(id);
      if (!source) { errors.push(skill + ' has unknown source ' + id); continue; }
      if (![source.repository, source.path, source.revision].every(value => sourceText.includes(value))) errors.push(skill + ' source record omits the pinned source ' + id);
    }
    if (!Array.isArray(entry.capabilities) || !entry.capabilities.length) errors.push(skill + ' must enumerate capabilities');
    const ids = new Set();
    for (const capability of array(entry.capabilities)) {
      capabilityCount++;
      if (!object(capability) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(capability.id || '')) { errors.push(skill + ' capability requires a stable safe id'); continue; }
      const label = skill + '/' + capability.id;
      if (ids.has(capability.id)) errors.push('duplicate capability: ' + label);
      ids.add(capability.id);
      if (!dispositions.includes(capability.disposition)) errors.push(label + ' has invalid disposition');
      if (!text(capability.title) || !text(capability.rationale)) errors.push(label + ' requires capability detail and a disposition rationale');
      if (!kinds.includes(capability.implementationKind)) errors.push(label + ' must distinguish Agent workflow, runtime, and Provider boundary');
      if (!Array.isArray(capability.sourceRefs) || !capability.sourceRefs.length || capability.sourceRefs.some(id => !declaredSources.has(id))) errors.push(label + ' must reference declared pinned sources');
      if (!['none', 'P0', 'P1', 'P2', 'P3'].includes(capability.priority)) errors.push(label + ' has invalid priority');
      if (typeof capability.gap !== 'string') errors.push(label + ' requires an explicit gap field');
      if (capability.disposition === 'missing' && (!text(capability.gap) || capability.priority === 'none')) errors.push(label + ' missing capability needs a prioritized gap');
      if (['P0', 'P1'].includes(capability.priority) && text(capability.gap)) blockers.push({ skill, capability: capability.id, priority: capability.priority, gap: capability.gap });
      // This registry is not a host execution ledger. Live results belong to an
      // immutable acceptance report for a specific host/version/candidate.
      if (capability.hostVerification !== 'NOT_RUN') errors.push(label + ' cannot self-certify host verification');
      const implementations = array(capability.implementations);
      if (!inactive.has(capability.disposition) && !implementations.length) errors.push(label + ' requires implementation files');
      let executable = false;
      for (const implementation of implementations) {
        artifact(root, implementation, label + ' implementation', errors);
        if (object(implementation) && /\.(?:mjs|cjs|js|py|sh)$/.test(implementation.path || '')) {
          executable = true;
          if (capability.implementationKind === 'runtime' && !inactive.has(capability.disposition) && !text(implementation.anchor)) errors.push(label + ' runtime implementation requires a nonempty code anchor');
        }
      }
      const tests = array(capability.tests);
      if (!inactive.has(capability.disposition) && !tests.length) errors.push(label + ' requires test references');
      for (const evidence of tests) {
        if (!object(evidence) || !['behavior', 'static'].includes(evidence.kind) || !/^tests\/aib-core\/[a-z0-9.-]+\.test\.mjs$/.test(evidence.path || '') || !text(evidence.anchor)) { errors.push(label + ' has invalid test reference'); continue; }
        if (checkTestFiles) artifact(repositoryRoot, evidence, label + ' test', errors);
      }
      if (capability.implementationKind === 'runtime' && !inactive.has(capability.disposition)) {
        if (!executable) errors.push(label + ' claims runtime without an executable implementation');
        if (!tests.some(evidence => evidence?.kind === 'behavior')) errors.push(label + ' runtime requires behavioral tests, not only headings');
      }
      if (capability.implementationKind === 'agent-workflow' && !skillText) errors.push(label + ' Agent workflow is missing its Skill');
    }
  }
  for (const skill of active) if (!seen.has(skill)) errors.push('active dev Skill is missing from registry: ' + skill);
  return {
    status: errors.length ? 'FAIL' : 'PASS', errors, blockers,
    skills: entries.length, activeDevSkills: active.size, sources: sourceMap.size, capabilities: capabilityCount,
    validationScope: 'structural-traceability',
    testReferences: checkTestFiles ? 'CHECKED' : 'NOT_RUN',
    testsExecuted: false, hostVerification: 'NOT_RUN',
    structuralGateReady: errors.length === 0 && blockers.length === 0,
  };
}

function main() {
  const rootArg = process.argv.find(arg => arg.startsWith('--root='));
  const result = validateUpstreamCapabilities(rootArg ? path.resolve(rootArg.slice(7)) : defaultRoot);
  console.log(JSON.stringify(result));
  process.exitCode = result.status === 'PASS' && result.structuralGateReady ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
