#!/usr/bin/env node
// 灵妙 Agent Harness 发版驱动。全流程：bump（版本号 + CHANGELOG 骨架）→ commit
// → push（origin + github，--deploy 追加 deploy 生产仓库）→ 钉钉通知。
//
// 安全默认：所有有副作用的子命令默认 DRY-RUN，加 --execute 才真正执行。
//
// 已核实的关键事实（勿凭记忆改动）：
//   - 版本权威：Claude plugin.json；发版同步 Claude、Codex、Cursor 与 marketplace.json
//   - 版本号规则：patch<99 递增；patch==99 进位 minor 并归零 patch
//   - git 远程：origin(cnb) / github / deploy(cnb 生产)。无 mirror。
//   - CHANGELOG.md 顶部为最新版本段落（## [版本] - 日期），notify 读回作钉钉正文
//   - 钉钉：自定义机器人 markdown 消息，加签模式 HMAC-SHA256(ts\nsecret)
//   - CHANGELOG 分类摘要由 Claude 读 git diff 填写；bump 只写骨架
//
// 用法：node release.mjs <plan|bump|commit|push|notify|all> [版本] [--deploy] [--execute]

import { execFileSync, execSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve, join } from "node:path";
import crypto from "node:crypto";

const SKILL_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(SKILL_DIR, "../../..");
const PLUGIN_JSON = join(ROOT, "plugins/lingmiao-ai-bridge/.claude-plugin/plugin.json");
const NATIVE_PLUGIN_JSONS = [PLUGIN_JSON, ...["codex", "cursor"].map(host => join(ROOT, "plugins/lingmiao-ai-bridge", `.${host}-plugin/plugin.json`))];
const MARKETPLACE_JSON = join(ROOT, ".claude-plugin/marketplace.json");
const CHANGELOG = join(ROOT, "CHANGELOG.md");
const RELEASE_NOTES = join(SKILL_DIR, "release-notes.md");
const ENV_FILE = join(SKILL_DIR, ".env");
const PRODUCT = "灵妙 Agent Harness";

const args = process.argv.slice(2);
const cmd = args[0];
const version = args[1] && !args[1].startsWith("--") ? args[1] : undefined;
const EXECUTE = args.includes("--execute");
const DEPLOY = args.includes("--deploy");
const log = (...a) => console.log(...a);
const dry = (m) => log(`  [dry-run] ${m}  （加 --execute 真正执行）`);
const act = (m) => log(`  [execute] ${m}`);
const sh = (c, opts = {}) => execSync(c, { cwd: ROOT, encoding: "utf8", ...opts }).trim();

// ---------- 版本号 ----------
function readVersion() {
  return JSON.parse(readFileSync(PLUGIN_JSON, "utf8")).version;
}

function writeMarketplaceVersion(version) {
  if (!existsSync(MARKETPLACE_JSON)) return;
  const marketplace = JSON.parse(readFileSync(MARKETPLACE_JSON, "utf8"));
  marketplace.version = version;
  if (Array.isArray(marketplace.plugins)) {
    for (const entry of marketplace.plugins) {
      if (entry?.name === "aib") entry.version = version;
    }
  }
  writeFileSync(MARKETPLACE_JSON, JSON.stringify(marketplace, null, 2) + "\n");
}
// patch<99 递增；patch==99 进位 minor 归零 patch（如 1.0.99 → 1.1.0）
function nextVersion(v) {
  const m = v.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) throw new Error(`版本格式错误：${v}（应为 major.minor.patch）`);
  let [, major, minor, patch] = m.map((x, i) => (i ? parseInt(x, 10) : x));
  if (patch < 99) patch += 1;
  else { minor += 1; patch = 0; }
  return `${major}.${minor}.${patch}`;
}
const today = () => new Date().toISOString().slice(0, 10);

// ---------- plan ----------
function cmdPlan() {
  const cur = readVersion();
  const next = nextVersion(cur);
  log(`当前版本：${cur}`);
  log(`==> 建议下一个发版版本：${next}`);
  log(`下一步：node release.mjs bump ${next} --execute`);
  return next;
}

