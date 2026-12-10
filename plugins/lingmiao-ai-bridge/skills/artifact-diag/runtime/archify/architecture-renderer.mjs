import { iconKey, renderIcon } from './icons.mjs';

const TYPES = new Set(['frontend', 'backend', 'database', 'cloud', 'security', 'messagebus', 'external', 'agent', 'queue', 'api', 'user', 'document', 'storage']);
const SIDES = new Set(['top', 'right', 'bottom', 'left']);
const ID_RE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const XML_ESCAPE = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => XML_ESCAPE[ch]);

export function validateArchitecture(diagram) {
  const errors = [], warnings = [];
  const issue = (code, path, message) => errors.push({ code, path, message });
  if (!diagram || typeof diagram !== 'object' || Array.isArray(diagram)) { issue('schema/type', '/', 'diagram must be an object'); return { errors, warnings }; }
  if (diagram.schema_version !== 1) issue('schema/schema-version', '/schema_version', 'schema_version must be 1');
  if (diagram.diagram_type !== 'architecture') issue('schema/diagram-type', '/diagram_type', 'diagram_type must be architecture');
  if (!diagram.meta || typeof diagram.meta !== 'object' || Array.isArray(diagram.meta)) issue('schema/meta', '/meta', 'meta must be an object');
  else {
    if (typeof diagram.meta.title !== 'string' || !diagram.meta.title.trim()) issue('schema/meta-title', '/meta/title', 'meta.title must be a non-empty string');
    if (diagram.meta.locale !== undefined && !/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(String(diagram.meta.locale))) issue('schema/locale', '/meta/locale', 'meta.locale must be a BCP-47-like tag');
    if (diagram.meta.viewBox !== undefined && (!Array.isArray(diagram.meta.viewBox) || diagram.meta.viewBox.length !== 2 || diagram.meta.viewBox.some(v => !Number.isFinite(v) || v <= 0))) issue('schema/viewbox', '/meta/viewBox', 'meta.viewBox must be [positive width, positive height]');
  }
  const components = diagram.components;
  if (!Array.isArray(components) || components.length < 1) issue('schema/components', '/components', 'components must contain at least one item');
  const ids = new Set();
  if (Array.isArray(components)) components.forEach((c, i) => {
    const p = `/components/${i}`;
    if (!c || typeof c !== 'object' || Array.isArray(c)) { issue('schema/component', p, 'component must be an object'); return; }
    if (typeof c.id !== 'string' || !ID_RE.test(c.id)) issue('schema/component-id', `${p}/id`, 'id must match /^[A-Za-z][A-Za-z0-9_-]{0,63}$/');
    else if (ids.has(c.id)) issue('schema/duplicate-id', `${p}/id`, `duplicate component id ${JSON.stringify(c.id)}`);
    else ids.add(c.id);
    if (typeof c.label !== 'string' || !c.label.trim()) issue('schema/component-label', `${p}/label`, 'label must be a non-empty string');
    if (!TYPES.has(c.type)) issue('schema/component-type', `${p}/type`, `unsupported or missing component type ${JSON.stringify(c.type)}`);
    if (c.pos !== undefined && (!Array.isArray(c.pos) || c.pos.length !== 2 || c.pos.some(v => !Number.isFinite(v)))) issue('schema/component-pos', `${p}/pos`, 'pos must be [x,y]');
    if (c.size !== undefined && (!Array.isArray(c.size) || c.size.length !== 2 || c.size.some(v => !Number.isFinite(v) || v <= 0))) issue('schema/component-size', `${p}/size`, 'size must be [positive width, positive height]');
    if (c.row !== undefined && (!Number.isInteger(c.row) || c.row < 0)) issue('schema/component-row', `${p}/row`, 'row must be a non-negative integer');
    if (c.col !== undefined && (!Number.isInteger(c.col) || c.col < 0)) issue('schema/component-col', `${p}/col`, 'col must be a non-negative integer');
    if (c.brand !== undefined) warnings.push({ code: 'brand/ignored', path: `${p}/brand`, message: 'brand marks are excluded; a self-drawn semantic icon will be used' });
  });
  const layout = diagram.layout;
  if (layout !== undefined && (!layout || typeof layout !== 'object' || !['grid', 'auto'].includes(layout.mode))) issue('schema/layout', '/layout/mode', 'layout.mode must be grid or auto');
  const connectionIds = new Set();
  if (diagram.connections !== undefined && !Array.isArray(diagram.connections)) issue('schema/connections', '/connections', 'connections must be an array');
  if (Array.isArray(diagram.connections)) diagram.connections.forEach((c, i) => {
    const p = `/connections/${i}`;
    if (!c || typeof c !== 'object' || Array.isArray(c)) { issue('schema/connection', p, 'connection must be an object'); return; }
    if (c.id !== undefined) { if (typeof c.id !== 'string' || !ID_RE.test(c.id)) issue('schema/connection-id', `${p}/id`, 'connection id must be a stable identifier'); else if (connectionIds.has(c.id)) issue('schema/duplicate-connection-id', `${p}/id`, `duplicate connection id ${JSON.stringify(c.id)}`); else connectionIds.add(c.id); }
    if (!ids.has(c.from)) issue('schema/connection-from', `${p}/from`, `unknown source component ${JSON.stringify(c.from)}`);
    if (!ids.has(c.to)) issue('schema/connection-to', `${p}/to`, `unknown target component ${JSON.stringify(c.to)}`);
    if (c.fromSide !== undefined && !SIDES.has(c.fromSide)) issue('schema/from-side', `${p}/fromSide`, 'fromSide must be top/right/bottom/left');
    if (c.toSide !== undefined && !SIDES.has(c.toSide)) issue('schema/to-side', `${p}/toSide`, 'toSide must be top/right/bottom/left');
    if (c.via !== undefined && (!Array.isArray(c.via) || c.via.some(point => !Array.isArray(point) || point.length !== 2 || point.some(v => !Number.isFinite(v))))) issue('schema/via', `${p}/via`, 'via must contain finite [x,y] points');
  });
  if (Array.isArray(diagram.boundaries)) diagram.boundaries.forEach((b, i) => {
    const p = `/boundaries/${i}`;
    if (!b || typeof b !== 'object' || typeof b.label !== 'string' || !Array.isArray(b.wraps) || !b.wraps.length) issue('schema/boundary', p, 'boundary requires label and non-empty wraps');
    else b.wraps.forEach(id => { if (!ids.has(id)) issue('schema/boundary-member', `${p}/wraps`, `unknown boundary member ${JSON.stringify(id)}`); });
  });
  if (!errors.length) errors.push(...validateGeometry(diagram).map(error => error));
  return { errors, warnings };
}

