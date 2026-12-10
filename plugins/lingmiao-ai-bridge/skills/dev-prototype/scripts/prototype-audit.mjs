#!/usr/bin/env node
/**
 * Read-only browser/visual audit for dev-prototype.
 *
 * This deliberately reuses the repository's Playwright component instead of
 * downloading a second browser runtime. It captures the six standard viewport
 * tiers, exercises lazy content by scrolling, and writes reviewable screenshots
 * plus a machine-readable report. The audit is a lead generator; it does not
 * replace a human visual/flow review or grant prototype approval.
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

export const DEFAULT_VIEWPORTS = [
  { id: 'mobile', width: 360, height: 800 },
  { id: 'mobile-wide', width: 390, height: 844 },
  { id: 'tablet', width: 768, height: 1024 },
  { id: 'laptop', width: 1024, height: 768 },
  { id: 'desktop', width: 1440, height: 900 },
  { id: 'wide', width: 1920, height: 1080 }
];

const severityRank = { high: 3, medium: 2, low: 1 };
const nonEmpty = value => typeof value === 'string' && value.trim().length > 0;

export function parseViewportList(value) {
  if (!value) return DEFAULT_VIEWPORTS.map(item => ({ ...item }));
  const entries = value.split(',').map(item => item.trim()).filter(Boolean);
  if (!entries.length) throw new Error('VIEWPORTS_EMPTY');
  const viewports = entries.map((entry, index) => {
    const match = entry.match(/^(?:(?<id>[a-z0-9-]+)=)?(?<width>\d+)x(?<height>\d+)$/i);
    if (!match) throw new Error('INVALID_VIEWPORTS');
    const width = Number(match.groups.width), height = Number(match.groups.height);
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 240 || height < 320) {
      throw new Error('INVALID_VIEWPORTS');
    }
    return { id: match.groups.id || `viewport-${index + 1}`, width, height };
  });
  const ids = new Set();
  for (const item of viewports) {
    if (ids.has(item.id)) throw new Error('DUPLICATE_VIEWPORT_ID');
    ids.add(item.id);
  }
  return viewports;
}

export function validateTargetUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('INVALID_URL'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('UNSAFE_URL_SCHEME');
  return url.toString();
}

function issue(id, severity, message, details = {}) {
  return { id, severity, message, ...details };
}

export function classifyFindings(findings) {
  if (findings.some(item => item.severity === 'high')) return 'FAIL';
  if (findings.length) return 'PASS_WITH_FINDINGS';
  return 'PASS';
}

/**
 * DOM-only checks. Keeping these checks in a pure exported function makes the
 * contract testable without a browser and keeps the Playwright adapter small.
 */
export function inspectDocumentSnapshot(snapshot, viewport) {
  const findings = [];
  if (snapshot.horizontalOverflow) findings.push(issue('horizontal-overflow', 'high', 'Document is wider than the viewport.', { viewport: viewport.id }));
  for (const media of snapshot.unsizedMedia || []) {
    findings.push(issue('unsized-media', 'medium', 'Image or video has no intrinsic dimensions.', { viewport: viewport.id, selector: media.selector }));
  }
  for (const item of snapshot.missingAlt || []) {
    findings.push(issue('missing-alt', 'medium', 'Image is missing an accessible alt attribute.', { viewport: viewport.id, selector: item.selector }));
  }
  for (const item of snapshot.smallTargets || []) {
    findings.push(issue('small-target', 'medium', 'Interactive target is smaller than 44px in at least one dimension.', { viewport: viewport.id, selector: item.selector, width: item.width, height: item.height }));
  }
  for (const item of snapshot.missingNames || []) {
    findings.push(issue('missing-accessible-name', 'high', 'Interactive control has no accessible name.', { viewport: viewport.id, selector: item.selector }));
  }
  if (snapshot.focusFailures > 0) findings.push(issue('focus-visibility', 'medium', 'Focusable controls may have no visible focus treatment.', { viewport: viewport.id, count: snapshot.focusFailures }));
  if (snapshot.headingJump) findings.push(issue('heading-order', 'low', 'Heading levels skip a level.', { viewport: viewport.id }));
  if (!snapshot.hasViewportMeta) findings.push(issue('viewport-meta', 'medium', 'Document has no viewport meta tag.', { viewport: viewport.id }));
  if (!snapshot.lang) findings.push(issue('language-meta', 'low', 'Document has no html lang attribute.', { viewport: viewport.id }));
  for (const dialog of snapshot.nativeDialogCalls || []) findings.push(issue('native-dialog', 'high', 'Browser-native alert/confirm/prompt was invoked; use the styled overlay host.', { viewport: viewport.id, dialog }));
  for (const error of snapshot.consoleErrors || []) findings.push(issue('console-error', 'high', 'Browser console reported an error.', { viewport: viewport.id, detail: error }));
  if (snapshot.pageError) findings.push(issue('page-error', 'high', 'Page emitted an uncaught error.', { viewport: viewport.id, detail: snapshot.pageError }));
  return findings;
}

