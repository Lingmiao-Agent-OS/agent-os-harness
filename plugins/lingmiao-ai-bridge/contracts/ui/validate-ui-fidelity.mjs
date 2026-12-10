#!/usr/bin/env node
// Read-only mechanical checks for ui-fidelity/v1.
// Browser replay and target-host execution remain dev-verify evidence.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyVisualLoopBundle } from './visual-fidelity-loop.mjs';

const MAX_FILE_BYTES = 4 * 1024 * 1024;
const PROFILES = new Set(['pc', 'mobile-web', 'wechat-mini-program', 'dingtalk-mini-program']);
const OVERLAY_TYPES = new Set(['modal', 'dialog', 'drawer', 'popover', 'toast', 'confirm', 'alert', 'global-error']);
const PAGE_ID = /^PAGE-[A-Za-z0-9][A-Za-z0-9._-]*$/;
const STATE_ID = /^STATE-[A-Za-z0-9][A-Za-z0-9._-]*$/;
const EVENT_ID = /^EVENT-[A-Za-z0-9][A-Za-z0-9._-]*$/;
const OVERLAY_ID = /^OVERLAY-[A-Za-z0-9][A-Za-z0-9._-]*$/;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && /\S/.test(value);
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

function report(issues, extra = {}) {
  return {
    status: issues.length ? 'FAIL' : 'PASS',
    validationScope: 'ui-fidelity-contract-mechanics',
    hostVerification: 'NOT_RUN',
    issues,
    errors: issues.map(item => item.message),
    manualChecks: [
      'browser replay against the named prototype and implementation targets',
      'visual comparison at every in-scope profile and viewport',
      'human review of hierarchy, motion, and product fit',
      'mini-program build and host verification',
    ],
    ...extra,
  };
}

function requireText(value, label, issues) {
  if (!text(value)) issues.push(issue('MISSING_FIELD', label + ' must be a nonblank string', { field: label }));
}
function requireArray(value, label, issues) {
  if (!Array.isArray(value) || value.length === 0) issues.push(issue('MISSING_ARRAY', label + ' must be a non-empty array', { field: label }));
}
function uniqueIds(items, key, label, issues) {
  const ids = new Set();
  for (const [index, item] of (Array.isArray(items) ? items : []).entries()) {
    const id = object(item) ? item[key] : undefined;
    if (!text(id)) issues.push(issue('INVALID_ID', label + '[' + index + '].' + key + ' must be nonblank'));
    else if (ids.has(id)) issues.push(issue('DUPLICATE_ID', label + ' contains duplicate ' + id, { id }));
    else ids.add(id);
  }
  return ids;
}
function collectPrototypeIds(value) {
  const result = { PAGE: new Set(), STATE: new Set(), EVENT: new Set() };
  for (const [family, kind] of [['pages', 'PAGE'], ['states', 'STATE'], ['events', 'EVENT']]) {
    for (const item of Array.isArray(value?.[family]) ? value[family] : []) {
      if (object(item) && text(item.id)) result[kind].add(item.id.toUpperCase());
    }
  }
  return result;
}

