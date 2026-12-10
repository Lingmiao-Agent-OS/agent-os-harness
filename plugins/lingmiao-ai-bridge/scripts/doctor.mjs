#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeDoctorReport, normalizeDoctorError } from './lib/doctor-contract.mjs';
import { resolveRuleContext, inspectBaseline, migrateUserRules, initProjectRules, restoreManagedRules, listRuleBackups } from './lib/managed-rules.mjs';
import { contextRegistrations, inspectBrowser, inspectCnbCli, inspectContextMode, inspectOCR, inspectImageMcp, manageComponent } from './lib/components.mjs';
import { inspectHostUpdate } from './lib/host-update.mjs';
import { inspectReviewRunner } from '../providers/ocr/cnb-runner/review-runner-setup.mjs';
import { runtimeHygiene, inspectLegacyRuntime, migrateLegacyRuntime } from './lib/runtime-hygiene.mjs';
import { inspectClaudeHud } from './lib/claude-hud.mjs';
import { inspectFormalDocuments } from './lib/formal-documents.mjs';
import { validateDocumentPlan, inspectDocumentProgress, readDocumentPlanInput } from './lib/document-migration.mjs';
import { inspectSettingsReset, manageSettingsReset, restoreSettingsReset } from './lib/settings-hooks.mjs';

const installedRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
const RESULT_STATUSES = new Set(['PASS', 'FAIL', 'SKIPPED', 'NOT_RUN', 'BLOCKED']);
const check = (name, ok, detail, failureStatus = 'FAIL') => ({ name, status: ok ? 'PASS' : failureStatus, detail });

function resultStatus(status, { configured = false } = {}) {
  if (RESULT_STATUSES.has(status)) return status;
  if (['READY', 'available', 'current', 'installed', 'migrated', 'restored', 'ok', 'initialized'].includes(status)) return 'PASS';
  if (['failed', 'error', 'AUTH_REJECTED', 'MCP_UNAVAILABLE', 'DELEGATION_UNAVAILABLE', 'INVALID_ENDPOINT', 'INTEGRITY_FAILED'].includes(status)) return 'FAIL';
  if (['blocked', 'BLOCKED', 'NOT_READY', 'NOT_INSTALLED', 'MISSING_CREDENTIAL', 'INSTALLER_NOT_FOUND', 'ENDPOINT_UNAVAILABLE', 'HUD_EXISTING_STATUSLINE', 'HUD_USER_INSTALL_REQUIRED', 'HUD_UNSAFE_SETTINGS', 'HUD_UNSAFE_LAUNCHER_DIRECTORY'].includes(status)) return 'BLOCKED';
  if (['not_implemented'].includes(status)) return 'SKIPPED';
  if (['planned', 'SETUP_REQUIRED', 'UNVERIFIED', 'unavailable'].includes(status)) return 'NOT_RUN';
  if (status === 'configured') return configured ? 'NOT_RUN' : 'BLOCKED';
  return 'NOT_RUN';
}

function withResult(value, options = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
  const verificationStatus = resultStatus(value.status, options);
  return { ...value, verificationStatus, result: verificationStatus };
}

function providerManifest(context) {
  const directory = context.host === 'codex' ? '.codex-plugin' : context.host === 'cursor' ? '.cursor-plugin' : '.claude-plugin';
  const manifest = readJSON(path.join(context.pluginRoot, directory, 'plugin.json')) || {};
  if (typeof manifest.mcpServers === 'string') {
    const file = path.resolve(context.pluginRoot, manifest.mcpServers);
    if (!file.startsWith(context.pluginRoot + path.sep)) return { ...manifest, mcpServers: {}, source: directory };
    return { ...manifest, mcpServers: readJSON(file)?.mcpServers || {}, source: directory };
  }
  return { ...manifest, source: directory };
}

