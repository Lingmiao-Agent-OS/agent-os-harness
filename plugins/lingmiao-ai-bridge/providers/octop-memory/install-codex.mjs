#!/usr/bin/env node
/** Lossless, ownership-scoped editing of Codex's native hook array tables. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const BEGIN = '# AIB_OCTOP_MEMORY_BEGIN v1';
const END = '# AIB_OCTOP_MEMORY_END';
const EVENTS = new Set(['UserPromptSubmit', 'Stop']);

function decodeString(value) {
  if (value.startsWith("'''") || value.startsWith('"""')) return null;
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1);
  if (!value.startsWith('"') || !value.endsWith('"')) return null;
  // TOML basic strings share JSON escapes, with an additional eight-digit Unicode escape.
  return JSON.parse(value.replace(/\\U([0-9a-fA-F]{8})/g, (_, hex) => {
    const point = Number.parseInt(hex, 16);
    if (point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) throw new Error('Invalid TOML Unicode escape');
    return String.fromCodePoint(point);
  }));
}

function dottedKey(value) {
  const result = [];
  let rest = value.trim();
  while (rest) {
    const match = rest.match(/^("(?:[^"\\]|\\.)*"|'[^']*'|[A-Za-z0-9_-]+)/);
    if (!match) throw new Error('Unsupported or malformed TOML table key');
    result.push(match[0][0] === '"' || match[0][0] === "'" ? decodeString(match[0]) : match[0]);
    rest = rest.slice(match[0].length).trimStart();
    if (!rest) return result;
    if (rest[0] !== '.') throw new Error('Unsupported or malformed TOML table key');
    rest = rest.slice(1).trimStart();
    if (!rest) throw new Error('Trailing dot in TOML key');
  }
  return result;
}

// Lex only enough TOML to locate lossless statement spans. Unknown syntax is never rewritten.
// Multiline strings/arrays can contain fake table headers or ownership markers.
function scanLine(line, state) {
  let comment = -1;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (state.quote) {
      if (state.quote === '"' && char === '\\') { i++; continue; }
      if (state.quote === '"""' && char === '\\') { i++; continue; }
      if (line.startsWith(state.quote, i)) { i += state.quote.length - 1; state.quote = ''; }
      continue;
    }
    if (char === '#') { comment = i; break; }
    if (line.startsWith('"""', i) || line.startsWith("'''", i)) { state.quote = line.slice(i, i + 3); i += 2; }
    else if (char === '"' || char === "'") state.quote = char;
    else if (char === '[' || char === '{') state.depth++;
    else if (char === ']' || char === '}') {
      if (--state.depth < 0) throw new Error('Unbalanced TOML collection');
    }
  }
  if (state.quote.length === 1) throw new Error('Unterminated TOML string');
  return comment;
}

function parseDocument(text) {
  const sections = [{ path: [], array: false, records: [], start: 0, header: null }];
  const markers = [];
  const state = { quote: '', depth: 0 };
  let offset = 0;
  let section = sections[0];
  for (const line of text.match(/[^\n]*\n|[^\n]+$/g) || []) {
    const top = !state.quote && state.depth === 0;
    const noEol = line.replace(/\r?\n$/, '');
    if (top && /^\s*\[/.test(line)) {
      const match = noEol.match(/^\s*(\[\[?)(.*?)(\]\]?)\s*(#.*)?$/);
      if (!match || match[1].length !== match[3].length) throw new Error('Unsupported or malformed TOML table header');
      // Dotted names may themselves contain a closing bracket inside quoted keys.
      const parts = dottedKey(match[2]);
      section.end = offset;
      const record = { start: offset, end: offset + line.length, comment: match[4] || '', eol: line.endsWith('\r\n') ? '\r\n' : line.endsWith('\n') ? '\n' : '' };
      section = { path: parts, array: match[1].length === 2, records: [], start: offset, header: record };
      sections.push(section);
    } else {
      const commentIndex = scanLine(noEol, state);
      const source = (commentIndex < 0 ? noEol : noEol.slice(0, commentIndex)).trim();
      const record = { start: offset, end: offset + line.length, text: line, comment: commentIndex < 0 ? '' : noEol.slice(commentIndex), eol: line.endsWith('\r\n') ? '\r\n' : line.endsWith('\n') ? '\n' : '', top, source };
      if (top && source) {
        const assignment = source.match(/^([A-Za-z0-9_-]+|"(?:[^"\\]|\\.)*"|'[^']*')\s*=\s*(.*)$/);
        record.key = assignment ? dottedKey(assignment[1])[0] : null;
        record.value = assignment ? assignment[2].trim() : null;
        record.singleLine = !state.quote && state.depth === 0;
      }
      if (top && !source && (noEol.trim().startsWith(BEGIN) || noEol.trim() === END)) markers.push(record);
      section.records.push(record);
    }
    offset += line.length;
  }
  if (state.quote || state.depth) throw new Error('Unterminated TOML multiline value');
  section.end = text.length;
  return { sections, markers };
}

function commandTokens(command) {
  const tokens = [];
  let token = '', quote = '', hasToken = false;
  for (let i = 0; i < command.length; i++) {
    const char = command[i];
    if (quote) {
      if (char === quote) quote = '';
      else if (char === '\\' && quote === '"' && /["\\$`]/.test(command[i + 1] || '')) token += command[++i];
      else if (quote === '"' && /[$`]/.test(char)) return null;
      else token += char;
    } else if (char === '\\') {
      if (i + 1 >= command.length || /[\r\n]/.test(command[i + 1])) return null;
      token += command[++i]; hasToken = true;
    } else if (char === '"' || char === "'") { quote = char; hasToken = true; }
    else if (/\s/.test(char)) { if (hasToken) { tokens.push(token); token = ''; hasToken = false; } }
    else if (/[;&|<>`$]/.test(char)) return null; // No shell programs or substitutions in an owned command.
    else { token += char; hasToken = true; }
  }
  if (quote) return null;
  if (hasToken) tokens.push(token);
  return tokens;
}

function knownProviderPath(script, providerRoot) {
  const normalized = script.replaceAll('\\', '/');
  const current = providerRoot.replaceAll('\\', '/').replace(/\/$/, '');
  if (normalized.startsWith(current + '/')) return true;
  // Legacy installs lacked a marker. Only recognize AIB's repository/package or
  // named plugin cache layout; another plugin's octop-memory directory is foreign.
  return /(?:^|\/)lingmiao-ai-bridge(?:\/[^/]+)?\/providers\/octop-memory\//.test(normalized)
    || /(?:^|\/)plugins\/cache\/[^/]+\/(?:aib|lingmiao-ai-bridge)\/[^/]+\/providers\/octop-memory\//.test(normalized);
}

function ownedCommand(command, event, { providerRoot, marked }) {
  const tokens = commandTokens(command);
  if (!tokens || tokens.length < 2 || !/(?:^|[\\/])node(?:\.exe)?$/i.test(tokens[0])) return false;
  const script = tokens[1].replaceAll('\\', '/');
  const name = event === 'UserPromptSubmit' ? 'recall' : 'capture';
  if (!script.endsWith(`/providers/octop-memory/${name}.mjs`)) return false;
  if (!marked && !knownProviderPath(script, providerRoot)) return false;
  // The stable marker proves a relocated install; unmarked old paths require AIB identity.
  return event === 'UserPromptSubmit'
    ? tokens.length === 3 && tokens[2] === '--host=codex'
    : tokens.length === 2;
}

function preservedComment(record) { return record.comment ? record.comment + record.eol : ''; }
function stripSyntax(section, edits) {
  edits.push({ start: section.header.start, end: section.header.end, value: preservedComment(section.header) });
  for (const record of section.records) {
    if (!record.source) continue;
    if (!record.top || !record.key || !record.singleLine) throw new Error('Owned hook contains unsupported multiline or nested data; no changes made');
    edits.push({ start: record.start, end: record.end, value: preservedComment(record) });
  }
}
function shellQuote(value) { return `'${value.replaceAll("'", "'\\''")}'`; }
function commandFor(script, { nodePath = process.execPath, platform = process.platform } = {}) {
  if (platform === 'win32') {
    if (/["%\r\n]/.test(nodePath + script)) throw new Error('Windows hook paths containing quotes, percent signs or newlines require manual configuration');
    return `"${nodePath}" "${script}"`;
  }
  return `${shellQuote(nodePath)} ${shellQuote(script)}`;
}

export function editCodexHooks(text, { uninstall = false, providerRoot = here, nodePath = process.execPath, platform = process.platform } = {}) {
  const { sections, markers } = parseDocument(text);
  if (sections[0].records.some(record => record.top && /^(?:hooks|"hooks"|'hooks')\s*(?:\.|=)/.test(record.source))) {
    throw new Error('Inline or dotted root hooks require a manual migration; no changes made');
  }
  if (sections.some(section => section.path.length === 1 && section.path[0] === 'hooks'
    && section.records.some(record => EVENTS.has(record.key)))) {
    throw new Error('Inline hook event arrays require a manual migration; no changes made');
  }
  const groups = new Map();
  const parents = [];
  const selected = new Set();
  for (const section of sections.slice(1)) {
    if (section.path[0] !== 'hooks' || !EVENTS.has(section.path[1])) continue;
    const event = section.path[1];
    const marked = markers.length === 2 && section.start > markers[0].start && section.start < markers[1].start;
    if (section.array && section.path.length === 2) {
      if (section.records.some(record => record.key === 'hooks' && knownProviderPath(record.text, providerRoot))) {
        throw new Error('Inline Octop hook arrays need a manual migration; no changes made');
      }
      const group = { section, children: [], extra: [], event };
      groups.set(event, group); parents.push(group);
    } else if (section.array && section.path.length === 3 && section.path[2] === 'hooks') {
      const group = groups.get(event);
      const commandRecords = section.records.filter(record => record.key === 'command');
      let owned = false;
      if (commandRecords.length === 1 && commandRecords[0].singleLine) {
        let command;
        try { command = decodeString(commandRecords[0].value); } catch { command = null; }
        owned = typeof command === 'string' && ownedCommand(command, event, { providerRoot, marked });
      }
      if (!owned && section.records.some(record => record.source && (marked || knownProviderPath(record.text, providerRoot))
        && /[\\/]providers[\\/]octop-memory[\\/](?:recall|capture)\.mjs/.test(record.text))) {
        throw new Error('Unrecognized Octop command or multiline value; no changes made');
      }
      if (owned) {
        if (!group) throw new Error('Owned nested hook has no explicit array-table parent; no changes made');
        const allowed = new Set(['type', 'command', 'async', 'timeout', 'statusMessage', 'additionalContextLimit']);
        if (section.records.some(record => record.source && (!record.singleLine || !allowed.has(record.key)))) {
          throw new Error('Owned hook has unknown fields; no changes made');
        }
        const keys = section.records.filter(record => record.source).map(record => record.key);
        if (new Set(keys).size !== keys.length || decodeString(section.records.find(record => record.key === 'type')?.value || '') !== 'command') {
          throw new Error('Owned hook has duplicate keys or an unsupported type; no changes made');
        }
        selected.add(section);
      }
      if (group) group.children.push(section);
    } else {
      const group = groups.get(event);
      if (group) group.extra.push(section);
    }
  }
  for (const group of parents) {
    if (group.children.some(child => selected.has(child)) && group.extra.length) {
      throw new Error('Owned hook has nested or ambiguous table data; no changes made');
    }
    if (group.children.length && group.children.every(child => selected.has(child))) {
      if (group.section.records.some(record => record.source && (!record.singleLine || record.key !== 'matcher'))) {
        throw new Error('Owned hook group contains unrecognized settings; no changes made');
      }
      selected.add(group.section);
    }
  }

  const edits = [];
  const handled = new Set();
  if (markers.length) {
    if (markers.length !== 2 || !markers[0].text.trim().startsWith(BEGIN) || markers[1].text.trim() !== END) {
      throw new Error('Ambiguous Octop ownership markers; no changes made');
    }
    const [begin, end] = markers;
    const inside = sections.slice(1).filter(section => section.start > begin.start && section.start < end.start);
    if (!inside.length || inside.some(section => !selected.has(section))) {
      throw new Error('Octop ownership block contains unrelated or changed commands; no changes made');
    }
    for (const section of inside) handled.add(section);
    const comments = inside.flatMap(section => [section.header, ...section.records])
      .filter(record => record.start >= begin.end && record.start < end.start && record.comment)
      .map(record => preservedComment(record)).join('');
    const separator = begin.text.trim().endsWith(' separator=crlf') ? '\r\n' : begin.text.trim().endsWith(' separator=lf') ? '\n' : '';
    if (![BEGIN, BEGIN + ' separator=lf', BEGIN + ' separator=crlf', BEGIN + ' separator=none'].includes(begin.text.trim())) throw new Error('Unknown Octop marker version');
    const start = separator && text.slice(begin.start - separator.length, begin.start) === separator ? begin.start - separator.length : begin.start;
    edits.push({ start, end: end.end, value: comments });
  }
  for (const section of selected) if (!handled.has(section)) stripSyntax(section, edits);
  edits.sort((a, b) => a.start - b.start);
  for (let i = 1; i < edits.length; i++) if (edits[i].start < edits[i - 1].end) throw new Error('Overlapping TOML ownership spans');
  let output = text;
  for (const edit of edits.reverse()) output = output.slice(0, edit.start) + edit.value + output.slice(edit.end);

  if (!uninstall) {
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const addedNewline = output.length > 0 && !output.endsWith('\n');
    const recall = commandFor(path.join(providerRoot, 'recall.mjs'), { nodePath, platform }) + ' --host=codex';
    const capture = commandFor(path.join(providerRoot, 'capture.mjs'), { nodePath, platform });
    const block = [
      BEGIN + (addedNewline ? (eol === '\r\n' ? ' separator=crlf' : ' separator=lf') : ' separator=none'),
      '[[hooks.UserPromptSubmit]]', '[[hooks.UserPromptSubmit.hooks]]',
      'type = "command"', `command = ${JSON.stringify(recall)}`, 'timeout = 4',
      '[[hooks.Stop]]', '[[hooks.Stop.hooks]]', 'type = "command"',
      `command = ${JSON.stringify(capture)}`, 'async = true', 'timeout = 10', END, '',
    ].join(eol);
    // The added separator is tracked so install -> uninstall preserves a missing final newline.
    output += (addedNewline ? eol : '') + block;
  }
  return output;
}

function fileStat(target) {
  let stat;
  try { stat = fs.lstatSync(target); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
  if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Refusing to replace a non-regular Codex config');
  return stat;
}

function privateBackupDir(configDir) {
  let dir = configDir;
  for (const component of ['aib', 'backups', 'octop-memory']) {
    dir = path.join(dir, component);
    let stat;
    try { stat = fs.lstatSync(dir); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (stat && (!stat.isDirectory() || stat.isSymbolicLink())) throw new Error('Private backup directory is not a regular directory; no changes made');
    if (!stat) fs.mkdirSync(dir, { mode: 0o700 });
  }
  fs.chmodSync(dir, 0o700);
  return dir;
}

export function updateCodexConfig(target, options = {}) {
  const stat = fileStat(target);
  const exists = Boolean(stat);
  const before = exists ? fs.readFileSync(target, 'utf8') : '';
  const after = editCodexHooks(before, options);
  const plan = { config: target, action: options.uninstall ? 'uninstall' : 'install', changed: before !== after, commands: options.uninstall ? 0 : 2 };
  if (before === after || options.dryRun) return { ...plan, status: before === after ? 'unchanged' : 'planned', readOnly: true };
  fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
  const lock = target + '.aib-octop.lock';
  let lockFd;
  try { lockFd = fs.openSync(lock, 'wx', 0o600); } catch { throw new Error('Codex config is locked; no changes made'); }
  let temp = '';
  try {
    // Do not overwrite a concurrent edit between planning and lock acquisition.
    const unchanged = () => {
      const current = fileStat(target);
      return Boolean(current) === exists && (!exists || (current.dev === stat.dev && current.ino === stat.ino && fs.readFileSync(target, 'utf8') === before));
    };
    if (!unchanged()) throw new Error('Codex config changed concurrently; retry from the new content');
    let backup = null;
    if (exists) {
      const backupDir = privateBackupDir(path.dirname(target));
      backup = path.join(backupDir, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.toml`);
      fs.writeFileSync(backup, before, { flag: 'wx', mode: 0o600 });
    }
    temp = `${target}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    const fd = fs.openSync(temp, 'wx', stat ? stat.mode & 0o777 : 0o600);
    try { fs.writeFileSync(fd, after); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    if (!unchanged()) throw new Error('Codex config changed before commit; original file preserved');
    fs.renameSync(temp, target); temp = '';
    if (fs.readFileSync(target, 'utf8') !== after) throw new Error('Codex config verification failed; private backup retained');
    return { ...plan, status: options.uninstall ? 'uninstalled' : 'installed', readOnly: false, backup };
  } finally {
    if (temp && fs.existsSync(temp)) fs.unlinkSync(temp);
    fs.closeSync(lockFd);
    fs.unlinkSync(lock);
  }
}

function main(argv = process.argv.slice(2)) {
  let config = '';
  let uninstall = false, dryRun = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--config') { config = argv[++i]; if (!config || config.startsWith('--')) throw new Error('--config requires a path'); }
    else if (argv[i] === '--uninstall') uninstall = true;
    else if (argv[i] === '--dry-run') dryRun = true;
    else throw new Error(`Unknown option: ${argv[i]}`);
  }
  const target = path.resolve(config || process.env.CODEX_CONFIG || path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'config.toml'));
  console.log(JSON.stringify(updateCodexConfig(target, { uninstall, dryRun })));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    process.stderr.write(`[aib-octop-install] ${error.message}\n`);
    process.exitCode = 1;
  }
}