export function validateUiFidelity(value, options = {}) {
  const issues = [];
  const warnings = [];
  if (!object(value)) return report([issue('INVALID_ROOT', 'UI fidelity contract must be an object')]);
  const required = ['contractVersion', 'prototypeVersion', 'targetProfiles', 'implementationRefs', 'fixtures', 'replay', 'overlayCatalog', 'visualEvidence', 'approval'];
  for (const field of required) if (!Object.hasOwn(value, field)) issues.push(issue('MISSING_FIELD', 'missing ' + field, { field }));
  if (value.contractVersion !== 'ui-fidelity/v1') issues.push(issue('INVALID_VERSION', 'contractVersion must be ui-fidelity/v1'));
  const allowed = new Set([...required, 'prototypeBaselineRef', 'nativeDialogPolicy']);
  for (const key of Object.keys(value)) if (!allowed.has(key)) issues.push(issue('UNKNOWN_FIELD', 'unknown UI fidelity field: ' + key, { field: key }));
  if (Object.hasOwn(value, 'nativeDialogPolicy') && value.nativeDialogPolicy !== 'forbidden') issues.push(issue('NATIVE_DIALOG_POLICY', 'nativeDialogPolicy must be forbidden'));
  requireText(value.prototypeVersion, 'prototypeVersion', issues);

  requireArray(value.targetProfiles, 'targetProfiles', issues);
  const profileIds = uniqueIds(value.targetProfiles, 'id', 'targetProfiles', issues);
  for (const profile of PROFILES) if (!profileIds.has(profile)) issues.push(issue('PROFILE_UNDECLARED', 'target profile must be explicitly declared: ' + profile, { profile }));
  for (const [index, profile] of (Array.isArray(value.targetProfiles) ? value.targetProfiles : []).entries()) {
    if (!object(profile)) { issues.push(issue('INVALID_PROFILE', 'targetProfiles[' + index + '] must be an object')); continue; }
    if (!PROFILES.has(profile.id)) issues.push(issue('UNKNOWN_PROFILE', 'unsupported target profile: ' + profile.id));
    if (!['in-scope', 'planned', 'out-of-scope'].includes(profile.status)) issues.push(issue('INVALID_PROFILE_STATUS', 'invalid target profile status: ' + profile.status));
    requireArray(profile.viewportClasses, 'targetProfiles[' + index + '].viewportClasses', issues);
    requireArray(profile.restrictions, 'targetProfiles[' + index + '].restrictions', issues);
    if (!object(profile.capabilities)) issues.push(issue('MISSING_CAPABILITIES', 'target profile capabilities must be an object', { profile: profile.id }));
  }

  requireArray(value.implementationRefs, 'implementationRefs', issues);
  const pageIds = uniqueIds(value.implementationRefs, 'pageId', 'implementationRefs', issues);
  for (const [index, ref] of (Array.isArray(value.implementationRefs) ? value.implementationRefs : []).entries()) {
    if (!object(ref)) continue;
    if (!PAGE_ID.test(String(ref.pageId || ''))) issues.push(issue('INVALID_PAGE_ID', 'implementationRefs[' + index + '].pageId must be PAGE-*'));
    requireText(ref.route, 'implementationRefs[' + index + '].route', issues);
    requireText(ref.component, 'implementationRefs[' + index + '].component', issues);
    requireText(ref.tokenSource, 'implementationRefs[' + index + '].tokenSource', issues);
    for (const [field, pattern] of [['stateIds', STATE_ID], ['eventIds', EVENT_ID]]) {
      requireArray(ref[field], 'implementationRefs[' + index + '].' + field, issues);
      for (const id of Array.isArray(ref[field]) ? ref[field] : []) if (!text(id) || !pattern.test(id)) issues.push(issue('INVALID_REFERENCE_ID', field + ' contains invalid ID ' + id));
    }
  }

  if (!object(value.fixtures)) issues.push(issue('MISSING_OBJECT', 'fixtures must be an object'));
  if (object(value.fixtures)) {
    requireText(value.fixtures.seed, 'fixtures.seed', issues);
    requireText(value.fixtures.contentProfile, 'fixtures.contentProfile', issues);
  }
  if (!object(value.replay)) issues.push(issue('MISSING_OBJECT', 'replay must be an object'));
  else {
    requireArray(value.replay.flows, 'replay.flows', issues);
    const flowIds = uniqueIds(value.replay.flows, 'id', 'replay.flows', issues);
    for (const [index, flow] of (Array.isArray(value.replay.flows) ? value.replay.flows : []).entries()) {
      if (!object(flow)) continue;
      if (!PROFILES.has(flow.profile)) issues.push(issue('UNKNOWN_REPLAY_PROFILE', 'replay flow uses unsupported profile ' + flow.profile));
      if (!PAGE_ID.test(String(flow.pageId || ''))) issues.push(issue('INVALID_REPLAY_PAGE', 'replay flow pageId must be PAGE-*'));
      requireArray(flow.steps, 'replay.flows[' + index + '].steps', issues);
      for (const [stepIndex, step] of (Array.isArray(flow.steps) ? flow.steps : []).entries()) {
        if (!object(step) || !EVENT_ID.test(String(step.eventId || '')) || !STATE_ID.test(String(step.expectedStateId || ''))) {
          issues.push(issue('INVALID_REPLAY_STEP', 'replay step ' + index + ':' + stepIndex + ' must contain EVENT-* and STATE-* IDs'));
        }
      }
    }
  }

  requireArray(value.overlayCatalog, 'overlayCatalog', issues);
  const overlayIds = uniqueIds(value.overlayCatalog, 'id', 'overlayCatalog', issues);
  const seenTypes = new Set();
  for (const [index, overlay] of (Array.isArray(value.overlayCatalog) ? value.overlayCatalog : []).entries()) {
    if (!object(overlay)) { issues.push(issue('INVALID_OVERLAY', 'overlayCatalog[' + index + '] must be an object')); continue; }
    if (!OVERLAY_ID.test(String(overlay.id || ''))) issues.push(issue('INVALID_OVERLAY_ID', 'overlayCatalog[' + index + '].id must be OVERLAY-*'));
    if (!OVERLAY_TYPES.has(overlay.type)) issues.push(issue('UNKNOWN_OVERLAY_TYPE', 'unsupported overlay type ' + overlay.type));
    seenTypes.add(overlay.type);
    if (!['required', 'not-used', 'planned'].includes(overlay.status)) issues.push(issue('INVALID_OVERLAY_STATUS', 'invalid overlay status ' + overlay.status));
    for (const field of ['ownerPageId', 'trigger', 'visibleState', 'dismissal', 'focus', 'tokenRef']) requireText(overlay[field], 'overlayCatalog[' + index + '].' + field, issues);
    if (!object(overlay.platformVariants)) issues.push(issue('MISSING_PLATFORM_VARIANTS', 'overlay requires platformVariants', { id: overlay.id }));
  }
  for (const type of OVERLAY_TYPES) if (!seenTypes.has(type)) issues.push(issue('OVERLAY_UNDECLARED', 'overlay type must be explicitly declared: ' + type, { type }));

  requireArray(value.visualEvidence, 'visualEvidence', issues);
  for (const [index, evidence] of (Array.isArray(value.visualEvidence) ? value.visualEvidence : []).entries()) {
    if (!object(evidence)) { issues.push(issue('INVALID_EVIDENCE', 'visualEvidence[' + index + '] must be an object')); continue; }
    for (const field of ['id', 'profile', 'viewport', 'baselineRef', 'implementationRef', 'comparison', 'status']) requireText(evidence[field], 'visualEvidence[' + index + '].' + field, issues);
    if (text(evidence.profile) && !PROFILES.has(evidence.profile)) issues.push(issue('UNKNOWN_EVIDENCE_PROFILE', 'visual evidence uses unsupported profile ' + evidence.profile));
  }

  if (!object(value.approval) || !['PENDING', 'APPROVED', 'REJECTED'].includes(value.approval.status)) issues.push(issue('INVALID_APPROVAL', 'approval.status must be PENDING, APPROVED, or REJECTED'));
  if (value.approval?.status === 'APPROVED') {
    if (!text(value.approval.reviewer) || !text(value.approval.approvedVersion)) issues.push(issue('APPROVAL_METADATA_REQUIRED', 'APPROVED contract requires reviewer and approvedVersion'));
    if (value.approval.approvedVersion !== value.prototypeVersion) issues.push(issue('APPROVAL_VERSION_MISMATCH', 'approvedVersion must equal prototypeVersion'));
    const inScope = (value.targetProfiles || []).filter(item => item.status === 'in-scope').map(item => item.id);
    for (const profile of inScope) if (!(value.visualEvidence || []).some(item => item.profile === profile && item.status === 'PASS')) issues.push(issue('APPROVED_EVIDENCE_REQUIRED', 'APPROVED contract requires PASS evidence for ' + profile, { profile }));
  }

  if (options.prototypeBaseline) {
    try {
      const baseline = JSON.parse(readBounded(options.prototypeBaseline, 'prototypeBaseline').text);
      const ids = collectPrototypeIds(baseline);
      for (const ref of Array.isArray(value.implementationRefs) ? value.implementationRefs : []) {
        if (text(ref.pageId) && !ids.PAGE.has(ref.pageId.toUpperCase())) issues.push(issue('UNKNOWN_PROTOTYPE_REFERENCE', 'implementation references unknown page ' + ref.pageId));
        for (const id of [...(ref.stateIds || []), ...(ref.eventIds || [])]) {
          const kind = String(id).split('-')[0].toUpperCase();
          if (!ids[kind]?.has(String(id).toUpperCase())) issues.push(issue('UNKNOWN_PROTOTYPE_REFERENCE', 'implementation references unknown prototype ID ' + id));
        }
      }
      for (const overlay of Array.isArray(value.overlayCatalog) ? value.overlayCatalog : []) {
        if (PAGE_ID.test(String(overlay.ownerPageId || '')) && !ids.PAGE.has(overlay.ownerPageId.toUpperCase())) issues.push(issue('UNKNOWN_PROTOTYPE_REFERENCE', 'overlay references unknown page ' + overlay.ownerPageId));
        if (STATE_ID.test(String(overlay.visibleState || '')) && !ids.STATE.has(overlay.visibleState.toUpperCase())) issues.push(issue('UNKNOWN_PROTOTYPE_REFERENCE', 'overlay references unknown state ' + overlay.visibleState));
      }
    } catch (error) {
      issues.push(issue('INVALID_PROTOTYPE_BASELINE', error.message));
    }
  }

  for (const sourceFile of options.sourceFiles || []) {
    try {
      const source = readBounded(sourceFile, 'source');
      if (/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/.test(source.text)) issues.push(issue('NATIVE_DIALOG_CALL', 'source contains forbidden native alert/confirm/prompt call', { file: source.path }));
    } catch (error) {
      issues.push(issue('SOURCE_READ_FAILED', error.message, { file: sourceFile }));
    }
  }

  const inScopeProfiles = (Array.isArray(value.targetProfiles) ? value.targetProfiles : []).filter(item => item?.status === 'in-scope').map(item => item.id);
  if (options.phase === 'verify') {
    for (const profile of inScopeProfiles) if (!(value.visualEvidence || []).some(item => item.profile === profile && item.status === 'PASS')) issues.push(issue('VISUAL_EVIDENCE_REQUIRED', 'verify phase requires PASS evidence for ' + profile, { profile }));
  } else if (!inScopeProfiles.length) warnings.push(issue('NO_IN_SCOPE_PROFILE', 'no target profile is currently in-scope'));
  let visualLoop;
  if (['build', 'verify'].includes(options.phase) && inScopeProfiles.some(p => p === 'pc' || p === 'mobile-web')) {
    if (!text(options.root) || !text(options.visualLoop)) issues.push(issue('VISUAL_LOOP_REQUIRED', 'Web build/verify requires --root and --visual-loop retained evidence; platform-only PASS is insufficient'));
    else try {
      const baseline = options.prototypeBaseline ? JSON.parse(readBounded(options.prototypeBaseline, 'prototypeBaseline').text) : undefined;
      visualLoop = verifyVisualLoopBundle({root:options.root,bundleRef:options.visualLoop,candidate:options.candidate,contract:value,baseline,phase:options.phase});
    } catch (error) { issues.push(issue('VISUAL_LOOP_BLOCKED', error.message)); }
  }
  return report(issues, { warnings, profiles: inScopeProfiles, pageCount: pageIds.size, overlayCount: overlayIds.size, ...(visualLoop ? { visualLoop } : {}) });
}

