/**
 * Stable JSON contract for AIB Doctor diagnostics and maintenance operations.
 *
 * The Doctor command keeps its existing operation-specific fields and status values.
 * This module adds schema metadata and a normalized verification status so APP,
 * CloudCLI, and Harness integrations can consume every JSON branch consistently.
 */
export const DOCTOR_SCHEMA_VERSION = 1;

const VERIFICATION_STATUSES = new Set(['PASS', 'FAIL', 'SKIPPED', 'NOT_RUN', 'BLOCKED']);

export function normalizeVerificationStatus(status, { configured = false } = {}) {
  if (VERIFICATION_STATUSES.has(status)) return status;
  if (['READY', 'available', 'current', 'installed', 'migrated', 'restored', 'ok', 'initialized'].includes(status)) return 'PASS';
  if (['failed', 'error', 'AUTH_REJECTED', 'MCP_UNAVAILABLE', 'DELEGATION_UNAVAILABLE', 'INVALID_ENDPOINT', 'INTEGRITY_FAILED'].includes(status)) return 'FAIL';
  if (['blocked', 'BLOCKED', 'NOT_READY', 'NOT_INSTALLED', 'MISSING_CREDENTIAL', 'INSTALLER_NOT_FOUND', 'ENDPOINT_UNAVAILABLE', 'HUD_EXISTING_STATUSLINE', 'HUD_USER_INSTALL_REQUIRED', 'HUD_UNSAFE_SETTINGS', 'HUD_UNSAFE_LAUNCHER_DIRECTORY'].includes(status)) return 'BLOCKED';
  if (['not_implemented'].includes(status)) return 'SKIPPED';
  if (['planned', 'SETUP_REQUIRED', 'UNVERIFIED', 'unavailable', 'AVAILABLE'].includes(status)) return 'NOT_RUN';
  if (status === 'configured') return configured ? 'NOT_RUN' : 'BLOCKED';
  return 'NOT_RUN';
}

function normalizeNode(value, options = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const verificationStatus = normalizeVerificationStatus(
    value.verificationStatus ?? value.result ?? value.status,
    options,
  );
  return {
    ...value,
    verificationStatus,
    result: value.result ?? verificationStatus,
  };
}

function deriveVerificationStatus(report) {
  if (report.verificationStatus !== undefined) return normalizeVerificationStatus(report.verificationStatus);
  const statuses = [
    ...(Array.isArray(report.checks) ? report.checks : []),
    ...(Array.isArray(report.actions) ? report.actions : []),
  ].map((item) => normalizeNode(item)?.verificationStatus).filter(Boolean);
  if (statuses.includes('FAIL')) return 'FAIL';
  if (statuses.includes('BLOCKED')) return 'BLOCKED';
  if (statuses.includes('NOT_RUN')) return 'NOT_RUN';
  if (statuses.includes('SKIPPED')) return 'SKIPPED';
  return 'PASS';
}

export function normalizeDoctorReport(report = {}) {
  const source = report && typeof report === 'object' && !Array.isArray(report) ? report : {};
  const verificationStatus = deriveVerificationStatus(source);
  const checks = Array.isArray(source.checks) ? source.checks.map((item) => normalizeNode(item)) : [];
  const actions = Array.isArray(source.actions) ? source.actions.map((item) => normalizeNode(item)) : [];
  const components = source.components && typeof source.components === 'object' && !Array.isArray(source.components)
    ? Object.fromEntries(Object.entries(source.components).map(([name, item]) => [name, normalizeNode(item, { configured: item?.configured })]))
    : {};
  const storage = source.storage && typeof source.storage === 'object' && !Array.isArray(source.storage)
    ? {
        ...source.storage,
        ...(source.storage.documents ? { documents: normalizeNode(source.storage.documents) } : {}),
        ...(source.storage.documentMigration ? { documentMigration: normalizeNode(source.storage.documentMigration) } : {}),
        ...(source.storage.hostMaintenance && typeof source.storage.hostMaintenance === 'object'
          ? {
              hostMaintenance: Object.fromEntries(
                Object.entries(source.storage.hostMaintenance).map(([name, item]) => [name, normalizeNode(item)]),
              ),
            }
          : {}),
      }
    : source.storage;
  const normalized = {
    ...source,
    schemaVersion: DOCTOR_SCHEMA_VERSION,
    verificationStatus,
    result: source.result ?? verificationStatus,
    checks,
    components,
    ...(storage !== undefined ? { storage } : {}),
    actions,
  };
  if (source.hostUpdate !== undefined) normalized.hostUpdate = normalizeNode(source.hostUpdate);
  if (source.baseline !== undefined) normalized.baseline = normalizeNode(source.baseline);
  if (source.contextOutput !== undefined) normalized.contextOutput = normalizeNode(source.contextOutput);
  return normalized;
}

export function normalizeDoctorError(error, extra = {}) {
  const errorCode = typeof error === 'string' && error ? error : error?.code || 'DOCTOR_ERROR';
  return normalizeDoctorReport({
    ...extra,
    readOnly: extra.readOnly ?? true,
    verificationStatus: 'BLOCKED',
    checks: [],
    components: {},
    actions: [],
    error: errorCode,
  });
}