export function parseOptions(args) {
  const options = { json: false, confirm: false, forceMigrate: false, probe: false, readOnly: false, scope: 'user' };
  const actions = new Set();
  const componentOperations = new Set();
  const valued = new Set(['component', 'host', 'scope', 'approval', 'doc-progress', 'backup-id']);
  const seenValues = new Set();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('--')) throw new Error('Unexpected positional argument.');
    const equal = arg.indexOf('=');
    const name = arg.slice(2, equal < 0 ? undefined : equal);
    let value = equal < 0 ? undefined : arg.slice(equal + 1);
    if (valued.has(name)) {
      if (value === undefined && args[i + 1] && !args[i + 1].startsWith('--')) value = args[++i];
      if (!value || seenValues.has(name)) throw new Error(`Missing or repeated --${name} value.`);
      seenValues.add(name);
      options[name] = value;
      if (name === 'doc-progress') actions.add(name);
    } else if (name === 'restore') {
      if (value === undefined && args[i + 1] && !args[i + 1].startsWith('--')) value = args[++i];
      if (actions.has('restore')) throw new Error('Repeated --restore.');
      actions.add('restore'); options.backupId = value;
    } else {
      if (value !== undefined) throw new Error(`--${name} does not take a value.`);
      if (name === 'json') options.json = true;
      else if (name === 'read-only') options.readOnly = true;
      else if (name === 'confirm') options.confirm = true;
      else if (name === 'force-migrate') options.forceMigrate = true;
      else if (name === 'probe') options.probe = true;
      else if (name === 'help') options.help = true;
      else if (['diagnose', 'upgrade-rules', 'repair-rules', 'init-project-rules', 'repair-hooks', 'reset-settings', 'reset-hooks', 'restore-settings', 'restore-hooks', 'migrate-runtime', 'check-docs', 'doc-plan'].includes(name)) actions.add(name === 'repair-hooks' ? 'reset-hooks' : name);
      else if (['check', 'install', 'repair', 'upgrade', 'remove', 'analyze'].includes(name)) componentOperations.add(name);
      else throw new Error(`Unknown option --${name}.`);
    }
  }
  if (actions.size > 1 || componentOperations.size > 1 || (options.component && actions.size) || (!options.component && componentOperations.size)) throw new Error('Choose one Doctor action or one component operation.');
  options.action = options.component ? 'component' : [...actions][0] || (options.forceMigrate ? 'upgrade-rules' : 'diagnose');
  options.operation = [...componentOperations][0] || 'check';
  if (options.operation === 'analyze' && options.component !== 'graphify') throw new Error('--analyze is only supported for Graphify.');
  if (options.forceMigrate && !['upgrade-rules', 'repair-rules'].includes(options.action)) throw new Error('--force-migrate only applies to rules upgrades.');
  if (!['user', 'project'].includes(options.scope)) throw new Error('--scope must be user or project.');
  if (seenValues.has('scope') && options.action !== 'restore') throw new Error('--scope is supported only with --restore.');
  if (options.readOnly && (options.confirm || (!['diagnose', 'check-docs', 'doc-plan', 'doc-progress'].includes(options.action) && !(options.action === 'component' && options.operation === 'check')))) throw new Error('--read-only supports diagnostics or component checks only; it cannot accompany a write action or --confirm.');
  if (options.action === 'restore' && seenValues.has('backup-id')) throw new Error('--backup-id cannot be combined with --restore; use --restore-settings or --restore-hooks.');
  if (options.action === 'check-docs' && (options.confirm || options.probe)) throw new Error('--check-docs is a read-only inventory; it cannot accompany --confirm or --probe.');
  if (seenValues.has('approval') && (options.action !== 'doc-plan' || !options.confirm)) throw new Error('--approval is only used with --doc-plan --confirm.');
  if (seenValues.has('backup-id') && !['restore-settings', 'restore-hooks'].includes(options.action)) throw new Error('--backup-id is only used with a settings or hooks restore.');
  if (['restore-settings', 'restore-hooks'].includes(options.action) && !options['backup-id']) throw new Error('--backup-id is required for settings or hooks restore.');
  if (options.action === 'doc-plan' && options.confirm && !/^[a-f0-9]{64}$/.test(options.approval || '')) throw new Error('--doc-plan --confirm requires the preview approval token.');
  if (options.action === 'doc-progress' && !/^[a-f0-9]{64}$/.test(options['doc-progress'] || '')) throw new Error('--doc-progress requires an approval token.');
  if (['doc-plan', 'doc-progress'].includes(options.action) && options.probe) throw new Error('Document migration checks do not support --probe.');
  return options;
}

