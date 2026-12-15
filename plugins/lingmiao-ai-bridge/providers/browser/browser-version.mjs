// Browser compatibility must follow the resolved Playwright driver, not an arbitrary cache revision.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

export function resolveChromiumRequirement(anchors) {
  for (const anchor of anchors.filter(Boolean)) {
    try {
      let req = createRequire(fs.realpathSync(anchor));
      let manifest;
      try { manifest = req.resolve('playwright-core/package.json'); }
      catch { req = createRequire(req.resolve('playwright/package.json')); manifest = req.resolve('playwright-core/package.json'); }
      const registry = JSON.parse(fs.readFileSync(path.join(path.dirname(manifest), 'browsers.json'), 'utf8'));
      const item = registry.browsers?.find(b => b.name === 'chromium');
      if (!item || !/^\d+(?:\.\d+){1,3}$/.test(item.browserVersion) || !/^\d+$/.test(String(item.revision))) continue;
      let executablePath;
      try { executablePath = req('playwright-core').chromium.executablePath(); } catch { /* cache scan with version check still works */ }
      return { version: item.browserVersion, revision: String(item.revision), executablePath };
    } catch { /* Try the next installation anchor. */ }
  }
  return null;
}

export function compareBrowserVersions(a, b) {
  if (![a,b].every(v => typeof v === 'string' && /^\d+(?:\.\d+){0,3}$/.test(v))) return null;
  const left = a.split('.').map(Number), right = b.split('.').map(Number);
  for (let i=0;i<4;i++) {
    const diff=(left[i]||0)-(right[i]||0);
    if (diff) return Math.sign(diff);
  }
  return 0;
}