async function loadPlaywright() {
  for (const name of ['playwright', 'playwright-core']) {
    try {
      const module = await import(name);
      if (module.chromium) return module;
    } catch { /* try the next installed adapter */ }
  }
  return null;
}

async function scrollPage(page) {
  await page.evaluate(async () => {
    await new Promise(resolve => {
      const step = Math.max(240, Math.floor(window.innerHeight * 0.8));
      let y = 0;
      const timer = setInterval(() => {
        y += step;
        window.scrollTo(0, y);
        if (y >= document.documentElement.scrollHeight - window.innerHeight) {
          clearInterval(timer);
          window.scrollTo(0, 0);
          resolve();
        }
      }, 30);
    });
  });
}

async function snapshotPage(page) {
  return page.evaluate(() => {
    const selectorFor = node => {
      if (node.id) return `#${CSS.escape(node.id)}`;
      const tag = node.tagName.toLowerCase();
      const classes = [...node.classList].slice(0, 2).map(value => `.${CSS.escape(value)}`).join('');
      return `${tag}${classes}`;
    };
    const media = [...document.querySelectorAll('img, video')];
    const controls = [...document.querySelectorAll('a, button, input, select, textarea, [role="button"], [tabindex]')]
      .filter(node => !node.hasAttribute('disabled') && node.getAttribute('aria-hidden') !== 'true');
    const headingLevels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(node => Number(node.tagName.slice(1)));
    const focusables = controls.filter(node => node.tabIndex >= 0);
    const missingNames = controls.filter(node => {
      const label = node.getAttribute('aria-label') || node.getAttribute('aria-labelledby');
      return !label && !node.textContent.trim() && !(node instanceof HTMLInputElement && node.value);
    }).map(node => ({ selector: selectorFor(node) }));
    const smallTargets = controls.map(node => {
      const box = node.getBoundingClientRect();
      return { node, width: Math.round(box.width), height: Math.round(box.height) };
    }).filter(item => item.width > 0 && item.height > 0 && (item.width < 44 || item.height < 44))
      .map(item => ({ selector: selectorFor(item.node), width: item.width, height: item.height }));
    let focusFailures = 0;
    for (const node of focusables) {
      node.focus();
      const style = getComputedStyle(node);
      const outline = style.outlineStyle !== 'none' && style.outlineWidth !== '0px';
      const ring = style.boxShadow !== 'none';
      if (!outline && !ring) focusFailures++;
    }
    return {
      nativeDialogCalls: Array.isArray(window.__aibNativeDialogs) ? window.__aibNativeDialogs.slice() : [],
      overlayMarkers: [...document.querySelectorAll('[data-aib-overlay]')].map(node => ({ id: node.getAttribute('data-aib-overlay'), family: node.getAttribute('data-aib-overlay-family') })),
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      unsizedMedia: media.filter(node => !node.getAttribute('width') && !node.getAttribute('height') && (!node.getBoundingClientRect().width || !node.getBoundingClientRect().height))
        .map(node => ({ selector: selectorFor(node) })),
      missingAlt: media.filter(node => node.tagName === 'IMG' && !node.hasAttribute('alt')).map(node => ({ selector: selectorFor(node) })),
      smallTargets,
      missingNames,
      focusFailures,
      headingJump: headingLevels.some((level, index) => index > 0 && level > headingLevels[index - 1] + 1),
      hasViewportMeta: Boolean(document.querySelector('meta[name="viewport"]')),
      lang: document.documentElement.getAttribute('lang') || '',
      title: document.title || ''
    };
  });
}

function writeReport(outDir, report) {
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  const lines = [
    '# Prototype browser audit',
    '',
    `- Target: ${report.target}`,
    `- Observed: ${report.observedAt}`,
    `- Status: ${report.status}`,
    `- Host verification: ${report.hostVerification}`,
    `- Human visual review: ${report.humanVisualReview}`,
    '',
    '## Viewports',
    '',
    '| Viewport | Size | Screenshot | Findings |',
    '| --- | ---: | --- | ---: |',
    ...report.viewports.map(item => `| ${item.id} | ${item.width}×${item.height} | ${item.screenshot} | ${item.findingCount} |`),
    '',
    '## Findings',
    '',
    ...(report.findings.length ? report.findings.map(item => `- **${item.severity}** ${item.id}: ${item.message}${item.detail ? ` — ${item.detail}` : ''}`) : ['No heuristic findings were emitted.']),
    '',
    '> Heuristic output is review evidence and a lead list. It does not grant prototype approval.'
  ];
  fs.writeFileSync(path.join(outDir, 'report.md'), lines.join('\n') + '\n');
}