function settingsBoundary(context) {
  if (context.host !== 'claude') return { name: 'user-settings-boundary', status: 'NOT_RUN', detail: 'Inspect this host through its native adapter; no user hook configuration is written by Doctor.' };
  const file = path.join(context.hostRoot, 'settings.json');
  if (!fs.existsSync(file)) return check('user-settings-boundary', true, 'No user settings.json exists at the selected Claude configuration root.');
  const settings = readJSON(file);
  if (!settings) return check('user-settings-boundary', false, 'The user settings file could not be parsed; no changes were attempted.');
  let count = 0;
  for (const entries of Object.values(settings.hooks || {})) if (Array.isArray(entries)) for (const entry of entries) if (Array.isArray(entry.hooks)) for (const hook of entry.hooks) {
    const command = String(hook.command || '');
    if (command.includes('dispatch.mjs') && (command.includes(context.pluginRoot) || command.includes('lingmiao-ai-bridge') || /[/\\]aib[/\\]/.test(command))) count++;
  }
  return check('user-settings-boundary', count === 0, `${count} possible duplicated AIB dispatcher registrations in the inspected user settings file; third-party hooks are preserved.`);
}

async function diagnostics(context, env, { probe = false, gitignore, scanDocuments = false } = {}) {
  const hooks = readJSON(path.join(context.pluginRoot, 'hooks', 'hooks.json'));
  const routes = readJSON(path.join(context.pluginRoot, 'config', 'aib-routes.json'));
  const manifest = providerManifest(context);
  const hostUpdate = inspectHostUpdate({ context, manifest });
  const core = ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PreCompact', 'Stop', 'SessionEnd'];
  const entries = Object.entries(hooks?.hooks || {});
  const six = entries.length === 6 && core.every((event) => Array.isArray(hooks?.hooks?.[event]));
  const registrations = six && entries.every(([, list]) => list.length === 1 && Array.isArray(list[0]?.hooks) && list[0].hooks.length === 1 && typeof list[0].hooks[0].command === 'string' && list[0].hooks[0].command.includes('hooks/dispatch.mjs'));
  const baseline = inspectBaseline(context);
  const [browser, cnbCli, contextMode, imageMcp] = await Promise.all([inspectBrowser({ context, env, probe }), inspectCnbCli({ root: context.root, env, probe }), inspectContextMode({ pluginRoot: context.pluginRoot, probeNative: probe, probeMcp: probe, env }), inspectImageMcp({ manifest, env, probe })]);
  const ocr = inspectOCR({ root: context.root, env, probe, dataDir: context.dataDir });
  const reviewRunner = await inspectReviewRunner({context,env,cnbCli});
  const hud = inspectClaudeHud(context, env);
  const contextOutput = contextRegistrations({ ...context, env, manifest });
  const settingsReset = inspectSettingsReset(context, { mode: 'settings' });
  const hooksReset = inspectSettingsReset(context, { mode: 'hooks' });
  const legacy = inspectLegacyRuntime(context, { env });
  const documents = scanDocuments ? inspectFormalDocuments(context, { env }) : { status: 'NOT_RUN', readOnly: true, reason: 'Document inventory is only run on diagnosis or explicit --check-docs.' };
  const storage = { projectRoot: context.root, runtimeDirectory: path.join(context.root, '.aib-runtime'), gitignore, legacy, documents, hostMaintenance: { settingsReset, hooksReset } };
  return { manifest, baseline, hostUpdate, storage, components: { browser, 'cnb-cli': cnbCli, 'context-mode': contextMode, 'image-mcp': imageMcp, ocr, 'review-runner': reviewRunner, 'claude-hud': hud }, contextOutput, checks: [
    { name: 'runtime-gitignore', status: gitignore.status, detail: `${gitignore.reason}${gitignore.changed ? '; project .gitignore updated automatically.' : ''}${gitignore.missing.length ? ` Missing: ${gitignore.missing.join(', ')}` : ''}` },
    { name: 'runtime-git-tracking', status: gitignore.trackedPaths.length ? 'FAIL' : gitignore.gitRoot ? 'PASS' : 'NOT_RUN', detail: gitignore.trackedPaths.length ? `Already tracked local files: ${gitignore.trackedPaths.join(', ')}. Ignore rules do not untrack files. Review these exact paths and use git rm --cached -- <path> only when authorized; Doctor did not change the index.` : 'No tracked local runtime files were found in the inspected project scope.' },
    { name: 'legacy-runtime-layout', status: legacy.status, detail: `${legacy.candidates.filter(item => item.state === 'pending').length} legacy files await copy, ${legacy.candidates.filter(item => item.state === 'conflict').length} target conflicts, ${legacy.knowledge.length} durable knowledge candidates.${legacy.sharedWorktree ? ' Shared legacy state exists in the main worktree; inspect it there.' : ''}${legacy.problems.length ? ' Unsafe or unreadable legacy paths are listed in storage.legacy.problems.' : ''}` },
    ...(scanDocuments ? [{ name: 'formal-document-inventory', status: documents.status, detail: `${documents.counts?.files ?? 0} Markdown files inspected; ${documents.counts?.legacy ?? 0} legacy candidates; ${documents.findings?.length ?? 0} advisory findings. Classification and migration require dev-doc; no formal document was changed.` }] : []),
    ...(context.host === 'claude' ? [check('bundled-claude-hud', hud.bundled, 'HUD ships with AIB; native statusLine binding is reported separately.')] : []),
    check('core-hook-events', six, `${entries.length} Claude core events; native ${context.host} activation is verified separately.`),
    check('core-hook-registrations', registrations, 'Each core event must contain one command pointing to the dispatcher.'),
    check('route-registry', routes?.version === '3.0' && routes?.entrypoints?.['aib:go'] && routes?.entrypoints?.['aib:doctor'], `Routes version ${routes?.version || 'missing'}.`),
    check('user-p0-baseline', baseline.status === 'current', `P0 ${baseline.status}; ${baseline.detail}`, ['error', 'ambiguous'].includes(baseline.status) ? 'FAIL' : 'NOT_RUN'),
    settingsBoundary(context),
    { name: 'settings-reset-boundary', status: settingsReset.status === 'BLOCKED' ? 'FAIL' : ['NOT_RUN', 'SETUP_REQUIRED'].includes(settingsReset.status) ? 'NOT_RUN' : 'PASS', detail: settingsReset.reason },
    { name: 'hooks-reset-boundary', status: hooksReset.status === 'BLOCKED' ? 'FAIL' : ['NOT_RUN', 'SETUP_REQUIRED'].includes(hooksReset.status) ? 'NOT_RUN' : 'PASS', detail: hooksReset.reason },
    check('codebase-memory-provider', manifest.mcpServers?.['codebase-memory']?.args?.some((value) => value.includes('hooks/cmm/launch.mjs')) && fs.existsSync(path.join(context.pluginRoot, 'hooks', 'cmm', 'launch.mjs')), 'The default Codebase Memory launcher remains available outside the six core hooks.'),
    check('octop-memory-provider', fs.existsSync(path.join(context.pluginRoot, 'providers', 'octop-memory', 'client.mjs')), 'Provider presence only; remote Octop capture/recall availability is not inferred.'),
    check('resident-context-mode', manifest.mcpServers?.['context-mode']?.args?.some((value) => value.includes('mcp/context-mode/start.mjs')), 'The resident embedded Context Mode entry must remain registered.'),
    { name: 'playwright-browser-runtime', status: resultStatus(browser.status), detail: `${browser.reason || 'Playwright runtime inspection completed.'}${browser.fix ? ` Fix: ${browser.fix}` : ''}` },
    { name: 'cnb-cli-runtime', status: resultStatus(cnbCli.status), detail: `${cnbCli.reason || 'CNB CLI inspection completed.'}${cnbCli.fix ? ` Fix: ${cnbCli.fix}` : ''}` },
    { name: 'context-mode-runtime', status: contextMode.ok ? 'PASS' : resultStatus(contextMode.status), detail: `Runtime ${contextMode.status}; native ${contextMode.report?.native || 'NOT_RUN'}; MCP handshake ${contextMode.liveMcpHandshake}.` },
    check('resident-image-mcp', manifest.mcpServers?.['image-mcp']?.type === 'http', 'The resident HTTP image-mcp entry must remain registered.'),
    { name: 'image-mcp-configuration', status: imageMcp.configured ? 'PASS' : 'NOT_RUN', detail: imageMcp.reason },
    { name: 'image-mcp-availability', status: imageMcp.probe === 'PASS' ? 'PASS' : imageMcp.probe === 'FAIL' ? 'FAIL' : 'NOT_RUN', detail: imageMcp.probe === 'NOT_RUN' ? 'Use --component=image-mcp --check --probe for an authenticated MCP initialize probe.' : imageMcp.reason },
    { name: 'context-output-conflict', status: contextOutput.status, detail: `Inspected declared providers: ${contextOutput.providers.join(', ') || 'none'}. Old plan records never disable a resident registration.` },
    { name: 'ocr-delegation', status: ocr.probe === 'PASS' ? 'PASS' : ocr.probe === 'FAIL' ? 'FAIL' : 'NOT_RUN', detail: ocr.reason }
  ] };
}