function labelLines(value, maxChars = 22) {
  const tokens = String(value ?? '').trim().split(/\s+/).filter(Boolean), words = [];
  for (const token of tokens) for (let i = 0; i < token.length; i += maxChars) words.push(token.slice(i, i + maxChars));
  const lines = [];
  let line = '';
  for (const word of words) { if (!line) line = word; else if (line.length + word.length + 1 <= maxChars) line += ` ${word}`; else { lines.push(line); line = word; } }
  if (line || !lines.length) lines.push(line);
  return lines;
}
function componentSize(c) {
  if (Array.isArray(c.size)) return c.size;
  const lines = labelLines(c.label, 24), sub = c.sublabel ? labelLines(c.sublabel, 28) : [];
  const width = Math.max(150, 52 + Math.max(...lines.map(v => textWidth(v, 13)), 0, ...sub.map(v => textWidth(v, 11))));
  const height = Math.max(sub.length ? 78 : 68, 32 + lines.length * 14 + (sub.length ? sub.length * 12 + 8 : 0));
  return [Math.min(360, width), height];
}
function rankComponents(components, connections) {
  const rank = new Map(components.map(c => [c.id, 0])), outgoing = new Map(components.map(c => [c.id, []])), indegree = new Map(components.map(c => [c.id, 0]));
  for (const edge of connections) if (outgoing.has(edge.from) && rank.has(edge.to) && edge.from !== edge.to) { outgoing.get(edge.from).push(edge.to); indegree.set(edge.to, indegree.get(edge.to) + 1); }
  const queue = components.filter(c => indegree.get(c.id) === 0).map(c => c.id), seen = new Set();
  while (queue.length) { const id = queue.shift(); if (seen.has(id)) continue; seen.add(id); for (const child of outgoing.get(id) || []) { rank.set(child, Math.max(rank.get(child), rank.get(id) + 1)); indegree.set(child, indegree.get(child) - 1); if (indegree.get(child) === 0) queue.push(child); } }
  return rank;
}
function layoutComponents(diagram) {
  const components = diagram.components, connections = Array.isArray(diagram.connections) ? diagram.connections : [], mode = diagram.layout?.mode || (components.some(c => c.pos || c.row !== undefined || c.col !== undefined) ? 'grid' : 'auto'), boxes = new Map(), margin = 44;
  if (mode === 'auto') {
    const ranks = rankComponents(components, connections), byRank = new Map();
    for (const [index, c] of components.entries()) { const r = ranks.get(c.id) || 0; if (!byRank.has(r)) byRank.set(r, []); byRank.get(r).push({ c, index }); }
    for (const [r, entries] of [...byRank.entries()].sort((a, b) => a[0] - b[0])) { entries.sort((a, b) => a.index - b.index); entries.forEach(({ c }, index) => { const [w, h] = componentSize(c); boxes.set(c.id, { c, x: margin + r * 260, y: margin + index * 128, width: w, height: h }); }); }
  } else {
    const grid = diagram.layout || {}, cols = grid.cols || Math.max(1, Math.ceil(Math.sqrt(components.length))), gapX = grid.gapX ?? 72, gapY = grid.gapY ?? 54, cellW = grid.cellW || 190, cellH = grid.cellH || 88;
    for (const [index, c] of components.entries()) { const [w, h] = componentSize(c), row = c.row ?? Math.floor(index / cols), col = c.col ?? (index % cols), [x, y] = Array.isArray(c.pos) ? c.pos : [margin + col * (cellW + gapX), margin + row * (cellH + gapY)]; boxes.set(c.id, { c, x, y, width: w, height: h }); }
  }
  return boxes;
}
function boundaryBoxes(diagram, boxes) {
  return (Array.isArray(diagram.boundaries) ? diagram.boundaries : []).map(boundary => { const members = boundary.wraps.map(id => boxes.get(id)).filter(Boolean); if (!members.length) return null; const pad = Number.isFinite(boundary.pad) ? boundary.pad : 24, minX = Math.min(...members.map(b => b.x)) - pad, minY = Math.min(...members.map(b => b.y)) - pad - 12, maxX = Math.max(...members.map(b => b.x + b.width)) + pad, maxY = Math.max(...members.map(b => b.y + b.height)) + pad; return { boundary, x: minX, y: minY, width: maxX - minX, height: maxY - minY }; }).filter(Boolean);
}
function anchor(box, side, toward) { const cx = box.x + box.width / 2, cy = box.y + box.height / 2, inferred = side || (Math.abs(toward[0] - cx) >= Math.abs(toward[1] - cy) ? (toward[0] >= cx ? 'right' : 'left') : (toward[1] >= cy ? 'bottom' : 'top')); if (inferred === 'left') return [box.x, cy]; if (inferred === 'right') return [box.x + box.width, cy]; if (inferred === 'top') return [cx, box.y]; return [cx, box.y + box.height]; }
function routeConnection(connection, from, to) { const start = anchor(from, connection.fromSide, [to.x + to.width / 2, to.y + to.height / 2]), end = anchor(to, connection.toSide, [from.x + from.width / 2, from.y + from.height / 2]); if (Array.isArray(connection.via) && connection.via.length) return [start, ...connection.via, end]; const horizontal = Math.abs((to.x + to.width / 2) - (from.x + from.width / 2)) >= Math.abs((to.y + to.height / 2) - (from.y + from.height / 2)); if (horizontal) { const midX = (start[0] + end[0]) / 2; return [start, [midX, start[1]], [midX, end[1]], end]; } const midY = (start[1] + end[1]) / 2; return [start, [start[0], midY], [end[0], midY], end]; }
function pathD(points) { return points.map(([x, y], i) => `${i ? 'L' : 'M'} ${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join(' '); }
function pointAlong(points) { const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1])), total = lengths.reduce((a, b) => a + b, 0) || 1; let target = total / 2; for (let i = 0; i < lengths.length; i += 1) { if (target <= lengths[i]) { const t = target / (lengths[i] || 1); return [points[i][0] + (points[i + 1][0] - points[i][0]) * t, points[i][1] + (points[i + 1][1] - points[i][1]) * t]; } target -= lengths[i]; } return points.at(-1); }
function renderLines(text, x, y, className, maxChars = 22, lineHeight = 14) { return labelLines(text, maxChars).map((line, i) => `<text x="${x}" y="${y + i * lineHeight}" class="${className}">${esc(line)}</text>`).join(''); }

const GEOMETRY_EPS = 1e-6;
function textWidth(value, fontSize) {
  return [...String(value ?? '')].reduce((total, ch) => total + (/[㐀-鿿぀-ヿ]/.test(ch) ? fontSize : /[MW@#]/.test(ch) ? fontSize * .75 : fontSize * .58), 0);
}
function rectOverlap(a, b) {
  return a.x < b.x + b.width - GEOMETRY_EPS && a.x + a.width > b.x + GEOMETRY_EPS && a.y < b.y + b.height - GEOMETRY_EPS && a.y + a.height > b.y + GEOMETRY_EPS;
}
function pointInRectInterior(point, box) {
  return point[0] > box.x + GEOMETRY_EPS && point[0] < box.x + box.width - GEOMETRY_EPS && point[1] > box.y + GEOMETRY_EPS && point[1] < box.y + box.height - GEOMETRY_EPS;
}
function segmentIntersectsRectInterior(a, b, box) {
  const minX = box.x + GEOMETRY_EPS, maxX = box.x + box.width - GEOMETRY_EPS, minY = box.y + GEOMETRY_EPS, maxY = box.y + box.height - GEOMETRY_EPS;
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - minX], [dx, maxX - a[0]], [-dy, a[1] - minY], [dy, maxY - a[1]]]) {
    if (Math.abs(p) < GEOMETRY_EPS) { if (q <= 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return t1 - t0 > GEOMETRY_EPS && t1 > GEOMETRY_EPS && t0 < 1 - GEOMETRY_EPS;
}
function pointOnSide(point, box, side) {
  const x = point[0], y = point[1];
  if (side === 'left' || side === 'right') return Math.abs(x - (side === 'left' ? box.x : box.x + box.width)) <= GEOMETRY_EPS && y >= box.y - GEOMETRY_EPS && y <= box.y + box.height + GEOMETRY_EPS;
  return Math.abs(y - (side === 'top' ? box.y : box.y + box.height)) <= GEOMETRY_EPS && x >= box.x - GEOMETRY_EPS && x <= box.x + box.width + GEOMETRY_EPS;
}
function pointSide(point, box) {
  for (const side of SIDES) if (pointOnSide(point, box, side)) return side;
  return null;
}
function directionLeavesSide(side, from, to) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  return side === 'left' ? dx < -GEOMETRY_EPS : side === 'right' ? dx > GEOMETRY_EPS : side === 'top' ? dy < -GEOMETRY_EPS : dy > GEOMETRY_EPS;
}
function directionEntersSide(side, from, to) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  return side === 'left' ? dx > GEOMETRY_EPS : side === 'right' ? dx < -GEOMETRY_EPS : side === 'top' ? dy > GEOMETRY_EPS : dy < -GEOMETRY_EPS;
}
function geometryFor(diagram) {
  const boxes = layoutComponents(diagram), boundaries = boundaryBoxes(diagram, boxes), edges = (diagram.connections || []).map((connection, index) => {
    const from = boxes.get(connection.from), to = boxes.get(connection.to), points = routeConnection(connection, from, to);
    return { connection, from, to, points, index, labelPoint: pointAlong(points) };
  });
  const viewBox = Array.isArray(diagram.meta?.viewBox) ? { x: 0, y: 0, width: diagram.meta.viewBox[0], height: diagram.meta.viewBox[1] } : null;
  return { boxes, boundaries, edges, viewBox };
}
export function validateGeometry(diagram, geometry = geometryFor(diagram)) {
  const errors = [], add = (code, path, message) => errors.push({ code, path, message });
  const components = [...geometry.boxes.values()];
  const indexById = new Map(diagram.components.map((component, index) => [component.id, index]));
  for (let i = 0; i < components.length; i += 1) for (let j = i + 1; j < components.length; j += 1) if (rectOverlap(components[i], components[j])) add('geometry/node-overlap', `/components/${indexById.get(components[i].c.id)}`, `component ${JSON.stringify(components[i].c.id)} overlaps ${JSON.stringify(components[j].c.id)}`);
  for (const box of components) {
    const c = box.c, index = indexById.get(c.id), label = labelLines(c.label, 24), sub = c.sublabel ? labelLines(c.sublabel, 28) : [], availableWidth = Math.max(0, box.width - 52);
    if (Math.max(...label.map(line => textWidth(line, 13)), 0) > availableWidth || Math.max(...sub.map(line => textWidth(line, 11)), 0) > availableWidth) add('geometry/label-overflow', `/components/${index}/label`, 'label or sublabel exceeds the component width');
    if (label.length * 14 + (sub.length ? sub.length * 12 + 8 : 0) > box.height - 24) add('geometry/label-overflow', `/components/${index}`, 'label and sublabel exceed the component height');
    if (c.tag && textWidth(c.tag, 9) > Math.max(0, box.width - 20)) add('geometry/label-overflow', `/components/${index}/tag`, 'tag exceeds the component width');
  }
  for (const { boundary, x, y, width } of geometry.boundaries) if (textWidth(boundary.label, 12) > Math.max(0, width - 28)) add('geometry/label-overflow', '/boundaries', `boundary label ${JSON.stringify(boundary.label)} exceeds its boundary width`);
  for (const edge of geometry.edges) {
    const { connection, from, to, points, index, labelPoint } = edge, fromSide = connection.fromSide || pointSide(points[0], from), toSide = connection.toSide || pointSide(points.at(-1), to);
    if (!fromSide || !toSide || !pointOnSide(points[0], from, fromSide) || !pointOnSide(points.at(-1), to, toSide)) add('geometry/anchor', `/connections/${index}`, 'connection endpoint is not on the declared component side');
    if (points.length > 1 && !directionLeavesSide(fromSide, points[0], points[1])) add('geometry/anchor-direction', `/connections/${index}/fromSide`, 'connection first segment enters the source component');
    if (points.length > 1 && !directionEntersSide(toSide, points.at(-2), points.at(-1))) add('geometry/anchor-direction', `/connections/${index}/toSide`, 'connection last segment enters the target from the wrong direction');
    for (const [[a, b], segmentIndex] of points.slice(1).map((point, i) => [[points[i], point], i])) for (const box of components) if (![connection.from, connection.to].includes(box.c.id) && segmentIntersectsRectInterior(a, b, box)) add('geometry/edge-crosses-node', `/connections/${index}/segments/${segmentIndex}`, `connection crosses component ${JSON.stringify(box.c.id)}`);
    if (connection.label && geometry.viewBox) {
      const width = Math.max(28, String(connection.label).length * 6.2 + 8), x = labelPoint[0] - 4 - width / 2, y = labelPoint[1] - 19;
      if (x < geometry.viewBox.x || y < geometry.viewBox.y || x + width > geometry.viewBox.x + geometry.viewBox.width || y + 16 > geometry.viewBox.y + geometry.viewBox.height) add('geometry/viewbox-overflow', `/connections/${index}/label`, 'edge label exceeds the explicit viewBox');
    }
  }
  if (geometry.viewBox) {
    const inside = (x, y) => x >= geometry.viewBox.x - GEOMETRY_EPS && y >= geometry.viewBox.y - GEOMETRY_EPS && x <= geometry.viewBox.x + geometry.viewBox.width + GEOMETRY_EPS && y <= geometry.viewBox.y + geometry.viewBox.height + GEOMETRY_EPS;
    for (const box of [...components, ...geometry.boundaries]) if (!inside(box.x, box.y) || !inside(box.x + box.width, box.y + box.height)) add('geometry/viewbox-overflow', box.c ? `/components/${indexById.get(box.c.id)}` : '/boundaries', 'geometry exceeds the explicit viewBox');
    for (const edge of geometry.edges) if (edge.points.some(point => !inside(point[0], point[1]))) add('geometry/viewbox-overflow', `/connections/${edge.index}`, 'connection exceeds the explicit viewBox');
  }
  return errors;
}

export function renderArchitecture(diagram) {
  const validation = validateArchitecture(diagram);
  if (validation.errors.length) { const error = new Error(`architecture validation failed:\n${validation.errors.map(e => `${e.path} ${e.message}`).join('\n')}`); error.diagnostics = validation; throw error; }
  const geometry = geometryFor(diagram), { boxes, boundaries, edges } = geometry;
  const all = [...boxes.values(), ...boundaries], minX = Math.min(0, ...all.map(b => b.x)), minY = Math.min(0, ...all.map(b => b.y)), maxX = Math.max(...all.map(b => b.x + b.width), ...edges.flatMap(e => e.points.map(p => p[0]))) + 52, maxY = Math.max(...all.map(b => b.y + b.height), ...edges.flatMap(e => e.points.map(p => p[1]))) + 76;
  const viewBox = Array.isArray(diagram.meta.viewBox) ? [0, 0, ...diagram.meta.viewBox] : [Math.floor(minX - 8), Math.floor(minY - 8), Math.ceil(maxX - minX + 8), Math.ceil(maxY - minY + 8)], title = diagram.meta.title, subtitle = diagram.meta.subtitle || `Architecture overview with ${boxes.size} components and ${edges.length} connections.`, locale = String(diagram.meta.locale || 'en').split('-')[0];
  const boundarySvg = boundaries.map(({ boundary, x, y, width, height }) => `<g class="archify-boundary" data-boundary-kind="${esc(boundary.kind || 'region')}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12"/><text x="${x + 14}" y="${y + 20}" class="boundary-label">${esc(boundary.label)}</text></g>`).join('');
  const edgeSvg = edges.map(({ connection, points, labelPoint, index }) => { const edgeId = connection.id || `edge-${index + 1}`, label = connection.label ? `<g class="edge-label" transform="translate(${labelPoint[0]} ${labelPoint[1] - 8})"><rect x="-4" y="-11" width="${Math.max(28, String(connection.label).length * 6.2 + 8)}" height="16" rx="5"/><text x="0" y="0">${esc(connection.label)}</text></g>` : ''; return `<g class="archify-edge" id="${esc(edgeId)}" data-edge-from="${esc(connection.from)}" data-edge-to="${esc(connection.to)}"${connection.label ? ` data-edge-label="${esc(connection.label)}"` : ''}><path d="${pathD(points)}" marker-end="url(#archify-arrow)"/>${label}</g>`; }).join('');
  const nodeSvg = [...boxes.values()].map(({ c, x, y, width, height }) => { const tone = TYPES.has(c.type) ? c.type : 'external', icon = renderIcon(c, x + 14, y + 15, 18), label = renderLines(c.label, x + 42, y + 28, 'node-label', 24, 14), sub = c.sublabel ? renderLines(c.sublabel, x + 42, y + height - 16, 'node-sublabel', 28, 12) : '', tag = c.tag ? `<text x="${x + width - 10}" y="${y + 16}" text-anchor="end" class="node-tag">${esc(c.tag)}</text>` : ''; return `<g class="archify-node tone-${esc(tone)}" id="node-${esc(c.id)}" data-node-id="${esc(c.id)}" data-node-kind="${esc(iconKey(c))}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10"/><title>${esc([c.label, c.sublabel, c.tag].filter(Boolean).join(' · '))}</title>${icon}${label}${sub}${tag}</g>`; }).join('');
  const metadata = JSON.stringify({ schema_version: 1, diagram_type: 'architecture', source: 'archify-adapter', brand_marks: 'excluded', warnings: validation.warnings }, null, 2).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="${esc(locale)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>:root{color-scheme:light;--paper:#f7f5ef;--ink:#1f2933;--muted:#66717d;--rule:#d9d3c7;--accent:#2563eb;--edge:#64748b;--mask:#fffdf8}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}main{max-width:1440px;margin:0 auto;padding:32px}h1{font-size:22px;margin:0 0 6px}p.subtitle{margin:0 0 20px;color:var(--muted);font-size:13px}svg{display:block;width:100%;height:auto;background:var(--mask);border:1px solid var(--rule);border-radius:16px;box-shadow:0 8px 24px rgb(31 41 51 / 7%)}.archify-boundary rect{fill:#eef3f8;fill-opacity:.52;stroke:#8da4ba;stroke-dasharray:6 4;stroke-width:1}.boundary-label{font-size:12px;font-weight:650;fill:#526779}.archify-edge path{fill:none;stroke:var(--edge);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.edge-label rect{fill:var(--mask);stroke:var(--rule);stroke-width:.8}.edge-label text{font-size:10px;fill:var(--ink)}.archify-node rect{fill:var(--mask);stroke:var(--rule);stroke-width:1.3}.archify-node .node-label{font-size:13px;font-weight:650;fill:var(--ink)}.archify-node .node-sublabel{font-size:11px;fill:var(--muted)}.archify-node .node-tag{font-size:9px;fill:var(--muted)}.archify-icon{color:var(--accent)}.tone-database .archify-icon,.tone-storage .archify-icon{color:#a16207}.tone-security .archify-icon{color:#b91c1c}.tone-messagebus .archify-icon,.tone-api .archify-icon{color:#0f766e}.tone-cloud .archify-icon{color:#7c3aed}.sigil-fill{fill:currentColor;stroke:none}@media (max-width:700px){main{padding:16px}h1{font-size:18px}}</style></head><body><main><h1>${esc(title)}</h1><p class="subtitle">${esc(subtitle)}</p><svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(' ')}" role="img" aria-labelledby="archify-title archify-description" data-archify-no-brand-marks="true"><title id="archify-title">${esc(title)}</title><desc id="archify-description">${esc(subtitle)}</desc><defs><marker id="archify-arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><path d="M0 0 10 3.5 0 7Z" fill="var(--edge)"/></marker></defs>${boundarySvg}${edgeSvg}${nodeSvg}</svg><script type="application/json" id="archify-metadata">${metadata}</script></main></body></html>`;
}
