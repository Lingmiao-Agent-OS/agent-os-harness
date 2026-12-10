#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { HOST_EVENTS, hostFrom, normalizeHookPayload, serializeHookOutput, writeTargets, canonicalPath } from './lib/host-adapters.mjs';
import { resolveRuleContext, inspectBaseline, baselineFallback, migrateUserRules } from '../scripts/lib/managed-rules.mjs';
import { runtimePath } from '../scripts/lib/project-storage.mjs';
import { applyHostUpdate, inspectHostUpdate, compareVersions } from '../scripts/lib/host-update.mjs';

const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parse = text => { try { return JSON.parse(text); } catch { return null; } };
const exists = file => fs.existsSync(file);
let activeEvent;

function pendingHostUpdate(root, manifest, eventName) {
  // Other runtime artifacts must not become dependencies of prompt/write checks.
  // Validate the shared storage path only when this marker actually exists.
  const candidate = path.join(root, '.aib-runtime', 'host-update.json');
  let stat;
  try { stat = fs.lstatSync(candidate); } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes(error.code)) return null;
    throw error;
  }
  const file = runtimePath(root, 'host-update.json');
  if (!stat.isFile()) throw new Error('Invalid AIB host update marker');
  const pending = parse(fs.readFileSync(file, 'utf8'));
  const comparison = compareVersions(manifest.version, pending?.targetVersion);
  if (!pending || comparison === null || (pending.host && pending.host !== 'claude')) {
    throw new Error('Invalid AIB host update marker');
  }
  if (comparison >= 0) {
    if (eventName === 'SessionStart') fs.rmSync(file);
    return null;
  }
  return pending;
}

async function stdin() {
  let data = '';
  for await (const chunk of process.stdin) {
    data += chunk;
    if (Buffer.byteLength(data) > 1024 * 1024) throw new Error('Hook input exceeds 1 MiB');
  }
  const payload = parse(data);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Invalid hook JSON input');
  return payload;
}

function atomic(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify(value, null, 2) + '\n', { mode: 0o600, flag: 'wx' });
    fs.renameSync(temp, file);
  } finally {
    if (exists(temp)) fs.unlinkSync(temp);
  }
}

function protectedRules(ctx, root) {
  const home = os.homedir();
  const roots = [home, process.env.CODEX_HOME, process.env.CLAUDE_CONFIG_DIR, process.env.AIB_USER_RULE_ROOT].filter(Boolean);
  const files = [ctx.target];
  for (const dir of roots) files.push(
    path.join(dir, 'CLAUDE.md'), path.join(dir, 'AGENTS.md'),
    path.join(dir, '.claude', 'CLAUDE.md'), path.join(dir, '.codex', 'AGENTS.md'),
  );
  return new Set(files.filter(Boolean).map(file => canonicalPath(file, root)));
}