const usage = `AIB Doctor\n\nDiagnose: --diagnose [--json] [--host claude|codex|cursor] (automatically maintains project runtime ignores)\nRead-only: --diagnose --read-only [--json]\nFormal documents: --check-docs [--json] (read-only inventory; semantic migration through dev-doc)\nDocument plan: --doc-plan --json < plan.json (read-only preview)\nApproval receipt: --doc-plan --confirm --approval=<token> --json < same-plan.json\nProgress: --doc-progress=<token> [--confirm] --json (confirm records local observation only)\nLegacy runtime: --migrate-runtime [--confirm] (copy only; keep sources)\nRules: --upgrade-rules|--repair-rules [--confirm] [--force-migrate]\nHost settings: --reset-settings|--reset-hooks [--confirm]; restore with --restore-settings|--restore-hooks --backup-id=<id> [--confirm]\nProject: --init-project-rules [--confirm]\nRestore: --restore[=<backup-id>] [--scope user|project] [--confirm]\nComponent: --component=<name> [--check|--install|--repair|--upgrade|--remove] [--confirm]\nBrowser: --component=browser --check [--probe]; install is explicit with --component=browser --install --confirm\nCNB CLI: --component=cnb-cli --check [--probe]; install is explicit with --component=cnb-cli --install --confirm\nCNB Review Runner: --component=review-runner --check [--probe]; --install|--repair|--upgrade [--confirm] produces an Agent-guided plan only.\nGraphify: --component=graphify --check; --component=graphify --analyze [--confirm] (local code-only; clean committed source, ignored runtime).\nLive diagnostics: --probe (authenticated image MCP initialization; no image is generated)\n\nA component check does not install it or change .gitignore. --read-only never performs maintenance writes. Unsupported lifecycle adapters report not_implemented.\nForced rule migration only applies to identified AIB ownership and a detected version upgrade.\nInitial installation and ordinary repairs still require --confirm.\n`;

