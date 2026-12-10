import { HOST_EVENTS } from './host-adapters.mjs';
import {
  HOST_ADAPTER_CONTRACT,
  hostAdapterDigest,
  validateHostAdapter
} from '../../contracts/host/validate-host-adapter.mjs';

const eventNames = host => Object.values(HOST_EVENTS[host] || {});
const defaults = {
  version: { current: 'unknown', available: null, channel: 'unknown', candidateId: null, packageDigest: null },
  loadedState: 'unknown',
  capabilities: {
    load: 'NOT_RUN',
    reload: 'NOT_RUN',
    update: 'NOT_RUN',
    events: 'NOT_RUN',
    mcp: 'NOT_RUN'
  },
  update: {
    owner: 'app',
    status: 'NOT_RUN',
    entrypoint: 'app-native-plugin-update',
    restartRequired: true
  },
  rollback: {
    supported: false,
    status: 'UNSUPPORTED',
    receiptRef: null
  }
};

export function buildHostAdapterObservation({
  host,
  scope,
  source,
  observedAt = new Date().toISOString(),
  version = defaults.version,
  loadedState = defaults.loadedState,
  capabilities = defaults.capabilities,
  events,
  update = defaults.update,
  rollback = defaults.rollback,
  verificationStatus = 'NOT_RUN',
  evidenceId = null,
  acceptanceRefs,
  environmentDigest = null,
  policyDigest = null
} = {}) {
  if (!HOST_EVENTS[host]) throw new Error('Unsupported AIB host: ' + host);
  const observation = {
    contract: HOST_ADAPTER_CONTRACT,
    host,
    scope,
    source,
    observedAt,
    version: { ...defaults.version, ...version },
    loadedState,
    capabilities: { ...defaults.capabilities, ...capabilities },
    events: {
      supported: eventNames(host),
      status: events?.status || 'NOT_RUN',
      observation: events?.observation || 'static',
      evidenceId: events?.evidenceId ?? evidenceId
    },
    update: { ...defaults.update, ...update },
    rollback: { ...defaults.rollback, ...rollback },
    verificationStatus,
    evidenceId,
    ...(acceptanceRefs ? { acceptanceRefs } : {}),
    environmentDigest,
    policyDigest
  };
  const errors = validateHostAdapter(observation);
  if (errors.length) throw new Error('Invalid host adapter observation: ' + errors.join('; '));
  return { ...observation, contractDigest: hostAdapterDigest(observation) };
}
