import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { projectGitEnvironment } from './project-storage.mjs';

const LIMITS = Object.freeze({ entries: 6000, files: 1000, bytesPerFile: 512 * 1024, totalBytes: 16 * 1024 * 1024, depth: 14, findings: 2000 });
const ROOTS = ['docs', 'openspec', '_bmad-output', 'bmad-output', 'specs', 'plans'];
const ROOT_FILES = ['README.md', 'CLAUDE.md', 'AGENTS.md', 'CHANGELOG.md'];
const SKIP = new Set(['.git', '.aib-runtime', '.lingmiao', 'node_modules', 'vendor', 'dist', 'build']);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const portable = name => name.split(path.sep).join('/');
const relativeSafe = name => typeof name === 'string' && name.length > 0 && !name.includes('\0') &&
  !name.includes('\\') && !path.posix.isAbsolute(name) && !path.win32.isAbsolute(name) &&
  name.split('/').every(part => part && part !== '.' && part !== '..');

function inspectPath(root, relative) {
  if (!relativeSafe(relative)) return { state: 'unsafe' };
  let current = root;
  for (const part of relative.split('/')) {
    current = path.join(current, part);
    try {
      const st = fs.lstatSync(current);
      if (st.isSymbolicLink()) return { state: 'symlink' };
      if (current !== path.join(root, ...relative.split('/')) && !st.isDirectory()) return { state: 'missing' };
      if (current === path.join(root, ...relative.split('/'))) return { state: 'present', st, file: current };
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return { state: 'missing' };
      return { state: 'unreadable' };
    }
  }
  return { state: 'missing' };
}

function metadata(text) {
  const front = text.match(/^---\r?\n([\s\S]{0,8192}?)\r?\n---(?:\r?\n|$)/)?.[1] || '';
  const read = key => {
    const matches = [...front.matchAll(new RegExp('^' + key + ':\\s*["\\x27]?([A-Za-z0-9][A-Za-z0-9._:/-]{0,127})["\\x27]?\\s*$', 'gm'))];
    return matches.length === 1 ? matches[0][1] : null;
  };
  return { featureRef: read('featureRef'), contractVersion: read('contractVersion') };
}

