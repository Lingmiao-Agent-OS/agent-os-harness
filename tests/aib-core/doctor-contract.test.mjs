import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOCTOR_SCHEMA_VERSION,
  normalizeDoctorError,
  normalizeDoctorReport,
} from '../../plugins/lingmiao-ai-bridge/scripts/lib/doctor-contract.mjs';

test('Doctor diagnosis reports expose stable metadata and nested verification status', () => {
  const report = normalizeDoctorReport({
    projectRoot: '/tmp/project',
    pluginRoot: '/tmp/plugin',
    host: 'claude',
    readOnly: true,
    verificationStatus: 'PASS',
    hostUpdate: { status: 'CURRENT', currentVersion: '3.0.3' },
    baseline: { status: 'current' },
    checks: [{ name: 'core-hook-events', status: 'PASS' }],
    components: {
      browser: { status: 'NOT_READY', configured: false },
      'cnb-cli': { status: 'installed', configured: true },
    },
    contextOutput: { status: 'PASS' },
    storage: {
      documents: { status: 'NOT_RUN' },
      hostMaintenance: { settingsReset: { status: 'BLOCKED' } },
    },
    actions: [],
  });

  assert.equal(report.schemaVersion, DOCTOR_SCHEMA_VERSION);
  assert.equal(report.verificationStatus, 'PASS');
  assert.equal(report.result, 'PASS');
  assert.equal(report.hostUpdate.verificationStatus, 'NOT_RUN');
  assert.equal(report.baseline.verificationStatus, 'PASS');
  assert.equal(report.checks[0].verificationStatus, 'PASS');
  assert.equal(report.components.browser.verificationStatus, 'BLOCKED');
  assert.equal(report.components['cnb-cli'].verificationStatus, 'PASS');
  assert.equal(report.contextOutput.verificationStatus, 'PASS');
  assert.equal(report.storage.documents.verificationStatus, 'NOT_RUN');
  assert.equal(report.storage.hostMaintenance.settingsReset.verificationStatus, 'BLOCKED');
  assert.equal(report.readOnly, true);
  assert.deepEqual(report.actions, []);
});

test('Doctor operation reports preserve write execution state and derive failures', () => {
  const report = normalizeDoctorReport({
    readOnly: false,
    checks: [{ name: 'rules', status: 'PASS' }],
    actions: [{
      kind: 'component',
      operation: 'repair',
      status: 'PASS',
      executed: true,
    }],
  });

  assert.equal(report.schemaVersion, DOCTOR_SCHEMA_VERSION);
  assert.equal(report.verificationStatus, 'PASS');
  assert.equal(report.actions[0].verificationStatus, 'PASS');
  assert.equal(report.actions[0].result, 'PASS');
  assert.equal(report.readOnly, false);

  const failed = normalizeDoctorReport({
    readOnly: true,
    checks: [{ name: 'host', status: 'FAIL' }],
    actions: [],
  });
  assert.equal(failed.verificationStatus, 'FAIL');
  assert.equal(failed.result, 'FAIL');
});

test('Doctor JSON errors remain contract-shaped and read-only', () => {
  const report = normalizeDoctorError('INVALID_RULE_CONTEXT', { projectRoot: '/tmp/project' });

  assert.equal(report.schemaVersion, DOCTOR_SCHEMA_VERSION);
  assert.equal(report.verificationStatus, 'BLOCKED');
  assert.equal(report.result, 'BLOCKED');
  assert.equal(report.readOnly, true);
  assert.equal(report.error, 'INVALID_RULE_CONTEXT');
  assert.deepEqual(report.checks, []);
  assert.deepEqual(report.components, {});
  assert.deepEqual(report.actions, []);
});
