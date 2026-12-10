import { loadConfig, isConfigured, queueStatus } from './client.mjs';
const config = loadConfig(process.argv[2] || process.cwd());
console.log(JSON.stringify({ configured: isConfigured(config), project_id: config.projectId, namespace: config.namespace, source: config.remote || 'local', queue: queueStatus(config) }));