export function validateUiFidelityFile(file, options = {}) {
  try {
    return validateUiFidelity(JSON.parse(readBounded(file, 'input').text), options);
  } catch (error) {
    return report([issue('INVALID_INPUT', error.message)]);
  }
}

function parseOptions(argv) {
  const options = { phase: 'contract', sourceFiles: [] };
  const seen = new Set();
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === '--json') continue;
    const equals = arg.indexOf('=');
    const name = arg.slice(2, equals < 0 ? undefined : equals);
    let value = equals < 0 ? undefined : arg.slice(equals + 1);
    if (['input','prototype-baseline','phase','source','root','visual-loop','candidate'].includes(name)) {
      if (value === undefined) value = argv[++index];
      const key = name === 'prototype-baseline' ? 'prototypeBaseline' : name === 'visual-loop' ? 'visualLoop' : name;
      if (!value || (key !== 'source' && seen.has(key))) throw new Error('INVALID_ARGUMENTS');
      if (key === 'source') options.sourceFiles.push(value); else { seen.add(key); options[key] = value; }
      continue;
    }
    if (name === 'help') { options.help = true; continue; }
    throw new Error('INVALID_ARGUMENTS');
  }
  if (!options.input && !options.help) throw new Error('INPUT_REQUIRED');
  if (!['contract', 'build', 'verify'].includes(options.phase)) throw new Error('INVALID_ARGUMENTS');
  return options;
}

export function main(argv = process.argv.slice(2)) {
  let result;
  try {
    const options = parseOptions(argv);
    if (options.help) {
      console.log('Usage: validate-ui-fidelity.mjs --input <ui-fidelity.json> [--prototype-baseline <file>] [--source <file>] [--phase contract|build|verify] [--root <project> --visual-loop <relative-ref> --candidate <sha>] [--json]');
      return 0;
    }
    result = validateUiFidelityFile(options.input, options);
  } catch (error) {
    result = report([issue(error.message === 'INPUT_REQUIRED' ? 'INPUT_REQUIRED' : 'INVALID_ARGUMENTS', error.message)]);
  }
  process.stdout.write(JSON.stringify(result, null, 2) + '\\n');
  if (result.status !== 'PASS') process.exitCode = 1;
  return result.status === 'PASS' ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
