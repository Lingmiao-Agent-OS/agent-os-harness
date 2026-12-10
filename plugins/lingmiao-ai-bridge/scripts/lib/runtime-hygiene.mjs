import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { projectGitEnvironment } from './project-storage.mjs';

export const IGNORE_MARKERS = Object.freeze({ start: '# BEGIN AIB MANAGED LOCAL STATE', end: '# END AIB MANAGED LOCAL STATE' });
const LOCAL_PATHS = [
  { name: '.aib-runtime', directory: true, samples: ['checkpoint.json', 'state/CURRENT_STATE.md', 'handoff/index.json'] },
  { name: '.lingmiao', directory: true, samples: ['config.toml', 'attachments/aib-probe.txt'] },
  { name: '.octop-memory.json', directory: false },
  { name: '.octop-memory', directory: true },
];
const LEGACY_DIRECTORIES = ['.aib/brainstorm', '.superpowers/handoff', '.superpowers/brainstorm'];
const LEGACY_FILES = ['.superpowers/state/CURRENT_STATE.md'];
const fail = code => { const error = new Error(code); error.code = code; throw error; };
const posix = value => value.split(path.sep).join('/');
const inside = (root, file) => { const rel = path.relative(root, file); return rel === '' || (rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel)); };

// Repository selection must not be redirected by the caller's GIT_DIR/index/worktree.
function git(root, args, env, input) {
  return spawnSync('git', ['-c', 'core.fsmonitor=false', '-C', root, ...args], {
    env: { ...projectGitEnvironment(env), GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C' }, input, encoding: 'utf8',
    timeout: 5000, maxBuffer: 8 * 1024 * 1024, windowsHide: true, shell: false,
  });
}

function gitRoot(root, env) {
  const result = git(root, ['rev-parse', '--show-toplevel'], env);
  if (result.error?.code === 'ENOENT') fail('GIT_NOT_AVAILABLE');
  if (result.status !== 0) {
    if (/not a git repository|must be run in a work tree/i.test(result.stderr || '')) return null;
    fail('GIT_ROOT_UNAVAILABLE');
  }
  return path.resolve(result.stdout.replace(/\r?\n$/, ''));
}

function lstat(file) { try { return fs.lstatSync(file); } catch (error) { if (error.code === 'ENOENT') return null; throw error; } }

/** Validate each existing component beneath the selected root, including dangling links. */
function safePath(root, relative) {
  const absolute = path.resolve(root, relative);
  if (!inside(root, absolute)) fail('PATH_OUTSIDE_PROJECT');
  const rootStat = lstat(root);
  if (!rootStat?.isDirectory() || rootStat.isSymbolicLink()) fail('UNSAFE_PROJECT_ROOT');
  const parts = path.relative(root, absolute).split(path.sep).filter(Boolean);
  let current = root;
  for (let i = 0; i < parts.length; i++) {
    current = path.join(current, parts[i]);
    const stat = lstat(current);
    if (!stat) continue;
    if (stat.isSymbolicLink()) fail('SYMLINK_RUNTIME_PATH');
    if (i < parts.length - 1 && !stat.isDirectory()) fail('UNSAFE_RUNTIME_PARENT');
  }
  return absolute;
}

function snapshot(file) {
  const stat = lstat(file);
  if (!stat) return { exists: false, bytes: Buffer.alloc(0), mode: 0o644, identity: '' };
  if (stat.isSymbolicLink() || !stat.isFile()) fail('UNSAFE_GITIGNORE');
  const bytes = fs.readFileSync(file);
  // A non-UTF-8 ignore file must not be rewritten through a lossy conversion.
  if (!Buffer.from(bytes.toString('utf8')).equals(bytes)) fail('NON_UTF8_GITIGNORE');
  return { exists: true, bytes, mode: stat.mode & 0o777, identity: `${stat.dev}:${stat.ino}:${stat.mtimeMs}:${stat.size}` };
}

function sameSnapshot(a, b) { return a.exists === b.exists && a.identity === b.identity && a.mode === b.mode && a.bytes.equals(b.bytes); }

function managedBlock(text) {
  const lines = text.split(/(?<=\n)/);
  let offset = 0, start = null, end = null, starts = 0, ends = 0;
  for (const line of lines) {
    const clean = line.replace(/\r?\n$/, '');
    if (clean === IGNORE_MARKERS.start) { starts++; start = offset; }
    if (clean === IGNORE_MARKERS.end) { ends++; end = offset + clean.length; }
    offset += line.length;
  }
  if (!starts && !ends) return { start: -1, end: -1, patterns: [], outside: text };
  if (starts !== 1 || ends !== 1 || end <= start) fail('AMBIGUOUS_GITIGNORE_BLOCK');
  const patterns = text.slice(start, end).split(/\r?\n/).filter(line => line && !line.startsWith('#'));
  if (patterns.some(line => !line.startsWith('/') || line.startsWith('!') || !/\/(?:\.aib-runtime|\.lingmiao|\.octop-memory(?:\.json)?|\.aib\/brainstorm|\.superpowers\/(?:handoff|brainstorm|state\/CURRENT_STATE\.md))\/?$/.test(line))) fail('UNRECOGNIZED_GITIGNORE_BLOCK');
  return { start, end, patterns, outside: text.slice(0, start) + text.slice(end) };
}

const ignoreLiteral = value => value.replace(/[\\*?\[\]#!]/g, '\\$&');
const matchesPath = (entry, file) => file === entry.relative || (entry.directory && file.startsWith(`${entry.relative}/`));

function entriesFor(root, repository) {
  const prefix = posix(path.relative(repository, root));
  if (!inside(repository, root)) fail('PROJECT_OUTSIDE_GIT_WORKTREE');
  const local = [...LOCAL_PATHS];
  for (const name of LEGACY_DIRECTORIES) if (lstat(path.join(root, name))) local.push({ name, directory: true, legacy: true });
  for (const name of LEGACY_FILES) if (lstat(path.join(root, name))) local.push({ name, directory: false, legacy: true });
  return local.map(entry => {
    safePath(root, entry.name);
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (/[\r\n]/.test(relative)) fail('UNREPRESENTABLE_GITIGNORE_PATH');
    return { ...entry, relative, rule: `/${ignoreLiteral(relative)}${entry.directory ? '/' : ''}` };
  });
}

function localGitFiles(repository, entries, env, others = false) {
  const result = git(repository, ['ls-files', '-z', others ? '--others' : '--cached', '--', ...entries.map(entry => `:(literal)${entry.relative}`)], env);
  if (result.status !== 0) fail('GIT_INDEX_UNAVAILABLE');
  return [...new Set(result.stdout.split('\0').filter(file => file && entries.some(entry => matchesPath(entry, file))))].sort();
}

function ignoreMatches(repository, candidates, env) {
  const names = [...new Set(candidates)];
  if (!names.length) return new Map();
  const result = git(repository, ['check-ignore', '--no-index', '--verbose', '--non-matching', '-z', '--stdin'], env, names.join('\0') + '\0');
  if (![0, 1].includes(result.status)) fail('GIT_IGNORE_CHECK_FAILED');
  const fields = result.stdout.split('\0'), matches = new Map();
  for (let i = 0; i + 3 < fields.length; i += 4) {
    const [source, line, pattern, file] = fields.slice(i, i + 4);
    matches.set(file, { file, source, line: Number(line) || null, pattern, ignored: Boolean(pattern) && !pattern.startsWith('!') });
  }
  if (names.some(name => !matches.has(name))) fail('GIT_IGNORE_CHECK_INCOMPLETE');
  return matches;
}

function ignoreNegations(repository, root, outside) {
  const negations = [];
  const collect = (text, scope) => {
    for (const pattern of text.split(/\r?\n/)) {
      if (pattern.startsWith('!')) negations.push({ pattern, scope });
    }
  };
  collect(outside, '');
  // 子项目的 .gitignore 也可能明确要求保留某些运行文件，且优先级更高。
  for (let relative = path.relative(repository, root); relative && relative !== '.'; relative = path.dirname(relative)) {
    const scope = `${posix(relative)}/`;
    const file = safePath(repository, `${scope}.gitignore`);
    collect(snapshot(file).bytes.toString('utf8'), scope);
  }
  return negations;
}

function candidatesFor(entries, tracked, negations) {
  const candidates = [...tracked];
  for (const entry of entries) {
    candidates.push(entry.relative + (entry.directory ? '/' : ''));
    if (entry.directory) for (const sample of ['aib-doctor-probe.tmp', ...(entry.samples || [])]) candidates.push(`${entry.relative}/${sample}`);
  }
  // Ask Git about exact local-path exceptions even before the file exists.
  // Generic exceptions elsewhere (for example !**/.env.example) are checked
  // against actual local files above; they do not name this private namespace.
  for (const { pattern, scope } of negations) {
    const body = pattern.slice(1).replace(/^\//, '').replace(/\/$/, '');
    if (/[*?\[]/.test(body.replace(/\\./g, ''))) continue;
    const concrete = body.replace(/\\(.)/g, '$1');
    if (concrete && !concrete.includes('..')) candidates.push(scope + concrete);
  }
  return [...new Set(candidates.filter(file => file && !file.includes('\0') && entries.some(entry => matchesPath(entry, file)))
    .map(file => entries.some(entry => entry.directory && file === entry.relative) ? `${file}/` : file))];
}

function sharedIgnore(match) {
  return match?.ignored && (match.source === '.gitignore' || (!path.isAbsolute(match.source) && !match.source.startsWith('../') && match.source.endsWith('/.gitignore')));
}

// Git does not report a negated directory pattern for a directory that does not
// exist yet. Respect that explicit intent before installing a future ignore.
function explicitNegationConflicts(negations, entries) {
  const conflicts = [];
  for (const { pattern: line, scope } of negations) {
    const pattern = line.slice(1), body = pattern.replace(/^\//, '').replace(/\/$/, '');
    let fixed = '', complex = false;
    for (let i = 0; i < body.length; i++) {
      if (body[i] === '\\' && i + 1 < body.length) fixed += body[++i];
      else if ('*?['.includes(body[i])) { complex = true; break; }
      else fixed += body[i];
    }
    const prefix = fixed.slice(0, fixed.lastIndexOf('/') + 1).replace(/\/$/, '');
    for (const entry of entries) {
      // A single made-up filename cannot establish safety for [ab], [!a], *,
      // or wildcard parent directories. Refuse possible overlap conservatively;
      // a disjoint literal directory prefix is enough to rule it out.
      const relative = entry.relative.slice(scope.length);
      const namedRuntime = body.includes(path.posix.basename(entry.name).replace(/^\./, ''));
      const wildcardRuntimeDirectory = pattern.endsWith('/') && (!prefix && (body === '*' || body === '**' || body.startsWith('.')));
      const possible = complex && (prefix
        ? relative === prefix || relative.startsWith(`${prefix}/`) || prefix.startsWith(`${relative}/`)
        : namedRuntime || wildcardRuntimeDirectory || body.startsWith('.'));
      const directory = !complex && entry.directory && (fixed === relative || (!pattern.startsWith('/') && !fixed.includes('/') && fixed === path.posix.basename(relative)));
      if (possible || directory) conflicts.push({ file: entry.relative + (entry.directory ? '/' : ''), source: `${scope}.gitignore`, line: null, pattern: line, ignored: false, ...(possible ? { possibleOverlap: true } : {}) });
    }
  }
  return conflicts;
}

function atomicIgnore(repository, file, before, after) {
  const lock = `${file}.aib-lock`, token = crypto.randomUUID();
  let lockFd, temp, executed = false;
  try {
    safePath(repository, path.relative(repository, file));
    if (before.exists && !(before.mode & 0o222)) fail('GITIGNORE_READ_ONLY');
    if (!(fs.statSync(repository).mode & 0o222)) fail('GITIGNORE_DIRECTORY_READ_ONLY');
    try { lockFd = fs.openSync(lock, 'wx', 0o600); } catch (error) { if (error.code === 'EEXIST') fail('GITIGNORE_LOCKED'); throw error; }
    executed = true;
    fs.writeFileSync(lockFd, token);
    if (!sameSnapshot(snapshot(file), before)) fail('GITIGNORE_CHANGED_CONCURRENTLY');
    temp = `${file}.aib-${token}.tmp`;
    const fd = fs.openSync(temp, 'wx', before.mode);
    try {
      fs.writeFileSync(fd, after);
      // 创建临时文件会应用 umask，原有 .gitignore 的模式不能因此改变。
      if (before.exists) fs.fchmodSync(fd, before.mode);
      fs.fsyncSync(fd);
    } finally { fs.closeSync(fd); }
    safePath(repository, path.relative(repository, file));
    if (!sameSnapshot(snapshot(file), before)) fail('GITIGNORE_CHANGED_CONCURRENTLY');
    fs.renameSync(temp, file);
    temp = null;
    return { executed, changed: true };
  } catch (error) { error.executed = executed; throw error; }
  finally {
    if (temp) { try { fs.unlinkSync(temp); } catch {} }
    if (lockFd !== undefined) {
      const held = fs.fstatSync(lockFd);
      fs.closeSync(lockFd);
      const current = lstat(lock);
      if (current && current.dev === held.dev && current.ino === held.ino) fs.unlinkSync(lock);
    }
  }
}

/** Doctor 只修改托管忽略区块，不触碰 Git 索引。 */
export function runtimeHygiene(context, { write = false, env = process.env } = {}) {
  const projectRoot = path.resolve(context.root);
  let result = { kind: 'runtime-gitignore', projectRoot, status: 'NOT_RUN', changed: false, executed: false, rules: [], trackedPaths: [], negationConflicts: [], missing: [] };
  try {
    safePath(projectRoot, '.gitignore');
    // Git 返回物理工作树路径；先对齐 macOS /var 等路径别名，再计算相对位置。
    const root = fs.realpathSync(projectRoot);
    const repository = gitRoot(root, env);
    if (!repository) return { ...result, reason: 'NOT_A_GIT_WORKTREE' };
    const file = safePath(repository, '.gitignore'), before = snapshot(file), text = before.bytes.toString('utf8');
    const block = managedBlock(text), entries = entriesFor(root, repository);
    const tracked = localGitFiles(repository, entries, env);
    const untracked = localGitFiles(repository, entries, env, true);
    const negations = ignoreNegations(repository, root, block.outside);
    const candidates = candidatesFor(entries, [...tracked, ...untracked], negations);
    let matches = ignoreMatches(repository, candidates, env);
    const conflicts = [...matches.values()].filter(match => match.pattern.startsWith('!')).concat(explicitNegationConflicts(negations, entries));
    const missing = entries.filter(entry => {
      const primary = [entry.relative + (entry.directory ? '/' : ''), ...(entry.directory ? [`${entry.relative}/aib-doctor-probe.tmp`] : [])];
      return !primary.every(candidate => sharedIgnore(matches.get(candidate)));
    });
    result = { ...result, gitRoot: repository, file, rules: entries.map(entry => entry.rule), trackedPaths: tracked, negationConflicts: conflicts, missing: missing.map(entry => entry.rule) };
    if (conflicts.length) return { ...result, status: 'BLOCKED', error: true, reason: 'EXPLICIT_GITIGNORE_NEGATION', advice: 'Resolve the listed intentional exceptions before Doctor adds runtime ignores. User rules were preserved.' };
    const additions = missing.map(entry => entry.rule).filter(rule => !block.patterns.includes(rule));
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const insertion = block.end - IGNORE_MARKERS.end.length;
    const after = !additions.length ? text : block.start >= 0
      ? text.slice(0, insertion) + additions.join(eol) + eol + text.slice(insertion)
      : text + (text && !text.endsWith('\n') ? eol : '') + (text ? eol : '')
        + [IGNORE_MARKERS.start, ...additions, IGNORE_MARKERS.end, ''].join(eol);
    result.wouldChange = after !== text;
    if (!write || !result.wouldChange) return { ...result, status: missing.length ? 'NOT_RUN' : 'PASS', reason: missing.length ? 'RUNTIME_IGNORES_MISSING' : 'RUNTIME_IGNORES_CURRENT' };
    Object.assign(result, atomicIgnore(repository, file, before, after));
    matches = ignoreMatches(repository, candidates, env);
    const uncovered = [...matches.values()].filter(match => !match.ignored);
    return { ...result, status: uncovered.length ? 'FAIL' : 'PASS', error: uncovered.length > 0, missing: uncovered.map(match => match.file), reason: uncovered.length ? 'RUNTIME_IGNORE_VERIFICATION_FAILED' : 'RUNTIME_IGNORES_UPDATED' };
  } catch (error) {
    return { ...result, status: 'BLOCKED', error: true, executed: result.executed || Boolean(error.executed), reason: error.code || 'RUNTIME_HYGIENE_FAILED' };
  }
}

function collectFiles(root, relative, files, problems) {
  let file;
  try {
    file = safePath(root, relative);
    const stat = lstat(file);
    if (!stat) return;
    if (stat.isFile()) { files.push(relative); return; }
    if (!stat.isDirectory() || posix(relative) === '.superpowers/state/CURRENT_STATE.md') fail('UNSAFE_LEGACY_FILE');
    for (const name of fs.readdirSync(file).sort()) {
      if (files.length >= 1000) fail('LEGACY_FILE_LIMIT');
      collectFiles(root, path.join(relative, name), files, problems);
    }
  } catch (error) { problems.push({ path: posix(relative), reason: error.code || 'LEGACY_READ_FAILED' }); }
}

export function legacyRuntimeTarget(relative, pathApi = path) {
  const portable = pathApi.normalize(relative).split(pathApi.sep).join('/');
  if (portable === '.superpowers/state/CURRENT_STATE.md') return pathApi.join('.aib-runtime', 'state', 'CURRENT_STATE.md');
  const prefix = '.superpowers/handoff/';
  if (!portable.startsWith(prefix) || portable.slice(prefix.length).split('/').some(part => !part || part === '..')) fail('UNKNOWN_LEGACY_SOURCE');
  return pathApi.join('.aib-runtime', 'handoff', 'legacy', ...portable.slice(prefix.length).split('/'));
}

/** Read only: established project state is not inferred from arbitrary filenames. */
export function inspectLegacyRuntime(context, { env = process.env } = {}) {
  const root = path.resolve(context.root), files = [], problems = [], candidates = [], knowledge = [];
  collectFiles(root, '.superpowers/state/CURRENT_STATE.md', files, problems);
  collectFiles(root, '.superpowers/handoff', files, problems);
  for (const relative of files) {
    const destination = posix(legacyRuntimeTarget(relative));
    try {
      const source = safePath(root, relative);
      const target = safePath(root, destination), stat = lstat(target);
      if (stat && !stat.isFile()) fail('UNSAFE_MIGRATION_TARGET');
      const state = !stat ? 'pending' : fs.readFileSync(source).equals(fs.readFileSync(target)) ? 'identical' : 'conflict';
      candidates.push({ source: posix(relative), target: destination, state });
    } catch (error) { problems.push({ path: destination, reason: error.code || 'LEGACY_READ_FAILED' }); }
  }
  for (const name of ['KNOWN_FAILURES.md', 'LEARNING_BACKLOG.md']) {
    const file = path.join('.superpowers', 'state', name);
    if (lstat(path.join(root, file))) knowledge.push({ path: posix(file), action: 'Review as durable project knowledge; retain the source and its Git visibility.' });
  }
  let sharedWorktree = null;
  try {
    const repository = gitRoot(root, env);
    if (repository) {
      const listed = git(repository, ['worktree', 'list', '--porcelain', '-z'], env);
      const main = listed.status === 0 ? listed.stdout.split('\0').find(part => part.startsWith('worktree '))?.slice(9) : null;
      if (main && path.resolve(main) !== repository) {
        const shared = ['.superpowers/state/CURRENT_STATE.md', '.superpowers/handoff', '.superpowers/state/KNOWN_FAILURES.md', '.superpowers/state/LEARNING_BACKLOG.md'].filter(relative => lstat(path.join(main, relative)));
        if (shared.length) sharedWorktree = { root: main, paths: shared, action: 'Legacy state belongs to the main worktree. Inspect there; no cross-worktree copy is automatic.' };
      }
    }
  } catch (error) { problems.push({ path: '.', reason: error.code || 'LEGACY_GIT_INSPECTION_FAILED' }); }
  return { status: problems.length || candidates.some(item => item.state === 'conflict') ? 'BLOCKED' : candidates.some(item => item.state === 'pending') || knowledge.length || sharedWorktree ? 'NOT_RUN' : 'PASS', candidates, knowledge, sharedWorktree, problems, sourcePolicy: 'Copy only; source files are preserved. Root CURRENT_STATE.md and durable knowledge are not moved or ignored.' };
}

function makeDirectories(root, relative, onCreate = () => {}) {
  let current = root;
  for (const segment of path.normalize(relative).split(path.sep).filter(Boolean)) {
    current = path.join(current, segment);
    safePath(root, path.relative(root, current));
    const stat = lstat(current);
    if (!stat) { fs.mkdirSync(current, { mode: 0o700 }); onCreate(); }
    else if (!stat.isDirectory()) fail('UNSAFE_RUNTIME_PARENT');
  }
}

/** Confirmed migration never deletes a source, replaces a target or changes Git tracking. */
export function migrateLegacyRuntime(context, { confirm = false, env = process.env } = {}) {
  const root = path.resolve(context.root), plan = inspectLegacyRuntime(context, { env });
  const base = { kind: 'runtime-migration', changed: false, executed: false, plan, copied: [] };
  if (plan.status === 'BLOCKED') return { ...base, status: 'blocked', error: true, reason: 'LEGACY_MIGRATION_CONFLICT' };
  const pending = plan.candidates.filter(candidate => candidate.state === 'pending');
  if (!pending.length) return { ...base, status: 'current', reason: 'NO_PENDING_LOCAL_RUNTIME_MIGRATION' };
  if (!confirm) return { ...base, status: 'planned', wouldChange: true, reason: 'Use --migrate-runtime --confirm to copy these legacy files; sources are retained.' };
  const result = { ...base, copied: [] };
  let lock, lockFd;
  try {
    safePath(root, '.aib-runtime');
    makeDirectories(root, '.aib-runtime', () => { result.executed = true; });
    lock = path.join(root, '.aib-runtime', 'migration.lock');
    try { lockFd = fs.openSync(lock, 'wx', 0o600); } catch (error) { if (error.code === 'EEXIST') fail('RUNTIME_MIGRATION_LOCKED'); throw error; }
    result.executed = true;
    for (const candidate of pending) {
      const source = safePath(root, candidate.source), target = safePath(root, candidate.target);
      const sourceStat = lstat(source);
      if (!sourceStat?.isFile()) fail('LEGACY_SOURCE_CHANGED');
      if (lstat(target)) fail('LEGACY_TARGET_APPEARED');
      makeDirectories(root, path.dirname(candidate.target));
      // COPYFILE_EXCL prevents another writer's file or symlink from being replaced.
      fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
      result.copied.push(candidate);
      result.changed = true;
      fs.chmodSync(target, 0o600);
    }
    return { ...result, status: 'migrated', reason: 'Legacy runtime files were copied. Source files and the Git index were preserved.' };
  } catch (error) { return { ...result, status: 'blocked', error: true, reason: error.code || 'LEGACY_MIGRATION_FAILED' }; }
  finally {
    if (lockFd !== undefined) {
      const held = fs.fstatSync(lockFd); fs.closeSync(lockFd);
      const current = lstat(lock);
      if (current && current.dev === held.dev && current.ino === held.ino) fs.unlinkSync(lock);
    }
  }
}
