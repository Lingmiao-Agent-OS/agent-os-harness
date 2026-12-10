// Self-drawn semantic icon set for artifact-diag.
// These paths are authored for Lingmiao and intentionally contain no
// third-party brand marks or remote references.
export const ICON_PATHS = Object.freeze({
  frontend: '<rect x="2" y="3" width="12" height="10" rx="2"/><path d="M2 6.5h12"/><circle cx="4.1" cy="4.8" r=".7" class="sigil-fill"/><circle cx="6.3" cy="4.8" r=".7" class="sigil-fill"/>',
  backend: '<path d="M6 3 3 8l3 5M10 3l3 5-3 5"/>',
  database: '<ellipse cx="8" cy="4" rx="5" ry="2"/><path d="M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2"/>',
  cloud: '<path d="M4.3 12.5h7.3a2.4 2.4 0 0 0 .2-4.8 4 4 0 0 0-7.5-1.3A3.1 3.1 0 0 0 4.3 12.5Z"/>',
  security: '<path d="M8 2.2 13 4v3.5c0 3.1-1.8 5.4-5 6.5-3.2-1.1-5-3.4-5-6.5V4Z"/><path d="m5.8 8 1.5 1.5 3-3"/>',
  messagebus: '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/><circle cx="5" cy="4.5" r="1" class="sigil-fill"/><circle cx="10.5" cy="8" r="1" class="sigil-fill"/><circle cx="7" cy="11.5" r="1" class="sigil-fill"/>',
  external: '<rect x="2.5" y="5" width="8.5" height="8" rx="1.5"/><path d="M8 2.5h5.5V8M13.5 2.5 7.5 8.5"/>',
  agent: '<circle cx="8" cy="8" r="5.5"/><path d="M5 8h6M8 5v6M3 3l2 2M13 3l-2 2"/>',
  queue: '<path d="M3 4h10M3 8h10M3 12h10"/><path d="m5 2-2 2 2 2M11 10l2 2-2 2"/>',
  api: '<path d="M5 3 2.5 8 5 13M11 3l2.5 5-2.5 5M8.8 2.5 7.2 13.5"/>',
  user: '<circle cx="8" cy="4.5" r="2.5"/><path d="M3 14v-2a5 5 0 0 1 10 0v2"/>',
  document: '<path d="M4 2.5h6l3 3V13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z"/><path d="M10 2.5v3h3M5 9h6M5 11.5h4"/>',
  storage: '<path d="M3 4c0-1.1 2.2-2 5-2s5 .9 5 2v8c0 1.1-2.2 2-5 2s-5-.9-5-2Z"/><path d="M3 4c0 1.1 2.2 2 5 2s5-.9 5-2M3 8c0 1.1 2.2 2 5 2s5-.9 5-2"/>'
});

const ALIASES = Object.freeze({ web: 'frontend', ui: 'frontend', browser: 'frontend', service: 'backend', worker: 'backend', server: 'backend', db: 'database', cache: 'storage', event: 'messagebus', bus: 'messagebus', events: 'messagebus', gateway: 'api', client: 'user', person: 'user', file: 'document', blob: 'storage' });

export function iconKey(component = {}) {
  const raw = String(component.icon || component.type || 'external').trim().toLowerCase();
  const key = raw.replace(/[^a-z0-9]+/g, '-');
  return ICON_PATHS[key] ? key : (ALIASES[key] || (ICON_PATHS[component.type] ? component.type : 'external'));
}

export function renderIcon(component = {}, x, y, size = 16) {
  const key = iconKey(component);
  return `<g class="archify-icon archify-icon-${key}" transform="translate(${x} ${y}) scale(${size / 16})" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[key]}</g></g>`;
}
