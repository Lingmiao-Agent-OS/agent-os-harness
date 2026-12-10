const ID_RE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const LAYOUTS = new Set(['cover','section','bullets','two-col','kpi-row','image-left','image-full','chart','quote','closing']);
const ROLES = {
  title: { size: 64, lineHeight: 1.08, rate: 1.5 },
  subtitle: { size: 28, lineHeight: 1.2, rate: 3.4 },
  body: { size: 20, lineHeight: 1.35, rate: 3.4 },
  caption: { size: 14, lineHeight: 1.3, rate: 7.1 },
  kpi: { size: 72, lineHeight: 1.0, rate: 3.0 }
};
const DEFAULT_LOCK = {
  colors: { bg: '#f7f5ef', fg: '#17212b', accent: '#2563eb', accent_ink: '#ffffff', secondary_text: '#64748b', divider: '#d9d3c7' },
  typography: { title_family: 'Inter, system-ui, sans-serif', body_family: 'Inter, system-ui, sans-serif' },
  spacing: { margin: 72, gap: 32 }
};
const CHROME_COLORS = new Set(['#000', '#000000', '#111', '#111111', '#fff', '#ffffff']);

function issue(code, path, message, severity = 'error') { return { code, path, message, severity }; }
function text(value) { return typeof value === 'string' ? value : value == null ? '' : String(value); }
function nonEmpty(value) { return text(value).trim().length > 0; }
function hex(value) { const v = text(value).trim().toLowerCase(); if (/^#[0-9a-f]{3}$/.test(v)) return `#${[...v.slice(1)].map(c => c + c).join('')}`; return v; }
function roleFor(block) { return ROLES[block?.role] ? block.role : block?.type === 'title' ? 'title' : block?.type === 'subtitle' ? 'subtitle' : block?.type === 'kpi' ? 'kpi' : block?.type === 'caption' ? 'caption' : 'body'; }
function blockText(block) {
  if (!block || typeof block !== 'object') return '';
  if (block.type === 'list') return (Array.isArray(block.items) ? block.items : []).map(text).join(' ');
  if (block.type === 'kpi') return `${text(block.value)} ${text(block.label)}`.trim();
  if (block.type === 'quote') return `${text(block.text)} ${text(block.cite)}`.trim();
  return text(block.text || block.title || block.label || '');
}
function unsafeMarkup(value) {
  const source = text(value);
  return /<\s*script\b|\bon[a-z]+\s*=|javascript\s*:/i.test(source)
    || /(?:src|href)\s*=\s*['\"](?:https?:|\/\/|\.\.?\/|data:text\/html)/i.test(source);
}
function duplicateIds(value) {
  const ids = [...text(value).matchAll(/\bid\s*=\s*['\"]([^'\"]+)['\"]/gi)].map(match => match[1]);
  return ids.filter((id, index) => ids.indexOf(id) !== index);
}
function rateFor(rates, role, value) {
  const candidate = rates?.[role] ?? rates?.roles?.[role];
  if (Number.isFinite(candidate)) return candidate;
  if (candidate && typeof candidate === 'object') {
    if (/[\u3400-\u9fff]/.test(text(value)) && Number.isFinite(candidate.cjk_chars_per_100px)) return candidate.cjk_chars_per_100px;
    if (/[0-9]/.test(text(value)) && Number.isFinite(candidate.digits_chars_per_100px)) return candidate.digits_chars_per_100px;
    if (Number.isFinite(candidate.latin_chars_per_100px)) return candidate.latin_chars_per_100px;
  }
  return ROLES[role].rate;
}
function defaultBox(page, block) {
  const width = page.layout === 'two-col' || page.layout === 'image-left' ? 520 : page.layout === 'kpi-row' ? 300 : 1088;
  const height = { title: 150, subtitle: 90, body: 220, list: 360, kpi: 120, quote: 260, caption: 70 }[block.type] || 220;
  return { w: width, h: height };
}
function styleLock(deck) {
  return { ...DEFAULT_LOCK, ...(deck.style_lock || {}), colors: { ...DEFAULT_LOCK.colors, ...(deck.style_lock?.colors || {}) }, typography: { ...DEFAULT_LOCK.typography, ...(deck.style_lock?.typography || {}) }, spacing: { ...DEFAULT_LOCK.spacing, ...(deck.style_lock?.spacing || {}) } };
}

export function validateDeckIR(deck) {
  const errors = [], warnings = [];
  const add = (code, path, message) => errors.push(issue(code, path, message));
  if (!deck || typeof deck !== 'object' || Array.isArray(deck)) return { errors: [issue('schema/type', '/', 'deck must be an object')], warnings };
  if (deck.schema_version !== 1) add('schema/schema-version', '/schema_version', 'schema_version must be 1');
  if (!deck.meta || typeof deck.meta !== 'object' || Array.isArray(deck.meta)) add('schema/meta', '/meta', 'meta must be an object');
  else {
    if (!nonEmpty(deck.meta.title)) add('schema/meta-title', '/meta/title', 'meta.title must be a non-empty string');
    if (deck.meta.lang !== undefined && !/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(text(deck.meta.lang))) add('schema/lang', '/meta/lang', 'meta.lang must be a BCP-47-like tag');
    if (deck.meta.canvas !== undefined && (!deck.meta.canvas || !Number.isFinite(deck.meta.canvas.w) || !Number.isFinite(deck.meta.canvas.h) || deck.meta.canvas.w <= 0 || deck.meta.canvas.h <= 0)) add('schema/canvas', '/meta/canvas', 'meta.canvas must contain positive w and h');
    else if (deck.meta.canvas && Math.abs(deck.meta.canvas.w / deck.meta.canvas.h - 16 / 9) > 0.01) add('schema/canvas-ratio', '/meta/canvas', 'artifact-ppt/v1 HTML output currently requires a 16:9 canvas');
  }
  if (!Array.isArray(deck.pages) || deck.pages.length < 1) add('schema/pages', '/pages', 'pages must contain at least one page');
  const pageIds = new Set();
  if (Array.isArray(deck.pages)) deck.pages.forEach((page, i) => {
    const p = `/pages/${i}`;
    if (!page || typeof page !== 'object' || Array.isArray(page)) { add('schema/page', p, 'page must be an object'); return; }
    if (typeof page.id !== 'string' || !ID_RE.test(page.id)) add('schema/page-id', `${p}/id`, 'id must be a stable identifier');
    else if (pageIds.has(page.id)) add('schema/duplicate-page-id', `${p}/id`, `duplicate page id ${JSON.stringify(page.id)}`); else pageIds.add(page.id);
    if (!LAYOUTS.has(page.layout)) add('schema/layout', `${p}/layout`, `unsupported layout ${JSON.stringify(page.layout)}`);
    if (!Array.isArray(page.blocks) || page.blocks.length < 1) add('schema/blocks', `${p}/blocks`, 'blocks must contain at least one item');
    if (Array.isArray(page.blocks)) page.blocks.forEach((block, j) => {
      const bp = `${p}/blocks/${j}`;
      if (!block || typeof block !== 'object' || Array.isArray(block)) { add('schema/block', bp, 'block must be an object'); return; }
      const types = new Set(['title','subtitle','body','list','kpi','image','chart','quote','diagram','html','caption']);
      if (!types.has(block.type)) add('schema/block-type', `${bp}/type`, `unsupported block type ${JSON.stringify(block.type)}`);
      if (['title','subtitle','body','caption','quote'].includes(block.type) && !nonEmpty(block.text)) add('schema/block-text', `${bp}/text`, 'text block requires non-empty text');
      if (block.type === 'list' && (!Array.isArray(block.items) || block.items.length < 1)) add('schema/list-items', `${bp}/items`, 'list requires at least one item');
      if (block.type === 'kpi' && (!nonEmpty(block.value) || !nonEmpty(block.label))) add('schema/kpi', bp, 'kpi requires value and label');
      if (block.type === 'image' && !/^data:(?:image\/(?:png|jpe?g|gif|webp|svg\+xml));base64,/i.test(text(block.src))) add('schema/image-src', `${bp}/src`, 'image src must be a base64 data URI with an allowed image MIME type');
      if (block.type === 'image' && unsafeMarkup(block.src)) add('schema/image-unsafe', `${bp}/src`, 'image source cannot contain scripts or external resources');
      if (block.type === 'chart' && !['bar','line','donut'].includes(block.kind)) add('schema/chart-kind', `${bp}/kind`, 'chart kind must be bar, line, or donut');
      if (block.type === 'chart' && (!Array.isArray(block.data) || block.data.length < 1)) add('schema/chart-data', `${bp}/data`, 'chart requires a non-empty data array');
      if (block.type === 'quote' && !nonEmpty(block.text)) add('schema/quote', `${bp}/text`, 'quote requires text');
      if (block.type === 'diagram' && !(typeof block.svg === 'string' && /^<svg\b/i.test(block.svg.trim()))) add('schema/diagram', `${bp}/svg`, 'diagram requires an inline SVG fragment');
      if (block.type === 'diagram' && unsafeMarkup(block.svg)) add('schema/diagram-unsafe', `${bp}/svg`, 'diagram cannot contain scripts, event handlers, javascript URLs, or external resources');
      if (block.type === 'diagram') {
        const duplicateDiagramIds = duplicateIds(block.svg);
        if (duplicateDiagramIds.length) add('schema/diagram-duplicate-id', `${bp}/svg`, `diagram contains duplicate IDs: ${[...new Set(duplicateDiagramIds)].join(', ')}`);
      }
      if (block.type === 'html' && !nonEmpty(block.html)) add('schema/html', `${bp}/html`, 'html block requires html');
      if (block.type === 'html' && unsafeMarkup(block.html)) add('schema/html-unsafe', `${bp}/html`, 'html block cannot contain scripts, event handlers, javascript URLs, or external resources');
      if (block.box !== undefined && (!block.box || !Number.isFinite(block.box.w) || !Number.isFinite(block.box.h) || block.box.w <= 0 || block.box.h <= 0)) add('schema/block-box', `${bp}/box`, 'box must contain positive w and h');
    });
    if (['image-left', 'image-full'].includes(page.layout) && Array.isArray(page.blocks) && !page.blocks.some(block => ['image', 'diagram'].includes(block?.type))) add('schema/layout-media', `${p}/blocks`, `${page.layout} layout requires an image or diagram block`);
  });
  const lock = styleLock(deck);
  for (const name of ['bg','fg','accent','accent_ink','secondary_text','divider']) if (!/^#[0-9a-f]{3,8}$/i.test(text(lock.colors[name]))) add('schema/style-color', `/style_lock/colors/${name}`, 'style-lock color must be a hex value');
  if (!nonEmpty(lock.typography.title_family) || !nonEmpty(lock.typography.body_family)) add('schema/style-type', '/style_lock/typography', 'style-lock typography families are required');
  if (!text(lock.typography.body_family).toLowerCase().includes('sans')) warnings.push(issue('G07', '/style_lock/typography/body_family', 'body font has no explicit sans-serif fallback', 'warning'));
  if (deck.style_lock === undefined) add('schema/style-lock', '/style_lock', 'style_lock is required for an HTML delivery deck');
  return { errors, warnings };
}

function contrastRatio(a, b) {
  const rgb = value => { const v = hex(value).slice(1); const parts = v.length === 6 ? [v.slice(0,2),v.slice(2,4),v.slice(4,6)] : ['00','00','00']; return parts.map(x => parseInt(x, 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); };
  const [r1,g1,b1] = rgb(a), [r2,g2,b2] = rgb(b); const l1 = .2126*r1 + .7152*g1 + .0722*b1, l2 = .2126*r2 + .7152*g2 + .0722*b2; return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);
}
function countInlineStyles(html) { return (text(html).match(/\sstyle\s*=\s*["']/gi) || []).length; }
function externalResources(html) { return /(?:src|href)\s*=\s*["'](?:https?:|\/\/|\.\.?\/|[^"']+\.(?:png|jpe?g|gif|webp|svg|woff2?)(?:["'?#]))/i.test(text(html)) || /@import\s+url\s*\(/i.test(text(html)); }
function colorsIn(html) { const scoped = text(html).split('/* artifact-ppt style-lock */').pop(); const withoutAssets = scoped.replace(/<svg[\s\S]*?<\/svg>/gi, ''); return [...new Set((withoutAssets.match(/#[0-9a-f]{3,8}\b/gi) || []).map(hex))]; }

export function runGates({ deck, html = '', calibration = null } = {}) {
  const diagnostics = validateDeckIR(deck);
  const errors = [...diagnostics.errors], warnings = [...diagnostics.warnings], skipped = [];
  const addError = (code, path, message) => errors.push(issue(code, path, message));
  const addWarn = (code, path, message) => warnings.push(issue(code, path, message, 'warning'));
  const pages = Array.isArray(deck?.pages) ? deck.pages : [];
  const lock = styleLock(deck || {});

  const calibrated = calibration?.status === 'PASS' && calibration?.rates && typeof calibration.rates === 'object';
  const rates = calibration?.rates || {};
  if (!calibrated) skipped.push({ code: 'CALIBRATION', message: calibration?.status === 'BLOCKED' ? 'real-browser calibration is BLOCKED' : 'real-browser text calibration was not supplied; deterministic fallback rates used' });
  pages.forEach((page, i) => {
    (page.blocks || []).forEach((block, j) => {
      if (block.type === 'list' && Array.isArray(block.items) && block.items.length > 5) addError('G04', `/pages/${i}/blocks/${j}/items`, 'list contains more than five items');
      const box = block.box || defaultBox(page, block);
      if (!box?.h || !blockText(block)) return;
      const role = roleFor(block), metric = rateFor(rates, role, blockText(block)), chars = Math.max(1, Math.floor((box.w || 600) * metric / 100));
      const lines = Math.ceil(blockText(block).length / chars * 1.08);
      const required = block.type === 'kpi'
        ? Math.ceil(String(block.value || '').length / Math.max(1, Math.floor((box.w || 600) * rateFor(rates, 'kpi', block.value) / 100)) * 1.08) * ROLES.kpi.size + Math.ceil(String(block.label || '').length / Math.max(1, Math.floor((box.w || 600) * rateFor(rates, 'caption', block.label) / 100)) * 1.08) * ROLES.caption.size * ROLES.caption.lineHeight + 18
        : lines * ROLES[role].size * ROLES[role].lineHeight;
      if (required > box.h) addError('G01', `/pages/${i}/blocks/${j}`, `${role} text needs about ${Math.ceil(required)}px but box is ${box.h}px`);
    });
    if (i > 0 && pages[i - 1].layout === page.layout && !page.layout_repeat_ok && !pages[i - 1].layout_repeat_ok) addError('G03', `/pages/${i}/layout`, `adjacent pages repeat layout ${JSON.stringify(page.layout)}`);
    if ((page.blocks || []).length > 8 || (page.blocks || []).reduce((n,b) => n + blockText(b).length, 0) > 1100) addError('G05', `/pages/${i}`, 'slide composition is overloaded; shorten or split content');
  });
  if (pages.length > 5) {
    const later = pages.slice(4).flatMap(p => p.blocks || []).filter(b => ['body','list'].includes(b.type));
    if (later.length > 0 && !calibrated) skipped.push({ code: 'G02', message: 'method-level text calibration is unavailable' });
  }
  const contrast = contrastRatio(lock.colors.fg, lock.colors.bg);
  if (contrast < 4.5) addError('G06', '/style_lock/colors', `foreground/background contrast is ${contrast.toFixed(2)}:1; need at least 4.5:1`);
  const accentContrast = contrastRatio(lock.colors.accent, lock.colors.accent_ink);
  if (accentContrast < 3) addError('G06', '/style_lock/colors/accent_ink', `accent/accent_ink contrast is ${accentContrast.toFixed(2)}:1; need at least 3:1`);
  if (!/(?:sans-serif|system-ui|ui-sans-serif|Noto|Microsoft YaHei|PingFang|WenQuanYi)/i.test(text(lock.typography.body_family))) addError('G07', '/style_lock/typography/body_family', 'body family must include a CJK-capable or generic sans-serif fallback');
  const cjkText = pages.flatMap(page => page.blocks || []).map(blockText).some(value => /[\u3400-\u9fff]/.test(value));
  if (cjkText && !/(?:sans-serif|system-ui|ui-sans-serif|Noto|Microsoft YaHei|PingFang|WenQuanYi)/i.test(text(lock.typography.title_family))) addError('G07', '/style_lock/typography/title_family', 'title family must include a CJK-capable or generic sans-serif fallback when the deck contains CJK text');
  if (countInlineStyles(html) > 5) addError('G08', '/html', 'inline style count exceeds five; use token classes instead');
  if (externalResources(html) || /url\s*\(\s*(?!data:)/i.test(text(html))) addError('P0-EXTERNAL', '/html', 'self-contained deck contains an external resource');
  const allowed = new Set(Object.values(lock.colors).map(hex));
  for (const color of colorsIn(html)) if (!allowed.has(color) && !CHROME_COLORS.has(color)) addError('G09', '/html', `color ${color} is outside the style-lock`);
  if (!/id=["']deck["']/i.test(html)) addError('P0-DECK', '/html', 'rendered output must contain exactly one primary #deck container');
  const duplicateOutputIds = duplicateIds(html);
  if (duplicateOutputIds.length) addError('P0-ID', '/html', `rendered output contains duplicate IDs: ${[...new Set(duplicateOutputIds)].join(', ')}`);
  const deckIds = (text(html).match(/data-slide-id=["'][^"']+["']/g) || []).length;
  if (deckIds !== pages.length) addError('P0-SLIDES', '/html', `rendered slide count ${deckIds} does not match IR count ${pages.length}`);
  return { ok: errors.length === 0, errors, warnings, skipped, p0: errors.map(e => e.code), calibration: calibrated ? 'PASS' : (calibration?.status || 'NOT_RUN') };
}