async function main() {
  const payload = await stdin();
  const host = hostFrom({ argv: process.argv.slice(2), payload });
  const sourceEvent = payload.hook_event_name || payload.event || payload.type || process.env.AIB_HOOK_EVENT;
  // Preserve the native blocking carrier even if context normalization fails.
  activeEvent = { host, event: typeof sourceEvent === 'string' ? HOST_EVENTS[host][sourceEvent] || null : null };
  const event = normalizeHookPayload(payload, { host });
  activeEvent = event;
  if (!event.event) return; // Unknown native events have no AIB side effects.
  const { root, sessionId: sid } = event;
  const ctx = resolveRuleContext({ pluginRoot, root, host });
  const manifest = parse(fs.readFileSync(path.join(pluginRoot, '.claude-plugin', 'plugin.json'), 'utf8')) || {};
  const checksHostUpdate = host === 'claude' && ['SessionStart', 'UserPromptSubmit', 'PreToolUse'].includes(event.event);
  const pendingUpdate = checksHostUpdate ? pendingHostUpdate(root, manifest, event.event) : null;
  // Local catalog inspection also keeps an older, still-running session blocked
  // after a newer session has loaded the update and cleared the shared marker.
  const availableUpdate = checksHostUpdate ? inspectHostUpdate({ context: ctx, manifest }) : null;
  let hostUpdateBlocked = Boolean(pendingUpdate) || availableUpdate?.status === 'AVAILABLE';
  let p0 = inspectBaseline(ctx);
  const context = [];
  let deny = '';
  let baselineBlocked = p0.status !== 'current' || hostUpdateBlocked;

  if (event.event === 'SessionStart') {
    // SessionStart is the automatic synchronization boundary. The managed P0 block
    // is AIB-owned, so a unique block is atomically refreshed before any task work.
    if (p0.status !== 'current') {
      const migration = migrateUserRules(ctx, { forceMigrate: true, automatic: true });
      p0 = inspectBaseline(ctx);
      baselineBlocked = p0.status !== 'current' || hostUpdateBlocked;
      if (migration.changed) context.push('AIB P0 规则和提示词已在会话启动时自动同步。');
      if (migration.error || p0.status !== 'current') {
        context.push('AIB P0 自动同步未完成；当前会话已暂停，完成维护后再继续。');
      }
    }
    if (host === 'claude' && p0.status === 'current' && availableUpdate.status === 'AVAILABLE') {
      // A successful update is already waiting for reload. Retry failures only
      // at a new SessionStart, never during a prompt or ordinary tool call.
      if (pendingUpdate?.status !== 'UPDATED' || pendingUpdate.targetVersion !== availableUpdate.availableVersion) {
        const stateFile = runtimePath(root, 'host-update.json');
        fs.mkdirSync(path.dirname(stateFile), { recursive: true, mode: 0o700 });
        const hostUpdate = applyHostUpdate({ context: ctx, manifest });
        if (hostUpdate.attempted) {
          hostUpdateBlocked = true;
          baselineBlocked = true;
          atomic(stateFile, {
            host, version: manifest.version, targetVersion: hostUpdate.availableVersion,
            status: hostUpdate.status, reason: hostUpdate.reason, observedAt: new Date().toISOString(),
          });
          context.push(hostUpdate.status === 'UPDATED'
            ? 'AIB Harness 已自动触发宿主升级；当前会话已暂停，请重启宿主加载新版本。'
            : 'AIB Harness 自动升级失败；当前会话已暂停，请完成宿主维护后重启。');
        }
      }
    }
    if (hostUpdateBlocked) context.push('AIB Harness 宿主升级尚未完成，请完成更新并重启宿主加载目标版本。');
    const runtime = runtimePath(root);
    const checkpoint = runtimePath(root, 'checkpoint.json');
    fs.mkdirSync(runtime, { recursive: true, mode: 0o700 });
    if (exists(checkpoint)) context.push('发现 AIB checkpoint，可使用 /aib:go 继续当前任务或 /aib:handoff --recover 恢复。');
    if (!exists(path.join(root, 'CLAUDE.md')) && !exists(path.join(root, 'AGENTS.md'))) {
      context.push('项目规则文件缺失，可使用 /aib:doctor 查看规则状态。');
    }
  }

  if (event.event === 'SessionStart' || event.event === 'UserPromptSubmit') {
    if (host === 'cursor' && event.event === 'SessionStart' && p0.status === 'current') {
      // Cursor's managed baseline is AIB data, not an undocumented global rule file.
      // Every session receives the validated baseline through its native context carrier.
      const baseline = baselineFallback(ctx, p0);
      if (baseline) context.push(baseline);
    }
    if (p0.status !== 'current') {
      baselineBlocked = true;
      const fallback = baselineFallback(ctx, p0);
      if (fallback) context.push(fallback);
      context.push(`用户级 AIB P0 基线状态为 ${p0.status}，请使用 /aib:doctor 诊断并修复。`);
      if (host === 'cursor' && event.event === 'UserPromptSubmit') {
        // Cursor cannot inject new context from beforeSubmitPrompt. Its native
        // continue=false response still blocks the prompt until maintenance completes.
        process.stderr.write('[aib-dispatch] P0 drift: Cursor prompt is blocked; use Doctor and restart the session.\n');
      }
    }
  }

  if (event.event === 'UserPromptSubmit') {
    if (baselineBlocked) deny = hostUpdateBlocked
      ? 'AIB Harness 宿主升级尚未完成，当前会话已暂停。请完成更新并重新启动宿主。'
      : 'AIB P0 规则尚未自动同步完成，当前会话已暂停。请完成维护并重新启动宿主。';
    const text = event.prompt.trim();
    if (/^\/aib:go(?:\s|$)/i.test(text)) context.push('AIB 路由入口已接收请求。Hook 只提供状态信号，不执行完整流程。');
    if (/^\/aib:handoff\b/i.test(text)) context.push('交接由 /aib:handoff 统一管理，可使用 --recover 生成恢复报告。');
    if (/^\/aib:doctor\b/i.test(text)) context.push('Doctor 诊断并自动补齐本机数据的 Git 忽略规则；安装、升级和迁移按诊断结果处理。');
  } else if (event.event === 'PreToolUse') {
    if (baselineBlocked) deny = hostUpdateBlocked
      ? 'AIB Harness 宿主升级尚未完成，当前会话已暂停。请完成更新并重新启动宿主。'
      : 'AIB P0 规则尚未自动同步完成，当前会话已暂停。请完成维护并重新启动宿主。';
    const protectedPaths = protectedRules(ctx, root);
    const targets = writeTargets(event);
    if (targets.some(target => protectedPaths.has(canonicalPath(target, event.cwd)))) {
      // A payload boolean is not authorization. Doctor performs its managed writes
      // in the separate CLI transaction, never by attaching a self-asserted hook flag.
      deny = '用户级 AIB 托管规则只能由 /aib:doctor 的受控迁移或修复操作修改。';
    }
    if (targets.some(target => path.basename(target) === 'CURRENT_STATE.md')) {
      context.push('CURRENT_STATE.md 属于用户或业务层维护内容，Hook 不覆盖它。');
    }
    if (targets.some(target => target.replaceAll('\\', '/').includes('.superpowers/handoff/'))) {
      context.push('旧 handoff 目录只读兼容。新交接请使用 /aib:handoff。');
    }
  } else if (event.event === 'PreCompact') {
    const checkpoint = runtimePath(root, 'checkpoint.json');
    atomic(runtimePath(root, 'precompact', `${sid}.json`), {
      sessionId: sid, host, observedAt: new Date().toISOString(),
      checkpoint: exists(checkpoint) ? parse(fs.readFileSync(checkpoint, 'utf8')) : null,
    });
    context.push('上下文即将压缩。保留 AIB checkpoint 和证据引用；需要交接时使用 /aib:handoff，Hook 只记录最小恢复信号。');
  } else if (event.event === 'Stop') {
    const checkpoint = runtimePath(root, 'checkpoint.json');
    atomic(runtimePath(root, 'stop-snapshots', `${sid}.json`), {
      sessionId: sid, host, observedAt: new Date().toISOString(), cwd: root,
      event: 'Stop', promptPresent: Boolean(event.prompt), checkpointPresent: exists(checkpoint),
    });
    context.push('已保存机械停止快照。正式任务状态、Feature Spec 和 CURRENT_STATE.md 未被修改。');
  } else if (event.event === 'SessionEnd') {
    atomic(runtimePath(root, 'session-end', `${sid}.json`), {
      sessionId: sid, host, observedAt: new Date().toISOString(), cwd: root,
    });
  }
  const output = serializeHookOutput(event, { context: context.join('\n\n'), deny });
  if (output) process.stdout.write(output + '\n');
}

main().catch(error => {
  process.stderr.write(`[aib-dispatch] ${error.message}\n`);
  if (activeEvent && ['PreToolUse', 'UserPromptSubmit'].includes(activeEvent.event)) {
    // Storage or rule inspection failures must never turn a blocking check into
    // an empty/nonblocking hook response. The host receives its own deny schema.
    process.stdout.write(serializeHookOutput(activeEvent, { deny: 'AIB 保护检查未完成，当前操作已暂停。请使用 /aib:doctor 检查并修复。' }) + '\n');
    process.exitCode = 0;
  } else process.exitCode = 1;
});
