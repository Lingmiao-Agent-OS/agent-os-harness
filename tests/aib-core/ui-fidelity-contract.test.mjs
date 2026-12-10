import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { validateUiFidelity, validateUiFidelityFile } from '../../plugins/lingmiao-ai-bridge/contracts/ui/validate-ui-fidelity.mjs';
import { buildReplayPlan } from '../../plugins/lingmiao-ai-bridge/contracts/ui/prototype-replay.mjs';

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'aib-ui-fidelity-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const profiles = [
    { id: 'pc', status: 'in-scope', viewportClasses: ['laptop', 'desktop'], capabilities: { hover: true, keyboard: true }, restrictions: ['no native dialog'] },
    { id: 'mobile-web', status: 'in-scope', viewportClasses: ['mobile', 'tablet'], capabilities: { hover: false, keyboard: false }, restrictions: ['safe-area and browser back'] },
    { id: 'wechat-mini-program', status: 'planned', viewportClasses: ['mobile', 'tablet'], capabilities: { hover: false, keyboard: false, pageStack: true }, restrictions: ['no arbitrary DOM or window history'] },
    { id: 'dingtalk-mini-program', status: 'out-of-scope', viewportClasses: ['mobile', 'tablet'], capabilities: { hover: false, keyboard: false, pageStack: true }, restrictions: ['platform adapter required'] }
  ];
  const overlays = ['modal', 'dialog', 'drawer', 'popover', 'toast', 'confirm', 'alert', 'global-error'].map(type => ({
    id: 'OVERLAY-' + type.toUpperCase().replace('-', '_'),
    type,
    status: ['drawer', 'popover'].includes(type) ? 'not-used' : 'required',
    ownerPageId: ['toast', 'alert', 'global-error'].includes(type) ? 'GLOBAL' : 'PAGE-HOME',
    trigger: 'EVENT-HOME-OPEN',
    visibleState: 'STATE-HOME-EMPTY',
    dismissal: 'close or recovery action',
    focus: 'first actionable control',
    tokenRef: 'tokens.overlay',
    platformVariants: { pc: 'shared web overlay', 'mobile-web': 'safe-area web overlay', 'wechat-mini-program': 'native view adapter', 'dingtalk-mini-program': 'native view adapter' }
  }));
  const value = {
    contractVersion: 'ui-fidelity/v1',
    prototypeVersion: 'prototype-v1',
    prototypeBaselineRef: 'docs/prototypes/home/prototype-baseline.json',
    targetProfiles: profiles,
    implementationRefs: [{ pageId: 'PAGE-HOME', route: '/home', component: 'src/pages/Home.tsx', stateIds: ['STATE-HOME-EMPTY'], eventIds: ['EVENT-HOME-OPEN'], tokenSource: 'src/styles/tokens.css' }],
    fixtures: { seed: 'fixture-seed-1', contentProfile: 'max-labels' },
    replay: { flows: [
      { id: 'FLOW-HOME-PC', profile: 'pc', pageId: 'PAGE-HOME', steps: [{ eventId: 'EVENT-HOME-OPEN', expectedStateId: 'STATE-HOME-EMPTY' }] },
      { id: 'FLOW-HOME-MOBILE', profile: 'mobile-web', pageId: 'PAGE-HOME', steps: [{ eventId: 'EVENT-HOME-OPEN', expectedStateId: 'STATE-HOME-EMPTY' }] }
    ] },
    overlayCatalog: overlays,
    nativeDialogPolicy: 'forbidden',
    visualEvidence: [
      { id: 'VE-PC', profile: 'pc', viewport: 'desktop', baselineRef: 'baseline/pc.png', implementationRef: 'impl/pc.png', comparison: 'perceptual diff with dynamic mask', status: 'NOT_RUN' },
      { id: 'VE-MOBILE', profile: 'mobile-web', viewport: 'mobile', baselineRef: 'baseline/mobile.png', implementationRef: 'impl/mobile.png', comparison: 'perceptual diff with dynamic mask', status: 'NOT_RUN' }
    ],
    approval: { status: 'PENDING' }
  };
  const input = path.join(root, 'ui-fidelity.json');
  const baseline = path.join(root, 'prototype.json');
  fs.writeFileSync(input, JSON.stringify(value));
  fs.writeFileSync(baseline, JSON.stringify({ pages: [{ id: 'PAGE-HOME' }], states: [{ id: 'STATE-HOME-EMPTY' }], events: [{ id: 'EVENT-HOME-OPEN' }] }));
  return { root, input, baseline, value };
}

