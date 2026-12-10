#!/usr/bin/env node
// Read-only machine checks for the dev-prototype/v1 baseline.
// Visual taste, product decisions, and host rendering remain human/host checks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REQUIRED = [
  'contractVersion', 'projectRef', 'prototypeVersion', 'question', 'entryPoint',
  'pages', 'states', 'events', 'responsive', 'visual', 'evidence', 'approval', 'next',
];
const NEXT_ROUTES = new Set(['dev-blueprint', 'dev-refine', 'artifact-draw', 'artifact-diag', 'dev-discover']);
const SCOPES = new Set(['product', 'surface', 'logic']);
const PAGE_ID = /^PAGE-[A-Za-z0-9][A-Za-z0-9._-]*$/;
const STATE_ID = /^STATE-[A-Za-z0-9][A-Za-z0-9._-]*$/;
const EVENT_ID = /^EVENT-[A-Za-z0-9][A-Za-z0-9._-]*$/;
const REQUIRED_VISUAL = ['hierarchy', 'tokens', 'components', 'interaction', 'content', 'accessibility'];
const TARGET_PROFILES = new Set(['pc', 'mobile-web', 'wechat-mini-program', 'dingtalk-mini-program']);
const OVERLAY_TYPES = new Set(['modal', 'dialog', 'drawer', 'popover', 'toast', 'confirm', 'alert', 'global-error']);
const OVERLAY_ID = /^OVERLAY-[A-Za-z0-9][A-Za-z0-9._-]*$/;
const VIEWPORT_ALIASES = new Map([
  ['mobile', 'mobile'], ['phone', 'mobile'], ['small', 'mobile'],
  ['tablet', 'tablet'], ['ipad', 'tablet'],
  ['laptop', 'laptop'], ['desktop', 'desktop'], ['wide-desktop', 'desktop'],
  ['wide', 'desktop'], ['large-desktop', 'desktop'],
]);

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && /\S/.test(value);
const list = value => Array.isArray(value);
const nonEmptyList = value => list(value) && value.length > 0;
const refValue = value => text(value) || (object(value) && Object.keys(value).length > 0);

function report(errors, extra = {}) {
  return {
    status: errors.length ? 'FAIL' : 'PASS',
    errors,
    validationScope: 'machine-contract',
    hostVerification: 'NOT_RUN',
    manualChecks: [
      'visual hierarchy and product fit',
      'browser rendering, keyboard flow, and responsive screenshots',
      'human approval and unresolved decision ownership',
    ],
    ...extra,
  };
}

function add(errors, condition, message) {
  if (!condition) errors.push(message);
}

function uniqueIds(items, field, pattern, label, errors) {
  const ids = new Set();
  if (!list(items)) return ids;
  items.forEach((item, index) => {
    const id = object(item) ? item[field] : undefined;
    add(errors, text(id) && pattern.test(id), `${label}[${index}].${field} must match ${pattern}`);
    if (text(id)) {
      add(errors, !ids.has(id), `duplicate ${field}: ${id}`);
      ids.add(id);
    }
  });
  return ids;
}

function collectStateRefs(value) {
  if (!object(value)) return [];
  const refs = [];
  for (const key of ['resultingState', 'resultState', 'toState']) if (text(value[key])) refs.push(value[key]);
  for (const key of ['resultingStates', 'states', 'toStates']) if (list(value[key])) refs.push(...value[key].filter(text));
  return refs;
}

function viewportClasses(responsive) {
  const viewports = list(responsive) ? responsive : (object(responsive) ? responsive.viewports : undefined);
  if (!list(viewports)) return { viewports: undefined, classes: new Set() };
  const classes = new Set();
  for (const viewport of viewports) {
    if (!object(viewport)) continue;
    const raw = String(viewport.class ?? viewport.id ?? '').toLowerCase().trim();
    const normalized = VIEWPORT_ALIASES.get(raw) || (raw.includes('mobile') ? 'mobile' : raw.includes('tablet') ? 'tablet' : raw.includes('laptop') ? 'laptop' : raw.includes('wide') || raw.includes('desktop') ? 'desktop' : undefined);
    if (normalized) classes.add(normalized);
  }
  return { viewports, classes };
}