// ---------- bump ----------
// 写 plugin.json 版本号 + 在 CHANGELOG 顶部插入骨架段落（空 ### Changed）。
// 分类摘要留给 Claude 读 git diff 后填入，bump 不生成流水账。
const CHANGELOG_PLACEHOLDER = "<!-- 由 Claude 读 git diff 填写本版分类摘要（Added/Changed/Fixed）；未填写 notify 会拒发 -->";
function cmdBump(v) {
  if (!v) throw new Error("用法：bump <版本>，如 bump 2.4.34");
  if (!/^\d+\.\d+\.\d+$/.test(v)) throw new Error(`版本格式错误：${v}（应为 major.minor.patch）`);
  const cur = readVersion();
  log(`将把版本号 ${cur} → ${v}，并在 CHANGELOG 顶部插入骨架段落`);
  const skeleton = `## [${v}] - ${today()}\n\n### Changed\n\n${CHANGELOG_PLACEHOLDER}\n`;
  if (!EXECUTE) {
    dry(`写 plugin.json version=${v}`);
    dry(`CHANGELOG 顶部插入：\n${skeleton}`);
    return;
  }
  act(`写 plugin.json version=${v}`);
  const manifests = NATIVE_PLUGIN_JSONS.map(file => ({ file, pkg: JSON.parse(readFileSync(file, "utf8")) }));
  for (const { file, pkg } of manifests) {
    pkg.version = v;
    writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
  }
  act("同步 marketplace.json 的市场和 aib 条目版本");
  writeMarketplaceVersion(v);
  act("CHANGELOG 顶部插入骨架段落");
  const md = readFileSync(CHANGELOG, "utf8");
  // 在 [Unreleased] 之后（若有）或 # Changelog 标题之后插入
  const anchor = md.includes("## [Unreleased]")
    ? md.match(/## \[Unreleased\][^\n]*\n/)[0]
    : md.match(/# Changelog\s*\n/)[0];
  writeFileSync(CHANGELOG, md.replace(anchor, anchor + "\n" + skeleton));
  log(`✅ 已 bump。下一步：Claude 读 git diff 填 CHANGELOG 的 ### Changed，再 node release.mjs commit ${v} --execute`);
}

// ---------- commit ----------
function cmdCommit(v) {
  const msg = (() => {
    // 版本后的非 flag 参数拼为提交信息；缺省用 release: v{版本}
    const extra = args.slice(2).filter((a) => !a.startsWith("--"));
    return extra.length ? extra.join(" ") : `release: v${v ?? readVersion()}`;
  })();
  log(`将提交：git add -A && git commit -m "${msg}"`);
  if (!EXECUTE) { dry("git add -A + commit"); return; }
  act("git add -A"); sh("git add -A");
  act("git commit"); execFileSync("git", ["commit", "-m", msg], { cwd: ROOT, stdio: "inherit" });
  log(`✅ 已提交。下一步：node release.mjs push${DEPLOY ? " --deploy" : ""} --execute`);
}

// ---------- push ----------
// 推 origin + github；--deploy 追加推 deploy（生产仓库）。远程不存在则跳过。
function hasRemote(name) {
  try { sh(`git remote get-url ${name}`); return true; } catch { return false; }
}
function cmdPush() {
  const branch = sh("git rev-parse --abbrev-ref HEAD");
  const targets = ["origin", "github"];
  if (DEPLOY) targets.push("deploy");
  log(`将推送分支 ${branch} 到：${targets.join(", ")}${DEPLOY ? "（含生产仓库 deploy）" : ""}`);
  if (!EXECUTE) { dry(`git push <remote> ${branch}（${targets.join(", ")}）`); return; }
  for (const r of targets) {
    if (!hasRemote(r)) { log(`  远程 ${r} 不存在，跳过`); continue; }
    act(`git push ${r} ${branch}`);
    try { execFileSync("git", ["push", r, branch], { cwd: ROOT, stdio: "inherit" }); }
    catch (e) { log(`  ⚠️ 推送 ${r} 失败：${e.message.split("\n")[0]}`); }
  }
  log(`✅ 已推送。${DEPLOY ? `下一步：node release.mjs notify ${readVersion()} --execute（生产发布推钉钉）` : "（未 --deploy，不推钉钉）"}`);
}

// ---------- notify（钉钉） ----------
function loadEnv() {
  if (!existsSync(ENV_FILE))
    throw new Error(".env 不存在，请复制 .env.example 为 .env 并填 DINGTALK_WEBHOOK");
  const env = {};
  for (const line of readFileSync(ENV_FILE, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}
// 加签模式：secret 存在则 HMAC-SHA256(timestamp\nsecret) base64 拼到 URL
function signedUrl(webhook, secret) {
  if (!secret) return webhook;
  const ts = Date.now();
  const sign = crypto.createHmac("sha256", secret).update(`${ts}\n${secret}`).digest("base64");
  const sep = webhook.includes("?") ? "&" : "?";
  return `${webhook}${sep}timestamp=${ts}&sign=${encodeURIComponent(sign)}`;
}
// 读对客发布说明 release-notes.md 顶部版本段（第一个 ## ... vX.Y.Z 到下一个 ## 之间）。
// 对客通知优先取此文件；不写内部工具链条目。返回 { version, body, title } 或 null。
function readReleaseNotesSection() {
  if (!existsSync(RELEASE_NOTES)) return null;
  const md = readFileSync(RELEASE_NOTES, "utf8");
  // 匹配第一个 h2 版本段：## <任意> v1.2.3 ...，直到下一个 h2 或文件尾
  const m = md.match(/## ([^\n]*v(\d+\.\d+\.\d+)[^\n]*)\n([\s\S]*?)(?=\n## |\n?$)/);
  if (!m) return null;
  const body = m[3].trim();
  if (!body) return null;
  return { version: m[2], body, title: m[1].trim() };
}
// 读 CHANGELOG.md 顶部最新版本段落（第一个 ## [x.y.z] 到下一个 ## [ 之间）。
// 返回 null 表示未找到 / 段落为空 / 仍是占位符（视为未填写，拒发）。
function readLatestChangelogSection() {
  if (!existsSync(CHANGELOG)) return null;
  const md = readFileSync(CHANGELOG, "utf8");
  // 跳过 [Unreleased]，匹配第一个带版本号的段
  const m = md.match(/## \[(\d+\.\d+\.\d+)\][^\n]*\n([\s\S]*?)(?=\n## \[|\n?$)/);
  if (!m) return null;
  const body = m[2].trim();
  if (!body || body.includes(CHANGELOG_PLACEHOLDER)) return null;
  return { version: m[1], body };
}
async function cmdNotify(v) {
  const env = loadEnv();
  if (!env.DINGTALK_WEBHOOK) throw new Error(".env 里缺 DINGTALK_WEBHOOK");
  // 对客通知优先读 release-notes.md（用户视角文案）；缺失时回退 CHANGELOG（内部记录）
  const notes = readReleaseNotesSection();
  const sec = notes ?? readLatestChangelogSection();
  if (!sec) throw new Error(
    `未找到可发送的发布说明。请在 ${RELEASE_NOTES} 顶部写对客版本段（## 灵妙 Agent Harness vX.Y.Z），` +
    `或在 CHANGELOG 填好最新版本段后重跑 notify。`);
  const ver = v ?? sec.version;
  let text = `## ${PRODUCT} v${ver} 已发布\n\n${sec.body}\n`;
  const payload = { msgtype: "markdown", markdown: { title: `${PRODUCT} v${ver} 发布`, text } };
  const url = signedUrl(env.DINGTALK_WEBHOOK, env.DINGTALK_SECRET);
  log("将发送钉钉 markdown 消息：\n" + text);
  if (!EXECUTE) { dry(`POST ${env.DINGTALK_WEBHOOK.replace(/access_token=[^&]+/, "access_token=***")}`); return; }
  act("POST 钉钉 webhook");
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  const j = await res.json();
  if (j.errcode !== 0) throw new Error(`钉钉返回错误：${JSON.stringify(j)}`);
  log("✅ 钉钉通知已发送。");
}

// ---------- all ----------
// bump → commit → push；--deploy 时串上 notify（生产发布才推钉钉）。
// 注意：CHANGELOG 分类摘要需 Claude 在 bump 后填入，all 无法自动接语义填写，
// 故 all 内 bump 后会提示——真跑 all 前，Claude 应已把摘要填好（见 SKILL.md 流程）。
async function cmdAll(v) {
  if (!v) throw new Error("用法：all <版本> [--deploy]");
  log(`=== all：bump → commit → push${DEPLOY ? " → notify（生产）" : ""} ===\n`);
  cmdBump(v); log("");
  cmdCommit(v); log("");
  cmdPush(); log("");
  if (DEPLOY) { await cmdNotify(v); log(""); }
  log("=== all 完成 ===");
}

// ---------- 入口 ----------
const HELP = `${PRODUCT} 发版驱动（默认 dry-run，加 --execute 真跑）
  plan                  计算下一个版本号（只读）
  bump <版本>           写 plugin.json 版本号 + CHANGELOG 骨架段落
  commit [消息]         git add -A + commit（缺省 release: v{版本}）
  push [--deploy]       推 origin + github；--deploy 追加 deploy 生产仓库
  notify [版本]         读 CHANGELOG 顶部段落发钉钉（读 .env）
  all <版本> [--deploy] 串起 bump→commit→push（--deploy 再 notify）

版本号规则：patch<99 递增；patch==99 进位 minor 归零。
钉钉仅在 --deploy 生产发布时推送。CHANGELOG 分类摘要由 Claude 读 git diff 填写。`;

(async () => {
  try {
    switch (cmd) {
      case "plan": cmdPlan(); break;
      case "bump": cmdBump(version); break;
      case "commit": cmdCommit(version); break;
      case "push": cmdPush(); break;
      case "notify": await cmdNotify(version); break;
      case "all": await cmdAll(version); break;
      default: log(HELP); process.exit(cmd ? 1 : 0);
    }
  } catch (e) {
    console.error("✖ " + e.message);
    process.exit(1);
  }
})();