test('valid contract keeps all target profiles and overlay families explicit', t => {
  const f = fixture(t);
  const result = validateUiFidelityFile(f.input, { prototypeBaseline: f.baseline });
  assert.equal(result.status, 'PASS', JSON.stringify(result));
  assert.equal(result.validationScope, 'ui-fidelity-contract-mechanics');
  assert.equal(result.hostVerification, 'NOT_RUN');
  assert.equal(result.overlayCount, 8);
  assert.deepEqual(result.profiles, ['pc', 'mobile-web']);
});

test('validator rejects silent platform omission and missing overlay type', t => {
  const f = fixture(t);
  f.value.targetProfiles = f.value.targetProfiles.filter(item => item.id !== 'wechat-mini-program');
  f.value.overlayCatalog = f.value.overlayCatalog.filter(item => item.type !== 'toast');
  fs.writeFileSync(f.input, JSON.stringify(f.value));
  const result = validateUiFidelityFile(f.input);
  assert.equal(result.status, 'FAIL');
  assert.ok(result.issues.some(item => item.code === 'PROFILE_UNDECLARED'));
  assert.ok(result.issues.some(item => item.code === 'OVERLAY_UNDECLARED'));
});

test('verify phase requires profile PASS and artifact-backed Web visual loop', t => {
  const f = fixture(t);
  const result = validateUiFidelityFile(f.input, { phase: 'verify' });
  assert.equal(result.status, 'FAIL');
  assert.ok(result.issues.some(item => item.code === 'VISUAL_EVIDENCE_REQUIRED'));
  f.value.visualEvidence[0].status = 'PASS';
  f.value.visualEvidence[1].status = 'PASS';
  fs.writeFileSync(f.input, JSON.stringify(f.value));
  const pass = validateUiFidelityFile(f.input, { phase: 'verify' });
  assert.equal(pass.status, 'FAIL', JSON.stringify(pass));
  assert.ok(pass.issues.some(item => item.code === 'VISUAL_LOOP_REQUIRED'));
  const build = validateUiFidelityFile(f.input, { phase: 'build' });
  assert.equal(build.status, 'FAIL');
  assert.ok(build.issues.some(item => item.code === 'VISUAL_LOOP_REQUIRED'));
  assert.equal(validateUiFidelityFile(f.input).status, 'PASS');
});

test('replay plan blocks when target URLs are absent', t => {
  const f = fixture(t);
  const plan = buildReplayPlan(f.value, { prototype: 'http://prototype', implementation: '' });
  assert.equal(plan.status, 'BLOCKED');
  assert.deepEqual(plan.missingProfiles, []);
  assert.deepEqual(plan.missingTargets, ['implementation']);
  assert.equal(plan.visualCases.length, 4);
  assert.equal(plan.visualGate, 'NOT_RUN');
});

test('native browser dialogs are rejected and CLI is read-only', t => {
  const f = fixture(t);
  const source = path.join(f.root, 'component.tsx');
  fs.writeFileSync(source, 'export function bad() { window.alert("bad"); }');
  const result = validateUiFidelityFile(f.input, { sourceFiles: [source] });
  assert.equal(result.status, 'FAIL');
  assert.ok(result.issues.some(item => item.code === 'NATIVE_DIALOG_CALL'));
  const script = path.resolve(import.meta.dirname, '../../plugins/lingmiao-ai-bridge/contracts/ui/validate-ui-fidelity.mjs');
  const before = fs.readFileSync(f.input, 'utf8');
  const cli = spawnSync(process.execPath, [script, '--input', f.input, '--prototype-baseline', f.baseline, '--json'], { encoding: 'utf8' });
  assert.equal(cli.status, 0, cli.stdout + cli.stderr);
  assert.equal(fs.readFileSync(f.input, 'utf8'), before);
});