export async function main(argv = process.argv.slice(2), { env = process.env } = {}) {
  let options;
  try { options = parseOptions(argv); }
  catch (error) {
    if (argv.includes('--json')) console.log(JSON.stringify(normalizeDoctorError(error.message)));
    else console.error(`AIB Doctor: ${error.message}\nUse --help for supported options.`);
    return 2;
  }
  if (options.help) { console.log(options.json ? JSON.stringify(normalizeDoctorReport({ usage, readOnly: true, verificationStatus: 'NOT_RUN', actions: [] })) : usage); return 0; }
  let context;
  try { context = resolveRuleContext({ pluginRoot: env.CLAUDE_PLUGIN_ROOT || installedRoot, root: env.AIB_PROJECT_ROOT || process.cwd(), host: options.host, env }); }
  catch (error) {
    console.log(JSON.stringify(normalizeDoctorError(error.code || 'INVALID_RULE_CONTEXT')));
    return 1;
  }
  if (options.action === 'check-docs') {
    const documents = inspectFormalDocuments(context, { env });
    console.log(JSON.stringify(normalizeDoctorReport({ projectRoot: context.root, readOnly: true, verificationStatus: documents.status, storage: { documents }, actions: [] }), null, 2));
    return documents.status === 'BLOCKED' ? 1 : 0;
  }
  if (['doc-plan', 'doc-progress'].includes(options.action)) {
    try {
      const migration = options.action === 'doc-plan'
        ? validateDocumentPlan(context, readDocumentPlanInput(), { confirm: options.confirm, approval: options.approval, env })
        : inspectDocumentProgress(context, options['doc-progress'], { record: options.confirm, env });
      console.log(JSON.stringify(normalizeDoctorReport({ projectRoot: context.root, readOnly: migration.readOnly, verificationStatus: migration.status,
        storage: { documentMigration: migration }, actions: [] }), null, 2));
      return migration.status === 'BLOCKED' ? 1 : 0;
    } catch (error) {
      console.log(JSON.stringify(normalizeDoctorError(error.code || 'DOCUMENT_MIGRATION_CHECK_FAILED', {
        projectRoot: context.root,
        readOnly: !error.receiptWriteAttempted,
      })));
      return 1;
    }
  }
  const actions = [];
  const manifest = providerManifest(context);
  const maintainIgnores = (options.action === 'diagnose' && !options.readOnly) || (options.action === 'migrate-runtime' && options.confirm);
  const gitignore = runtimeHygiene(context, { write: maintainIgnores, env });
  if (['upgrade-rules', 'repair-rules'].includes(options.action)) actions.push(migrateUserRules(context, options));
  else if (options.action === 'init-project-rules') actions.push(initProjectRules(context, options));
  else if (options.action === 'restore') actions.push(restoreManagedRules(context, options));
  else if (options.action === 'reset-settings') actions.push(manageSettingsReset({ context, mode: 'settings', confirm: options.confirm }));
  else if (options.action === 'reset-hooks') actions.push(manageSettingsReset({ context, mode: 'hooks', confirm: options.confirm }));
  else if (options.action === 'restore-settings') actions.push(restoreSettingsReset({ context, mode: 'settings', backupId: options['backup-id'], confirm: options.confirm }));
  else if (options.action === 'restore-hooks') actions.push(restoreSettingsReset({ context, mode: 'hooks', backupId: options['backup-id'], confirm: options.confirm }));
  else if (options.action === 'component') actions.push(await manageComponent({ context, component: options.component, operation: options.operation, confirm: options.confirm, probe: options.probe, env, manifest }));
  else if (options.action === 'repair-hooks') actions.push({ status: 'not_implemented', error: true, changed: false, executed: false, reason: 'Reinstall the plugin through the host to repair its immutable hook registration. Doctor did not edit user hooks.' });
  else if (options.action === 'migrate-runtime') actions.push(gitignore.error && options.confirm
    ? { kind: 'runtime-migration', status: 'blocked', error: true, changed: false, executed: false, reason: 'RUNTIME_IGNORES_NOT_READY', plan: inspectLegacyRuntime(context, { env }) }
    : migrateLegacyRuntime(context, { ...options, env }));
  if (maintainIgnores && (gitignore.executed || gitignore.error)) actions.push(gitignore);
  // Diagnose after the action so a successful migration is not reported with stale pre-write checks.
  const observed = await diagnostics(context, env, { probe: options.probe && options.action === 'diagnose', gitignore, scanDocuments: options.action === 'diagnose' });
  let backups = [], backupError;
  try { backups = listRuleBackups(context, { scope: options.scope }); } catch (error) { backupError = error.code || 'BACKUP_READ_FAILED'; }
  const checks = observed.checks.map((item) => ({ ...item, status: resultStatus(item.status) }));
  const components = Object.fromEntries(Object.entries(observed.components).map(([name, value]) => [name, withResult(value, { configured: value?.configured })]));
  const normalizedActions = actions.map((action) => withResult(action));
  const verificationStatus = checks.some((item) => item.status === 'FAIL') ? 'FAIL' : checks.some((item) => item.status === 'BLOCKED') ? 'BLOCKED' : checks.some((item) => item.status === 'NOT_RUN') ? 'NOT_RUN' : checks.some((item) => item.status === 'SKIPPED') ? 'SKIPPED' : 'PASS';
  const report = normalizeDoctorReport({ generatedAt: new Date().toISOString(), projectRoot: context.root, pluginRoot: context.pluginRoot, host: context.host, hostUpdate: withResult(observed.hostUpdate), readOnly: !actions.some((action) => action.executed), verificationStatus, baseline: { ...observed.baseline, verificationStatus: resultStatus(observed.baseline.status) }, checks, components, storage: observed.storage, contextOutput: { ...observed.contextOutput, status: resultStatus(observed.contextOutput.status), verificationStatus: resultStatus(observed.contextOutput.status) }, backups, ...(backupError ? { backupError, result: 'FAIL' } : {}), actions: normalizedActions });
  if (options.json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log('AIB Doctor');
    if (report.hostUpdate?.status === 'AVAILABLE') console.log(`AVAILABLE harness: ${report.hostUpdate.currentVersion} -> ${report.hostUpdate.availableVersion}. ${report.hostUpdate.upgradeCommand}`);
    else if (report.hostUpdate?.status === 'CURRENT') console.log(`CURRENT harness: ${report.hostUpdate.currentVersion}`);
    for (const item of report.checks) console.log(`${item.status} ${item.name}: ${item.detail}`);
    const hud = components['claude-hud'];
    if (hud.status !== 'SKIPPED') console.log(`${hud.status} Claude HUD${hud.version ? ` ${hud.version}` : ''}: ${hud.detail || hud.reason}`);
    for (const item of normalizedActions) { console.log(`${item.verificationStatus} ${item.reason}`); if (item.plan) console.log(JSON.stringify(item.plan, null, 2)); }
    console.log(report.readOnly ? '检查完成；未执行任何维护写入。' : '已执行维护；自动忽略规则、迁移或所选组件操作见上方结果。');
  }
  return actions.some((action) => action.error) || report.checks.some((item) => item.status === 'FAIL') || backupError ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