export function validatePrototype(value) {
  const errors = [];
  if (!object(value)) return report(['prototype baseline must be a JSON object']);

  for (const field of REQUIRED) add(errors, Object.hasOwn(value, field), `missing ${field}`);
  add(errors, value.contractVersion === 'dev-prototype/v1', 'contractVersion must be dev-prototype/v1');
  add(errors, refValue(value.projectRef), 'projectRef must be a nonblank string or object');
  add(errors, text(value.prototypeVersion), 'prototypeVersion must be a nonblank string');
  add(errors, text(value.question), 'question must be a nonblank string');
  add(errors, refValue(value.entryPoint), 'entryPoint must be a nonblank string or object');
  add(errors, NEXT_ROUTES.has(value.next), 'next must be one of dev-blueprint, dev-refine, artifact-draw, artifact-diag, dev-discover');
  if (value.scope !== undefined) add(errors, SCOPES.has(value.scope), 'scope must be product, surface, or logic');

  add(errors, nonEmptyList(value.pages), 'pages must be a non-empty array');
  add(errors, nonEmptyList(value.states), 'states must be a non-empty array');
  add(errors, nonEmptyList(value.events), 'events must be a non-empty array');
  add(errors, nonEmptyList(value.evidence), 'evidence must be a non-empty array');
  add(errors, object(value.visual), 'visual must be an object');
  add(errors, object(value.approval), 'approval must be an object');

  const pageIds = uniqueIds(value.pages, 'id', PAGE_ID, 'pages', errors);
  const stateIds = uniqueIds(value.states, 'id', STATE_ID, 'states', errors);
  const eventIds = uniqueIds(value.events, 'id', EVENT_ID, 'events', errors);

  if (list(value.pages)) value.pages.forEach((page, index) => {
    if (!object(page)) { errors.push(`pages[${index}] must be an object`); return; }
    add(errors, text(page.purpose), `pages[${index}].purpose must be nonblank`);
    add(errors, text(page.route), `pages[${index}].route must be nonblank`);
    const links = page.stateIds ?? page.states;
    if (links !== undefined) {
      add(errors, list(links), `pages[${index}].stateIds must be an array`);
      if (list(links)) for (const id of links) add(errors, stateIds.has(id), `pages[${index}] references unknown state ${id}`);
    }
  });

  if (list(value.states)) value.states.forEach((state, index) => {
    if (!object(state)) { errors.push(`states[${index}] must be an object`); return; }
    const pageId = state.pageId ?? state.page;
    add(errors, text(pageId) && pageIds.has(pageId), `states[${index}].pageId must reference a known page`);
    add(errors, text(state.family), `states[${index}].family must be nonblank`);
    if (state.actions !== undefined) add(errors, list(state.actions), `states[${index}].actions must be an array`);
  });

  if (list(value.events)) value.events.forEach((event, index) => {
    if (!object(event)) { errors.push(`events[${index}] must be an object`); return; }
    if (event.pageId !== undefined) add(errors, pageIds.has(event.pageId), `events[${index}].pageId must reference a known page`);
    const refs = collectStateRefs(event);
    add(errors, refs.length > 0, `events[${index}] must declare resultingState(s)`);
    for (const id of refs) add(errors, stateIds.has(id), `events[${index}] references unknown state ${id}`);
    if (event.reversible !== undefined) add(errors, typeof event.reversible === 'boolean', `events[${index}].reversible must be boolean`);
  });

  const responsive = viewportClasses(value.responsive);
  add(errors, object(value.responsive), 'responsive must be an object');
  add(errors, list(responsive.viewports), 'responsive.viewports must be an array');
  if (list(responsive.viewports)) {
    responsive.viewports.forEach((viewport, index) => add(errors, object(viewport) && text(viewport.id), `responsive.viewports[${index}] must have an id`));
    const missing = ['mobile', 'tablet', 'laptop', 'desktop'].filter(key => !responsive.classes.has(key));
    const outOfScope = object(value.responsive) && text(value.responsive.outOfScope);
    add(errors, missing.length === 0 || outOfScope, missing.length ? `responsive is missing viewport classes: ${missing.join(', ')}` : '');
  }

  for (const field of REQUIRED_VISUAL) add(errors, Object.hasOwn(value.visual || {}, field), `visual.${field} is required`);

  if (list(value.evidence)) value.evidence.forEach((item, index) => {
    const valid = text(item) || (object(item) && text(item.kind) && text(item.path));
    add(errors, valid, `evidence[${index}] must be a path/string or {kind,path}`);
  });

  const approval = value.approval;
  if (object(approval)) {
    if (approval.visualManifestSha256 !== undefined) add(errors, typeof approval.visualManifestSha256 === 'string' && /^[a-f0-9]{64}$/.test(approval.visualManifestSha256), 'approval.visualManifestSha256 must be SHA-256');
    add(errors, ['PENDING', 'APPROVED', 'REJECTED'].includes(approval.status), 'approval.status must be PENDING, APPROVED, or REJECTED');
    if (approval.status === 'APPROVED') {
      add(errors, text(approval.reviewer), 'APPROVED baseline requires approval.reviewer');
      add(errors, text(approval.approvedVersion), 'APPROVED baseline requires approval.approvedVersion');
      add(errors, approval.approvedVersion === value.prototypeVersion, 'approval.approvedVersion must equal prototypeVersion');
      add(errors, value.prototypeVersion !== '[UNVERSIONED]', 'APPROVED baseline cannot use [UNVERSIONED]');
    }
  }

  if (list(value.gates) && approval?.status === 'APPROVED') {
    for (const gate of value.gates) if (object(gate)) add(errors, !['BLOCKED', 'NOT_RUN'].includes(gate.status), `APPROVED baseline has unresolved gate ${gate.id || 'unknown'}`);
  }

  const warnings = [];
  if (value.targetProfiles !== undefined) {
    if (!list(value.targetProfiles) || value.targetProfiles.length === 0) errors.push('targetProfiles must be a non-empty array');
    else {
      const seenProfiles = new Set();
      for (const [index, profile] of value.targetProfiles.entries()) {
        if (!object(profile)) { errors.push('targetProfiles[' + index + '] must be an object'); continue; }
        if (!TARGET_PROFILES.has(profile.id)) errors.push('targetProfiles[' + index + '].id is unsupported');
        if (seenProfiles.has(profile.id)) errors.push('duplicate target profile: ' + profile.id);
        seenProfiles.add(profile.id);
        if (!['in-scope', 'planned', 'out-of-scope'].includes(profile.status)) errors.push('targetProfiles[' + index + '].status is invalid');
        if (!list(profile.viewportClasses) || !profile.viewportClasses.length) errors.push('targetProfiles[' + index + '].viewportClasses is required');
        if (!list(profile.restrictions) || !profile.restrictions.length) errors.push('targetProfiles[' + index + '].restrictions is required');
        if (!object(profile.capabilities)) errors.push('targetProfiles[' + index + '].capabilities is required');
      }
    }
  } else warnings.push('targetProfiles is absent; declare PC/mobile-web/WeChat/DingTalk scope before ui-fidelity verification');
  if (value.nativeDialogPolicy !== undefined && value.nativeDialogPolicy !== 'forbidden') errors.push('nativeDialogPolicy must be forbidden');
  if (value.overlayCatalog !== undefined) {
    if (!list(value.overlayCatalog) || value.overlayCatalog.length < 8) errors.push('overlayCatalog must declare all overlay families');
    const seenOverlayIds = new Set();
    const seenTypes = new Set();
    for (const [index, overlay] of (list(value.overlayCatalog) ? value.overlayCatalog.entries() : [])) {
      if (!object(overlay)) { errors.push('overlayCatalog[' + index + '] must be an object'); continue; }
      if (!OVERLAY_ID.test(String(overlay.id || ''))) errors.push('overlayCatalog[' + index + '].id must match OVERLAY-*');
      if (seenOverlayIds.has(overlay.id)) errors.push('duplicate overlay id: ' + overlay.id);
      seenOverlayIds.add(overlay.id);
      if (!OVERLAY_TYPES.has(overlay.type)) errors.push('overlayCatalog[' + index + '].type is unsupported');
      seenTypes.add(overlay.type);
      if (!['required', 'not-used', 'planned'].includes(overlay.status)) errors.push('overlayCatalog[' + index + '].status is invalid');
      for (const field of ['ownerPageId', 'trigger', 'visibleState', 'dismissal', 'focus', 'tokenRef']) if (!text(overlay[field])) errors.push('overlayCatalog[' + index + '].' + field + ' is required');
      if (!object(overlay.platformVariants)) errors.push('overlayCatalog[' + index + '].platformVariants is required');
    }
    for (const type of OVERLAY_TYPES) if (!seenTypes.has(type)) errors.push('overlay type is undeclared: ' + type);
  } else warnings.push('overlayCatalog is absent; declare modal/dialog/drawer/popover/toast/confirm/alert/global-error before ui-fidelity verification');
  const output = {
    pageCount: pageIds.size,
    stateCount: stateIds.size,
    eventCount: eventIds.size,
    viewportClasses: [...responsive.classes],
    ...(value.scope === undefined ? {} : { scope: value.scope }),
    warnings,
  };
  return report(errors, output);
}

export function validatePrototypeFile(file) {
  try {
    const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0));
    try {
      const stat = fs.fstatSync(fd);
      if (!stat.isFile() || stat.nlink !== 1 || stat.size > 4 * 1024 * 1024) throw new Error('invalid input file');
      return validatePrototype(JSON.parse(fs.readFileSync(fd, 'utf8')));
    } finally { fs.closeSync(fd); }
  } catch (error) {
    return report([`invalid prototype baseline JSON: ${error.message}`]);
  }
}

function parseArgs(argv) {
  let input;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') continue;
    if (arg === '--input' && argv[i + 1] && !argv[i + 1].startsWith('--') && !input) { input = argv[++i]; continue; }
    if (arg.startsWith('--input=') && arg.slice(8) && !input) { input = arg.slice(8); continue; }
    throw new Error('usage: validate-prototype.mjs --input <prototype-baseline.json> [--json]');
  }
  if (!input) throw new Error('usage: validate-prototype.mjs --input <prototype-baseline.json> [--json]');
  return input;
}

function main(argv = process.argv.slice(2)) {
  let result;
  try { result = validatePrototypeFile(path.resolve(parseArgs(argv))); }
  catch (error) { result = report([error.message]); }
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (result.status !== 'PASS') process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