export async function runAudit({ target, outDir, viewports = DEFAULT_VIEWPORTS, timeout = 30000, waitFor } = {}) {
  const url = validateTargetUrl(target);
  const output = path.resolve(outDir || path.join(process.cwd(), '.aib-runtime', 'prototype-audit', String(Date.now())));
  const observedAt = new Date().toISOString();
  fs.mkdirSync(output, { recursive: true });
  const report = {
    contractVersion: 'dev-prototype-audit/v1',
    target: url,
    observedAt,
    status: 'BLOCKED',
    hostVerification: 'NOT_RUN',
    humanVisualReview: 'NOT_RUN',
    viewports: [],
    findings: [],
    errors: []
  };
  const playwright = await loadPlaywright();
  if (!playwright) {
    report.errors.push('PLAYWRIGHT_UNAVAILABLE');
    writeReport(output, report);
    return { report, exitCode: 1 };
  }
  let browser;
  try {
    browser = await playwright.chromium.launch({ headless: true });
    for (const viewport of viewports) {
      const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height } });
      const consoleErrors = [];
      const nativeDialogs = [];
      let pageError = '';
      await page.addInitScript(() => {
        window.__aibNativeDialogs = [];
        for (const name of ['alert', 'confirm', 'prompt']) {
          const original = window[name];
          window[name] = (...args) => {
            window.__aibNativeDialogs.push(name);
            return name === 'confirm' ? false : name === 'prompt' ? null : undefined;
          };
          window.__aibNativeDialogs.__originals = window.__aibNativeDialogs.__originals || {};
          window.__aibNativeDialogs.__originals[name] = typeof original === 'function';
        }
      });
      page.on('dialog', dialog => {
        nativeDialogs.push(dialog.type());
        dialog.dismiss().catch(() => {});
      });
      page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 500)); });
      page.on('pageerror', error => { pageError = String(error.message || error).slice(0, 500); });
      try {
        const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout });
        if (!response || !response.ok()) throw new Error(`NAVIGATION_${response?.status() || 'FAILED'}`);
        if (waitFor) await page.waitForSelector(waitFor, { timeout });
        await scrollPage(page);
        const snapshot = await snapshotPage(page);
        snapshot.consoleErrors = consoleErrors;
        snapshot.nativeDialogCalls = [...new Set([...(snapshot.nativeDialogCalls || []), ...nativeDialogs])];
        snapshot.pageError = pageError;
        const findings = inspectDocumentSnapshot(snapshot, viewport);
        const screenshot = `${viewport.id}.png`;
        await page.screenshot({ path: path.join(output, screenshot), fullPage: true });
        report.viewports.push({ ...viewport, screenshot, findingCount: findings.length, title: snapshot.title });
        report.findings.push(...findings);
      } catch (error) {
        report.errors.push(`${viewport.id}:${error.code || error.message || 'AUDIT_FAILED'}`);
        report.viewports.push({ ...viewport, screenshot: null, findingCount: 0, error: error.code || error.message || 'AUDIT_FAILED' });
      } finally {
        await page.close();
      }
    }
    report.status = report.errors.length || !report.viewports.length ? 'BLOCKED' : classifyFindings(report.findings);
  } catch (error) {
    report.errors.push(error.code || error.message || 'BROWSER_LAUNCH_FAILED');
  } finally {
    await browser?.close();
  }
  writeReport(output, report);
  return { report, exitCode: report.status === 'FAIL' || report.status === 'BLOCKED' ? 1 : 0 };
}

function usage() {
  return `AIB prototype audit
Usage:
  node skills/dev-prototype/scripts/prototype-audit.mjs --url <http(s)://...> [options]

Options:
  --out <directory>          Output directory (default .aib-runtime/prototype-audit/<timestamp>)
  --viewports <list>         comma list, e.g. mobile=360x800,desktop=1440x900
  --wait-for <selector>      Wait for a selector after navigation
  --timeout <milliseconds>   Navigation/selector timeout (default 30000)
  --json                     Print the report JSON after writing artifacts
`;
}

export async function main(argv = process.argv.slice(2)) {
  const options = {};
  for (let index = 0; index < argv.length; index++) {
    const key = argv[index];
    if (key === '--help') { console.log(usage()); return 0; }
    if (key === '--json') { options.json = true; continue; }
    if (!['--url', '--out', '--viewports', '--wait-for', '--timeout'].includes(key) || !argv[index + 1] || argv[index + 1].startsWith('--') || options[key]) throw new Error('INVALID_ARGUMENTS');
    options[key] = argv[++index];
  }
  if (!options['--url']) throw new Error('URL_REQUIRED');
  const viewports = parseViewportList(options['--viewports']);
  const timeout = Number(options['--timeout'] || 30000);
  if (!Number.isSafeInteger(timeout) || timeout < 1000) throw new Error('INVALID_TIMEOUT');
  const result = await runAudit({ target: options['--url'], outDir: options['--out'], viewports, timeout, waitFor: options['--wait-for'] });
  if (options.json) console.log(JSON.stringify(result.report, null, 2));
  return result.exitCode;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try { process.exitCode = await main(); }
  catch (error) { console.log(JSON.stringify({ status: 'BLOCKED', errors: [error.code || error.message || 'INVALID_ARGUMENTS'] })); process.exitCode = 1; }
}
