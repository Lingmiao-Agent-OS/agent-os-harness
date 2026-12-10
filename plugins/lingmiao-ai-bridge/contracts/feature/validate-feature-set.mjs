#!/usr/bin/env node
// Read-only mechanical checks for a Feature boundary and its documentation impact.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { extractFeatureSpec, validateFeature, extractFeatureLinks, featureSourceDigest, featureIds } from './validate-feature.mjs';
import { parseContractJSON } from '../../scripts/lib/contract-json.mjs';
import { validatePrototype } from '../ui/validate-prototype.mjs';
import { validateUiFidelity } from '../ui/validate-ui-fidelity.mjs';
import { validateBlueprintContract } from '../../skills/dev-blueprint/scripts/validate-blueprint-contract.mjs';

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const PROTOTYPE_ID_RE = /\b(?:PAGE|STATE|EVENT)-[A-Za-z0-9][A-Za-z0-9._-]*\b/g;
const IMPACT_ENUM = new Set(['none', 'readme', 'changelog', 'adr', 'api', 'ops', 'security']);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const issue = (code, message, details = {}) => ({ code, message, ...details });

function readBounded(file, label) {
  const resolved = path.resolve(file);
  let fd;
  try {
    fd = fs.openSync(resolved, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0));
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > MAX_FILE_BYTES) throw new Error('invalid file type, link count, or size');
    return { path: resolved, text: fs.readFileSync(fd, 'utf8') };
  } catch (error) {
    throw new Error(label + ': ' + (error.code || error.message || 'unreadable'));
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

function unquote(value) {
  const raw = String(value ?? '').trim();
  if (raw.startsWith('"') && raw.endsWith('"')) {
    try { return JSON.parse(raw); } catch { throw new Error('invalid quoted value'); }
  }
  if (raw.startsWith("'") && raw.endsWith("'")) return raw.slice(1, -1).replace(/''/g, "'");
  return raw;
}

function parseImpactDocument(input) {
  const content = input.replace(/^\uFEFF/, '');
  if (content.trimStart().startsWith('{')) {
    try {
      const value = JSON.parse(content);
      if (!object(value)) throw new Error('impact contract must be an object');
      return { value, body: content };
    } catch { throw new Error('invalid docs-impact contract'); }
  }
  const frontmatter = content.match(/^\s*---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  const source = frontmatter ? frontmatter[1] : '';
  const body = frontmatter ? content.slice(frontmatter[0].length) : content;
  const value = Object.create(null);
  let activeArray;
  for (const line of source.split(/\r?\n/)) {
    if (/^\s*(?:#.*)?$/.test(line)) continue;
    const item = line.match(/^\s*-\s+(.*)$/);
    if (item) {
      if (!activeArray) throw new Error('impact array item has no owning field');
      value[activeArray].push(unquote(item[1]));
      continue;
    }
    const field = line.match(/^([A-Za-z][A-Za-z0-9_-]*):(?:\s+(.*))?$/);
    if (!field) throw new Error('unsupported docs-impact contract');
    const key = field[1];
    if (Object.hasOwn(value, key)) throw new Error('duplicate docs-impact field');
    activeArray = undefined;
    const raw = field[2]?.trim() ?? '';
    if (!raw) {
      if (!['affectedPaths', 'affectedDocuments'].includes(key)) throw new Error('empty docs-impact field');
      value[key] = [];
      activeArray = key;
    } else if (raw.startsWith('[') || raw.startsWith('{')) {
      try { value[key] = JSON.parse(raw); } catch { throw new Error('invalid docs-impact value'); }
    } else value[key] = unquote(raw);
  }
  return { value, body };
}

function normalizeList(value) {
  if (Array.isArray(value)) return value.filter(text);
  if (text(value)) return value.split(/[,\n]/).map(item => item.trim()).filter(Boolean);
  return [];
}

function collectPrototypeIds(value) {
  const result = { PAGE: new Set(), STATE: new Set(), EVENT: new Set() };
  for (const family of ['pages', 'states', 'events']) {
    if (!Array.isArray(value?.[family])) continue;
    for (const item of value[family]) {
      if (!object(item) || !text(item.id)) continue;
      const kind = item.id.split('-')[0].toUpperCase();
      if (result[kind]) result[kind].add(item.id.toUpperCase());
    }
  }
  return result;
}

function parseOptions(argv) {
  const options = { json: false };
  const names = new Map([
    ['boundary', 'boundary'],
    ['spec', 'spec'],
    ['ui-fidelity', 'uiFidelity'],
    ['blueprint', 'blueprint'],
    ['discovery', 'discovery'], ['open-questions','openQuestions'], ['mvp','mvp'], ['architecture','architecture'], ['prd','prd'], ['brief','brief'],
    ['docs-impact', 'docsImpact'],
    ['feature-map', 'featureMap'],
    ['prototype-baseline', 'prototype'],
    ['prototype', 'prototype'],
  ]);
  const seen = new Set();
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--json') { options.json = true; continue; }
    const equal = arg.indexOf('=');
    const name = arg.slice(2, equal < 0 ? undefined : equal);
    let value = equal < 0 ? undefined : arg.slice(equal + 1);
    if (names.has(name)) {
      const key = names.get(name);
      if (value === undefined && argv[index + 1] && !argv[index + 1].startsWith('--')) value = argv[++index];
      if (!value || seen.has(key)) throw new Error('INVALID_ARGUMENTS');
      seen.add(key);
      options[key] = value;
      continue;
    }
    if (name === 'help') { options.help = true; continue; }
    throw new Error('INVALID_ARGUMENTS');
  }
  if (options.help) return options;
  if ((!options.spec && ['uiFidelity','blueprint','discovery','openQuestions','mvp','architecture','prd','brief'].some(key=>options[key])) || !options.boundary || !options.docsImpact) throw new Error('INPUT_REQUIRED');
  return options;
}

function report(issues, extra = {}) {
  return {
    status: issues.length ? 'FAIL' : 'PASS',
    validationScope: 'feature-boundary-set-mechanics',
    hostVerification: 'NOT_RUN',
    issues,
    ...extra,
  };
}

export function validateFeatureBoundarySet({ files = {}, prototypeBaseline } = {}) {
  const issues = [];
  const loaded = {};
  for (const [key, file] of Object.entries({
    boundary: files.boundary,
    docsImpact: files.docsImpact,
    featureMap: files.featureMap,
  })) {
    if (!file) {
      if (key !== 'featureMap') issues.push(issue('MISSING_FILE', key + ' artifact path is required', { artifact: key }));
      continue;
    }
    try { loaded[key] = readBounded(file, key); }
    catch (error) { issues.push(issue('MISSING_FILE', error.message, { artifact: key })); }
  }
  if (prototypeBaseline) {
    try { loaded.prototype = readBounded(prototypeBaseline, 'prototypeBaseline'); }
    catch (error) { issues.push(issue('MISSING_FILE', error.message, { artifact: 'prototypeBaseline' })); }
  }
  if (issues.some(item => item.code === 'MISSING_FILE' && item.artifact !== 'featureMap')) {
    return report(issues, { files: Object.fromEntries(Object.entries(loaded).map(([key, value]) => [key, value.path])) });
  }

  let featureValue;
  let boundaryValidation;
  try {
    featureValue = extractFeatureSpec(loaded.boundary.text);
    boundaryValidation = validateFeature(featureValue, { body: loaded.boundary.text });
    if (boundaryValidation.status !== 'PASS') {
      issues.push(issue('INVALID_FEATURE_CONTRACT', 'feature-boundary contract failed machine validation', { errors: boundaryValidation.errors }));
    }
  } catch (error) {
    issues.push(issue('INVALID_FEATURE_CONTRACT', error.message));
  }

  let impact;
  let impactBody = '';
  try {
    const parsed = parseImpactDocument(loaded.docsImpact.text);
    impact = parsed.value;
    impactBody = parsed.body;
  } catch (error) {
    issues.push(issue('INVALID_DOCS_IMPACT', error.message));
  }

  if (featureValue && object(impact)) {
    for (const key of ['featureRef', 'contractVersion', 'docsImpact', 'owner', 'verification']) {
      if (!text(impact[key])) issues.push(issue('MISSING_DOCS_IMPACT_FIELD', 'docs-impact is missing ' + key, { field: key }));
    }
    if (text(featureValue.featureRef) && text(impact.featureRef) && featureValue.featureRef !== impact.featureRef) {
      issues.push(issue('FEATURE_REF_MISMATCH', 'featureRef differs between boundary and docs-impact', { boundary: featureValue.featureRef, docsImpact: impact.featureRef }));
    }
    if (text(featureValue.contractVersion) && text(impact.contractVersion) && featureValue.contractVersion !== impact.contractVersion) {
      issues.push(issue('CONTRACT_VERSION_MISMATCH', 'contractVersion differs between boundary and docs-impact'));
    }
    if (text(featureValue.docsImpact) && text(impact.docsImpact) && featureValue.docsImpact !== impact.docsImpact) {
      issues.push(issue('DOCS_IMPACT_MISMATCH', 'docsImpact differs between boundary and docs-impact', { boundary: featureValue.docsImpact, docsImpact: impact.docsImpact }));
    }
    if (text(impact.docsImpact) && !IMPACT_ENUM.has(impact.docsImpact)) {
      issues.push(issue('INVALID_DOCS_IMPACT', 'docs-impact uses an unsupported docsImpact value'));
    }
    const paths = normalizeList(impact.affectedPaths ?? impact.affectedDocuments);
    const reason = text(impact.reason) ? impact.reason : impactBody.match(/(?:reason|理由|不需要更新)[\s\S]{0,240}/i)?.[0];
    if (impact.docsImpact === 'none') {
      if (!text(reason)) issues.push(issue('DOCS_IMPACT_REASON_REQUIRED', 'docsImpact none requires search scope and a reason'));
    } else {
      if (!paths.length) issues.push(issue('DOCS_IMPACT_PATHS_REQUIRED', 'non-none docsImpact requires affected paths'));
    }
    if (!text(impact.verification)) issues.push(issue('DOCS_IMPACT_VERIFICATION_REQUIRED', 'docs-impact requires a checkable verification step'));
  }

  if (loaded.featureMap && featureValue?.featureRef) {
    if (!loaded.featureMap.text.includes(featureValue.featureRef)) {
      issues.push(issue('FEATURE_UNLINKED', 'featureRef is absent from the supplied feature map', { featureRef: featureValue.featureRef }));
    }
  }

  if (loaded.prototype && featureValue) {
    let baseline;
    try { baseline = JSON.parse(loaded.prototype.text); }
    catch { issues.push(issue('INVALID_PROTOTYPE_BASELINE', 'prototype baseline is not valid JSON')); }
    if (baseline) {
      const ids = collectPrototypeIds(baseline);
      const references = (loaded.boundary.text + '\n' + (loaded.docsImpact?.text ?? '')).match(PROTOTYPE_ID_RE) ?? [];
      for (const reference of new Set(references.map(item => item.toUpperCase()))) {
        const kind = reference.split('-')[0];
        if (!ids[kind]?.has(reference)) issues.push(issue('UNKNOWN_PROTOTYPE_REFERENCE', 'Feature references an undeclared prototype ID', { reference }));
      }
    }
  }

  const extra = {
    files: Object.fromEntries(Object.entries(loaded).map(([key, value]) => [key, value.path])),
    featureRef: featureValue?.featureRef ?? null,
    docsImpact: impact?.docsImpact ?? null,
    prototypeBaseline: loaded.prototype?.path ?? null,
  };
  return report(issues, extra);
}


// Extend the existing boundary-set gate rather than reimplementing its checks.
export function validateFeatureSpecSet({files = {}, prototypeBaseline} = {}) {
  const boundaryReport = validateFeatureBoundarySet({files,prototypeBaseline});
  const issues = [...boundaryReport.issues];
  const fail = (code,message) => issues.push(issue(code,message));
  let specDigest;
  try {
    const loaded = {};
    for (const [key,file] of Object.entries({...files,prototype:prototypeBaseline})) if (file) loaded[key]=readBounded(file,key);
    const spec=extractFeatureSpec(loaded.spec.text);
    const validation=validateFeature(spec,{body:loaded.spec.text,enhanced:true});
    if (validation.status!=='PASS') {
      fail('INVALID_SPEC','enhanced Feature Spec validation failed');
      return {...boundaryReport,status:'FAIL',validationScope:'feature-spec-set-mechanics',issues,specValidation:validation};
    }
    specDigest=validation.specDigest;
    const links=extractFeatureLinks(loaded.spec.text);
    const boundary=extractFeatureSpec(loaded.boundary.text);
    if (boundary.contractVersion!=='dev-refine/v1' || boundary.featureRef!==spec.featureRef) fail('SPEC_BOUNDARY_IDENTITY','Spec must inherit the same refined Feature');
    if (boundary.docsImpact!==spec.docsImpact) fail('SPEC_DOCS_IMPACT','Spec and boundary/docs-impact differ');
    const active=featureIds(spec), retired=new Set(links.retired.map(x=>x.id));
    for (const id of featureIds(boundary).keys()) if (!active.has(id) && !retired.has(id)) fail('BOUNDARY_ID_LOST','refined ID is neither active nor explicitly retired');
    const declared=new Map(links.sources.map(x=>[x.kind,x.sha256]));
    for (const [kind,digest] of declared) if (!loaded[kind] || featureSourceDigest(kind,loaded[kind].text)!==digest) fail('STALE_OR_MISSING_SOURCE','linked source is missing or stale: '+kind);
    for (const kind of Object.keys(loaded)) if (kind!=='spec'&&!declared.has(kind)) fail('UNBOUND_SOURCE','supplied source is not bound: '+kind);
    if (loaded.featureMap && !loaded.featureMap.text.split(/[^A-Za-z0-9._-]+/).some(token=>token===spec.featureRef || token===spec.featureRef+'.')) fail('FEATURE_MAP_IDENTITY','exact Feature identity is absent from map');
    let blueprint;
    if (loaded.blueprint) {
      blueprint=parseContractJSON(loaded.blueprint.text);
      if (validateBlueprintContract(blueprint).status!=='PASS') fail('INVALID_BLUEPRINT','linked Blueprint manifest failed validation');
    }
    if (links.prototype) {
      if (!loaded.prototype || !loaded.uiFidelity) fail('MISSING_UI_SOURCE','UI requires linked baseline and UI fidelity contract');
      else {
        const base=parseContractJSON(loaded.prototype.text), ui=parseContractJSON(loaded.uiFidelity.text);
        if (validatePrototype(base).status!=='PASS' || validateUiFidelity(ui,{prototypeBaseline:loaded.prototype.path}).status!=='PASS') fail('INVALID_UI_SOURCE','existing prototype/UI fidelity validator failed');
        if (base.prototypeVersion!==links.prototype.version || ui.prototypeVersion!==links.prototype.version || base.approval?.status!=='APPROVED' || base.approval?.approvedVersion!==links.prototype.version || ui.approval?.status==='REJECTED' || (ui.approval?.status==='APPROVED'&&ui.approval?.approvedVersion!==links.prototype.version)) fail('STALE_OR_UNAPPROVED_PROTOTYPE','prototype must be approved and UI must reference its version without rejection; implementation approval may be pending');
        if (blueprint && (blueprint.prototype?.status!=='present'||blueprint.prototype.prototypeVersion!==links.prototype.version)) fail('BLUEPRINT_PROTOTYPE_MISMATCH','Blueprint uses a different prototype version');
        const ids=collectPrototypeIds(base);
        const overlays=new Set((ui.overlayCatalog||[]).filter(x=>x.status==='required').map(x=>x.id));
        for (const id of links.prototype.refs) {
          const kind=id.split('-')[0];
          if (kind==='OVERLAY' ? !overlays.has(id) : !ids[kind]?.has(id.toUpperCase())) fail('UNKNOWN_SPEC_UI_REFERENCE','undeclared or inactive prototype/overlay reference');
        }
        const baseProfiles=new Map((base.targetProfiles||[]).map(x=>[x.id,x.status]));
        const uiProfiles=new Map((ui.targetProfiles||[]).map(x=>[x.id,x.status]));
        const scopeRank={'out-of-scope':0,planned:1,'in-scope':2};
        for (const profile of links.prototype.profiles) {
          const upstream=uiProfiles.get(profile.id);
          if (upstream===undefined || (baseProfiles.has(profile.id)&&baseProfiles.get(profile.id)!==upstream) || scopeRank[profile.status]>scopeRank[upstream] || (profile.status!==upstream&&!text(profile.reason))) fail('PROFILE_SCOPE_MISMATCH','profile scope was widened, omitted, narrowed without reason or disagrees with source');
        }
      }
    }
  } catch { fail('SPEC_SET_READ_FAILED','linked Feature set could not be read or parsed'); }
  return {...boundaryReport, status:issues.length?'FAIL':'PASS', validationScope:'feature-spec-set-mechanics',hostVerification:'NOT_RUN',issues,...(specDigest?{specDigest}:{})};
}

export function validateFeatureBoundarySetFromOptions(options) {
  if (options.spec) return validateFeatureSpecSet({files:Object.fromEntries(['boundary','docsImpact','featureMap','spec','uiFidelity','blueprint','discovery','openQuestions','mvp','architecture','prd','brief'].map(key=>[key,options[key]])),prototypeBaseline:options.prototype});
  return validateFeatureBoundarySet({
    files: { boundary: options.boundary, docsImpact: options.docsImpact, featureMap: options.featureMap },
    prototypeBaseline: options.prototype,
  });
}

function usage() {
  return 'Usage: validate-feature-set.mjs --boundary <file> --docs-impact <file> [--feature-map <file>] [--prototype-baseline <file>] [--spec <file> [--ui-fidelity <file>] [--blueprint <file>]] [--json]';
}

export function main(argv = process.argv.slice(2)) {
  let result;
  try {
    const options = parseOptions(argv);
    if (options.help) { console.log(usage()); return 0; }
    result = validateFeatureBoundarySetFromOptions(options);
  } catch (error) {
    result = report([issue(error.message === 'INPUT_REQUIRED' ? 'INPUT_REQUIRED' : 'INVALID_ARGUMENTS', error.message)]);
  }
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  if (result.status !== 'PASS') process.exitCode = 1;
  return result.status === 'PASS' ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