function classify(relative, meta) {
  const lower = relative.toLowerCase();
  const parts = lower.split('/');
  const file = parts.at(-1);
  const old = /^docs\/superpowers\/(specs|plans)\//.exec(lower);
  if (old) return { kind: 'legacy-candidate', framework: 'superpowers', hint: old[1] === 'specs' ? 'design-or-spec' : 'plan-or-history' };
  if (/^(?:docs\/)?openspec\//.test(lower)) return { kind: 'legacy-candidate', framework: 'openspec', hint: 'spec-change-or-history' };
  if (/^(?:_bmad-output|bmad-output|docs\/(?:bmad|_bmad-output|bmad-output))\//.test(lower)) return { kind: 'legacy-candidate', framework: 'bmad', hint: 'classify-content' };
  if (/^(?:docs\/)?(?:specs|plans)\//.test(lower)) return { kind: 'convention-candidate', hint: 'project-convention-or-legacy' };
  if (parts[0] === 'docs' && parts.length >= 4 && ['features', 'refinements', 'tasks', 'discovery'].includes(parts[1])) {
    return { kind: parts[1] === 'features' ? 'feature-document' : 'stage-document', slug: parts[2] };
  }
  if (/^docs\/delivery\/[^/]+\.md$/.test(lower)) return { kind: 'stage-document', slug: file.slice(0, -3) };
  if (meta.featureRef && ['feature-spec.md', 'tasks.md'].includes(file)) return { kind: 'feature-document' };
  return { kind: 'project-document' };
}

function revision(root, env) {
  const result = spawnSync('git', ['-C', root, 'rev-parse', '--verify', 'HEAD'], {
    cwd: root, env: { ...projectGitEnvironment(env), GIT_OPTIONAL_LOCKS: '0' },
    encoding: 'utf8', timeout: 3000, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
  });
  const value = result.stdout?.trim();
  return result.status === 0 && /^[a-f0-9]{40,64}$/i.test(value || '') ? value : null;
}

// Deliberately limited Markdown inspection: no external requests, code fences,
// inline code, reference-style links, anchors or arbitrary config evaluation.
function links(text) {
  const out = [];
  let fence = null;
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    const marker = /^\s{0,3}(\x60{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker[0] === fence[0] && marker.length >= fence.length) fence = null;
      continue;
    }
    if (fence || /^(?: {4}|\t)/.test(line)) continue;
    const clean = line.replace(/\x60+[^\x60]*\x60+/g, '');
    for (const match of clean.matchAll(/\]\(\s*(?:<([^>\n]+)>|([^\s()]+))(?:\s+["'][^"']*["'])?\s*\)/g)) {
      const raw = match[1] || match[2];
      if (/^(?:[a-z][a-z0-9+.-]*:|\/|#|\\)/i.test(raw)) continue;
      // Do not expose query strings or fragments in diagnostic output.
      try {
        const target = decodeURIComponent(raw.split(/[?#]/, 1)[0]);
        if (target && !target.includes('\\') && !target.includes('\0')) out.push({ target, line: index + 1 });
      } catch { /* malformed escapes need semantic review, not a guessed path */ }
    }
  }
  return out;
}

/** Read-only inventory. Paths and hashes, never document bodies or automatic renames. */
export function inspectFormalDocuments(context, { env = process.env } = {}) {
  const root = path.resolve(context.root);
  const files = [], findings = [], problems = [];
  let entries = 0, bytes = 0, truncated = false, omittedFindings = 0;
  const report = { kind: 'formal-document-governance', projectRoot: root, revision: null,
    readOnly: true, status: 'NOT_RUN', files, findings, problems, limits: LIMITS,
    scope: [...ROOTS, ...ROOT_FILES], referenceCoverage: 'simple relative Markdown inline links only',
    semanticStatus: 'NOT_RUN', migrationExecutor: 'dev-doc', automaticMigration: false };
  const finding = item => { if (findings.length < LIMITS.findings) findings.push(item); else omittedFindings++; };
  function visit(relative, depth = 0) {
    if (truncated) return;
    if (++entries > LIMITS.entries || depth > LIMITS.depth) {
      truncated = true; problems.push({ path: relative, reason: 'SCAN_LIMIT' }); return;
    }
    const inspected = inspectPath(root, relative);
    if (inspected.state === 'missing') return;
    if (inspected.state !== 'present') {
      problems.push({ path: relative, reason: inspected.state.toUpperCase() }); return;
    }
    if (inspected.st.isDirectory()) {
      // A nested Git checkout is not part of this project's document scope.
      if (fs.existsSync(path.join(inspected.file, '.git'))) {
        problems.push({ path: relative, reason: 'NESTED_GIT_PROJECT' }); return;
      }
      let names;
      try { names = fs.readdirSync(inspected.file).sort(); }
      catch { problems.push({ path: relative, reason: 'UNREADABLE' }); return; }
      for (const name of names) {
        if (truncated) break;
        if (!SKIP.has(name) && !name.startsWith('.')) visit(relative + '/' + name, depth + 1);
      }
      return;
    }
    if (!inspected.st.isFile() || !/\.md(?:own)?$/i.test(relative)) return;
    if (files.length >= LIMITS.files || bytes + inspected.st.size > LIMITS.totalBytes) {
      truncated = true; problems.push({ path: relative, reason: 'SCAN_LIMIT' }); return;
    }
    if (inspected.st.size > LIMITS.bytesPerFile) {
      problems.push({ path: relative, reason: 'FILE_TOO_LARGE' }); return;
    }
    try {
      // Recheck the leaf and cap the read; no writes or traversal through symlinks.
      const current = inspectPath(root, relative);
      if (current.state !== 'present' || !current.st.isFile() || current.st.size > LIMITS.bytesPerFile) throw new Error('changed');
      const data = fs.readFileSync(current.file);
      if (data.length > LIMITS.bytesPerFile || bytes + data.length > LIMITS.totalBytes) {
        truncated = true; problems.push({ path: relative, reason: 'SCAN_LIMIT' }); return;
      }
      const text = new TextDecoder('utf-8', { fatal: true }).decode(data);
      bytes += data.length;
      const meta = metadata(text), classification = classify(relative, meta);
      files.push({ path: relative, sha256: hash(data), ...meta, ...classification });
      if (classification.kind === 'legacy-candidate' || classification.kind === 'convention-candidate') {
        finding({ kind: classification.kind, path: relative, framework: classification.framework || null,
          hint: classification.hint, disposition: 'semantic-review-required' });
      }
      for (const link of links(text)) {
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(relative), link.target));
        if (!relativeSafe(resolved)) {
          if (resolved !== '.') finding({ kind: 'out-of-scope-link', path: relative, line: link.line });
          continue;
        }
        const target = inspectPath(root, resolved);
        if (target.state === 'missing') finding({ kind: 'possible-broken-link', path: relative, target: resolved, line: link.line });
        else if (target.state !== 'present') finding({ kind: 'unverified-link', path: relative, target: resolved, line: link.line });
      }
    } catch { problems.push({ path: relative, reason: 'UNREADABLE_OR_CHANGED' }); }
  }
  try {
    if (!fs.statSync(root).isDirectory()) throw new Error('not a directory');
    report.revision = revision(root, env);
    for (const relative of report.scope) visit(relative);
    const byRef = new Map(), bySlug = new Map();
    for (const file of files) {
      const name = path.posix.basename(file.path).toLowerCase();
      if (file.featureRef && ['feature-spec.md', 'tasks.md'].includes(name)) {
        const key = file.featureRef + ':' + name;
        if (!byRef.has(key)) byRef.set(key, []);
        byRef.get(key).push(file.path);
      }
      if (file.slug) {
        if (!bySlug.has(file.slug)) bySlug.set(file.slug, []);
        bySlug.get(file.slug).push(file);
      }
    }
    for (const [identity, paths] of byRef) if (paths.length > 1) finding({ kind: 'possible-duplicate-authority', identity, paths });
    for (const [slug, group] of bySlug) {
      if (group.some(file => file.kind === 'stage-document') && new Set(group.map(file => file.path.split('/')[1])).size > 1) {
        finding({ kind: 'possible-split-feature', slug, paths: group.map(file => file.path), disposition: 'verify-project-convention-and-identity' });
      }
    }
    report.truncated = truncated || omittedFindings > 0;
    report.omittedFindings = omittedFindings;
    report.counts = { files: files.length, bytes, legacy: files.filter(file => file.kind === 'legacy-candidate').length,
      conventionCandidates: files.filter(file => file.kind === 'convention-candidate').length,
      findings: findings.length, problems: problems.length };
    report.snapshot = hash(JSON.stringify({ root, revision: report.revision, files: files.map(({ path, sha256 }) => ({ path, sha256 })) }));
    // Discovery findings are advisory, not release gates. Incomplete scans must not pass.
    report.status = problems.length || report.truncated ? 'BLOCKED' : 'PASS';
    report.needsReview = findings.length > 0 || problems.length > 0;
  } catch { report.status = 'BLOCKED'; report.needsReview = true; problems.push({ reason: 'PROJECT_SCAN_FAILED' }); }
  return report;
}
