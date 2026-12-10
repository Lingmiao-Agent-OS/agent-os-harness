#!/usr/bin/env node
// cnb-docker driver — 触发并观测 cnb.cool 上的 tag 触发式 docker 镜像构建。
//
// 用法:
//   node driver.mjs status                 # 拉最新一次构建状态
//   node driver.mjs watch [--timeout 900]   # 轮询最新构建到终态(success/error)
//   node driver.mjs packages                # 列出 docker 制品(tag/arch/size/地址)
//   node driver.mjs image [--tag <t>]       # 打印可 pull 的完整镜像地址
//   node driver.mjs trigger <version>        # 打 v<version> tag 并 push 触发构建
//   node driver.mjs release <version>        # trigger + watch 一条龙
//
// 依赖:仅 git + node18+(原生 fetch)。凭证与 slug 从 `git remote get-url origin` 解析,
// 要求 origin 形如 https://<user>:<token>@cnb.cool/<group>/<repo>.git。

import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const API = "https://api.cnb.cool";

function sh(cmd) {
  return execSync(cmd, { encoding: "utf8" }).trim();
}

function shQuiet(cmd) {
  try {
    return execSync(cmd, { encoding: "utf8", stdio: ["pipe", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

// 从 origin 解析 { slug, token, user }。slug 是 cnb 上的仓库路径(区分大小写)。
function parseRemote() {
  const url = sh("git remote get-url origin");
  const m = url.match(/^https:\/\/([^:]+):([^@]+)@cnb\.cool\/(.+?)(?:\.git)?$/);
  if (!m) {
    throw new Error(
      `origin 不是带 token 的 cnb.cool 地址,无法解析凭证。\n当前: ${url}\n` +
        `期望: https://<user>:<token>@cnb.cool/<group>/<repo>.git`,
    );
  }
  return { user: m[1], token: m[2], slug: m[3] };
}

// 找 Dockerfile:常见位置,返回第一个存在的相对路径列表
function findDockerfiles() {
  const cands = ["Dockerfile", "deploy/Dockerfile", "docker/Dockerfile", "build/Dockerfile", ".cnb/Dockerfile"];
  return cands.filter((p) => existsSync(p));
}

// Dockerfile 是否声明了某 build-arg
function hasBuildArg(file, arg) {
  try {
    const t = readFileSync(file, "utf8");
    return new RegExp(`^\\s*ARG\\s+${arg}\\b`, "m").test(t);
  } catch {
    return false;
  }
}

// 预检:探测能自动获取的参数,标出缺失/需人决策项。
// 退出码:0 = 就绪可构建;1 = 有阻塞项需收集。
async function cmdCheck() {
  const ok = [];       // 已探测到
  const missing = [];  // 缺失,阻塞构建
  const decide = [];   // 需人决策(无法自动定)

  // 1. origin 格式 + 凭证
  const originUrl = shQuiet("git remote get-url origin");
  let ctx = null;
  if (!originUrl) {
    missing.push("git origin 未配置");
  } else if (!/^https:\/\/[^:]+:[^@]+@cnb\.cool\//.test(originUrl)) {
    missing.push(
      `origin 不是带 token 的 cnb.cool 地址(driver 靠它解析 slug/token)。\n` +
        `    当前: ${originUrl.replace(/:[^@/]+@/, ":***@")}\n` +
        `    期望: https://<user>:<token>@cnb.cool/<group>/<repo>.git`,
    );
  } else {
    ctx = parseRemote();
    ok.push(`origin 凭证可解析 (user=${ctx.user}, slug=${ctx.slug})`);
  }

  // 2. CNB API 连通性(顺带验证 token 有效)
  if (ctx) {
    try {
      await api(`${ctx.slug}/-/build/logs`, ctx);
      ok.push("CNB API 连通,token 有效");
    } catch (e) {
      missing.push(`CNB API 不通或 token 无效: ${e.message}`);
    }
  }

  // 3. .cnb.yml 是否存在且合法
  if (!existsSync(".cnb.yml")) {
    missing.push(".cnb.yml 不存在(需按 SKILL.md Setup 章节创建 tag_push 流水线)");
  } else {
    const y = readFileSync(".cnb.yml", "utf8");
    ok.push(".cnb.yml 存在");
    if (!/tag_push/.test(y)) decide.push(".cnb.yml 里没有 tag_push,当前触发方式与「打 tag 构建」不一致,确认是否符合预期");
  }

  // 4. Dockerfile 定位(需人决策:哪个才是打包用的)
  const dfs = findDockerfiles();
  if (dfs.length === 0) {
    missing.push("未找到 Dockerfile(常见位置都没有),需提供构建用 Dockerfile 路径");
  } else if (dfs.length === 1) {
    ok.push(`Dockerfile: ${dfs[0]}`);
  } else {
    decide.push(`发现多个 Dockerfile: ${dfs.join(", ")} — 需确认打包用哪个`);
  }

  // 5. APP_VERSION build-arg 支持(可选优化,非阻塞)
  const df = dfs[0];
  if (df && !hasBuildArg(df, "APP_VERSION")) {
    decide.push(`${df} 未声明 ARG APP_VERSION — 若镜像需注入版本号,.cnb.yml 里的 --build-arg 会被忽略;确认是否需要`);
  } else if (df) {
    ok.push(`${df} 支持 APP_VERSION build-arg`);
  }

  // 6. tag 样式(供版本号约定参考)
  const lastTag = shQuiet("git tag --sort=-creatordate | head -1");
  if (lastTag) ok.push(`最近 tag: ${lastTag}`);
  else decide.push("仓库还没有 tag,首次触发需决定版本号(约定:上游版本+下游序号,如 0.8.8-1)");

  // 7. 需人决策:触发时机与架构(无法从代码推断)
  decide.push("触发时机:本技能默认「打 v* tag 触发」($ + tag_push)。若要 push main 即构建,需改 .cnb.yml");
  decide.push("目标架构:默认 linux/amd64(runner.tags: cnb:arch:amd64)。多架构/arm64 需调整");

  // 输出
  const line = (s) => console.log(s);
  line("=== cnb-docker 预检 ===\n");
  line(`✅ 已就绪 (${ok.length})`);
  ok.forEach((s) => line(`   - ${s}`));
  if (missing.length) {
    line(`\n❌ 缺失 / 阻塞 (${missing.length}) — 必须补齐才能构建`);
    missing.forEach((s) => line(`   - ${s}`));
  }
  if (decide.length) {
    line(`\n❓ 需确认 / 收集 (${decide.length}) — agent 应向用户核对`);
    decide.forEach((s) => line(`   - ${s}`));
  }
  line("");
  if (missing.length) {
    line(`结论: 未就绪,先补齐 ${missing.length} 项阻塞。`);
    process.exit(1);
  }
  line("结论: 阻塞项已清,确认上面「需确认」项后即可 trigger/release。");
  process.exit(0);
}

async function api(path, { token }) {
  const res = await fetch(`${API}/${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`非 JSON 响应 (HTTP ${res.status}): ${text.slice(0, 200)}`);
  }
  if (json && json.errcode) {
    throw new Error(`CNB API errcode=${json.errcode} ${json.errmsg || ""} (path=${path})`);
  }
  return json;
}

// 最新一次构建记录
async function latestBuild(ctx) {
  const d = await api(`${ctx.slug}/-/build/logs`, ctx);
  const b = d?.data?.[0];
  if (!b) throw new Error("没有构建记录");
  return b;
}

function fmtBuild(b) {
  return {
    sn: b.sn,
    event: b.event,
    ref: b.targetRef,
    status: b.status,
    durationSec: Math.round((b.duration || 0) / 1000),
    pipelines: (b.pipelines || []).map((p) => `${p.status}(${p.labels || ""})`),
    logUrl: b.buildLogUrl,
  };
}

async function cmdStatus(ctx) {
  console.log(JSON.stringify(fmtBuild(await latestBuild(ctx)), null, 2));
}

async function cmdWatch(ctx, timeoutSec) {
  const deadline = Date.now() + timeoutSec * 1000;
  let last = "";
  while (Date.now() < deadline) {
    const b = await latestBuild(ctx);
    if (b.status !== last) {
      last = b.status;
      console.log(`[${new Date().toISOString()}] status=${b.status} dur=${Math.round((b.duration || 0) / 1000)}s`);
    }
    if (/^(success|error|failed|canceled)$/.test(b.status)) {
      console.log(`\n终态: ${b.status}`);
      console.log(`日志: ${b.buildLogUrl}`);
      process.exit(b.status === "success" ? 0 : 1);
    }
    await new Promise((r) => setTimeout(r, 15000));
  }
  console.error(`轮询超时 (${timeoutSec}s),构建仍未结束`);
  process.exit(2);
}

async function cmdPackages(ctx) {
  const list = await api(`${ctx.slug}/-/packages?type=docker`, ctx);
  if (!Array.isArray(list) || list.length === 0) {
    console.log("暂无 docker 制品");
    return;
  }
  for (const p of list) {
    const detail = await api(`${ctx.slug}/-/packages/docker/${p.package}`, ctx).catch(() => null);
    const doc = detail?.docker;
    console.log(`package: ${p.package}  labels=${(p.labels || []).join(",")}  tags=${p.count}`);
    if (doc) {
      console.log(`address: ${doc.address}`);
      for (const t of doc.tags || []) {
        const img = (t.images || [])[0] || {};
        console.log(`  - ${t.name}\t${img.os || "?"}/${img.arch || "?"}\t${((img.size || 0) / 1e6).toFixed(1)}MB`);
      }
    }
  }
}

async function cmdImage(ctx, tag) {
  const list = await api(`${ctx.slug}/-/packages?type=docker`, ctx);
  const p = list?.[0];
  if (!p) throw new Error("暂无 docker 制品");
  const detail = await api(`${ctx.slug}/-/packages/docker/${p.package}`, ctx);
  const address = detail?.docker?.address;
  if (!address) throw new Error("无法解析制品地址");
  console.log(`${address}:${tag || "latest"}`);
}

// 生成 K8s/Kuboard 拉取私有镜像用的 imagePullSecret(dockerconfigjson)+ 操作指引。
// registry host / 用户名 / 令牌从 origin 解析;命名空间、secret 名可用 flag 覆盖。
async function cmdKuboardSecret(ctx, { namespace = "default", secretName = "cnb-registry", useOriginToken = false } = {}) {
  const registry = "docker.cnb.cool"; // CNB 内置制品库固定域名
  // 制品地址(供指引里 image 字段示例)
  let address = null;
  try {
    const list = await api(`${ctx.slug}/-/packages?type=docker`, ctx);
    const p = list?.[0];
    if (p) {
      const detail = await api(`${ctx.slug}/-/packages/docker/${p.package}`, ctx);
      address = detail?.docker?.address || null;
    }
  } catch {
    /* 制品还没产出时忽略,不影响生成 secret */
  }

  const user = ctx.user;
  // 令牌:默认用占位符(引导用户建只读令牌);--use-origin-token 时用 origin 里的真实 token
  const token = useOriginToken ? ctx.token : "<CNB令牌>";
  const auth = Buffer.from(`${user}:${token}`).toString("base64");
  const dockerconfig = JSON.stringify({
    auths: { [registry]: { username: user, password: token, auth } },
  });
  const dockerconfigB64 = Buffer.from(dockerconfig).toString("base64");

  const yaml = `apiVersion: v1
kind: Secret
metadata:
  name: ${secretName}
  namespace: ${namespace}
type: kubernetes.io/dockerconfigjson
data:
  .dockerconfigjson: ${dockerconfigB64}`;

  console.log("=== Kuboard / K8s imagePullSecret ===\n");
  if (!useOriginToken) {
    console.log("⚠️  下面 YAML 里的令牌是占位符 <CNB令牌>。两种用法:");
    console.log("   A) 推荐:在 CNB 控制台建「制品库只读」个人令牌,替换占位符后 apply");
    console.log("   B) 快速验证:加 --use-origin-token 用 origin 里的令牌生成(权限过大,勿用于生产)\n");
  } else {
    console.log("⚠️  已用 origin 里的令牌生成(可直接 apply 拉取,但权限过大,生产请换只读令牌)\n");
  }

  console.log("--- 方式1:kubectl apply(命令行) ---");
  console.log(`kubectl create secret docker-registry ${secretName} \\`);
  console.log(`  --docker-server=${registry} \\`);
  console.log(`  --docker-username=${user} \\`);
  console.log(`  --docker-password='${useOriginToken ? "***(origin token)" : "<CNB令牌>"}' \\`);
  console.log(`  -n ${namespace}\n`);

  console.log("--- 方式2:YAML(可存文件 kubectl apply -f) ---");
  console.log(yaml);
  console.log("");

  console.log("--- Kuboard 界面操作 ---");
  console.log(`1. 进入目标集群 → 命名空间 ${namespace} → 配置 → 密文(Secret)→ 新建`);
  console.log(`2. 类型选:Docker 镜像仓库访问凭证 (kubernetes.io/dockerconfigjson)`);
  console.log(`3. 名称: ${secretName}`);
  console.log(`   仓库地址: ${registry}`);
  console.log(`   用户名: ${user}`);
  console.log(`   密码: ${useOriginToken ? "(用 --use-origin-token 生成的 YAML 里已含)" : "CNB 制品库只读令牌"}`);
  console.log(`4. 在工作负载(Deployment)里引用:`);
  console.log(`   spec.template.spec.imagePullSecrets: [{ name: ${secretName} }]`);
  if (address) {
    console.log(`   spec...containers[].image: ${address}:<tag>   (如 :latest 或固定版本号)`);
  } else {
    console.log(`   spec...containers[].image: ${registry}/${ctx.slug.toLowerCase()}:<tag>`);
  }
  console.log(`5. 生产环境用固定版本号 tag,勿用 latest,便于回滚。`);
}

function cmdTrigger(version, { dryRun = false } = {}) {
  if (!version) throw new Error("需要版本号,例: trigger 0.8.8-2");
  const tag = version.startsWith("v") ? version : `v${version}`;
  const imageVersion = tag.replace(/^v/, "");

  // 预检:tag 是否已存在(本地或远程),避免撞车
  const localExists = !!shQuiet(`git tag --list ${tag}`);
  const remoteExists = !!shQuiet(`git ls-remote --tags origin ${tag}`);
  const sha = shQuiet("git rev-parse --short HEAD") || "?";
  const originUrl = (shQuiet("git remote get-url origin") || "").replace(/:[^@/]+@/, ":***@");

  if (dryRun) {
    console.log("=== DRY-RUN: 不执行任何写操作 ===");
    console.log(`将执行:`);
    console.log(`  git tag -a ${tag} -m "trigger CNB docker build ${tag}"   (指向 ${sha})`);
    console.log(`  git push origin ${tag}   → ${originUrl}`);
    console.log(`触发后预计产出镜像 tag: ${imageVersion} 与 latest`);
    if (localExists) console.log(`⚠️  本地已存在 tag ${tag} — 实跑会失败,需先删除或换版本号`);
    if (remoteExists) console.log(`⚠️  远程已存在 tag ${tag} — 实跑 push 会被拒,需换版本号`);
    if (!localExists && !remoteExists) console.log(`✅ tag ${tag} 可用,未与已有 tag 冲突`);
    return tag;
  }

  if (localExists || remoteExists) {
    throw new Error(`tag ${tag} 已存在(${localExists ? "本地" : ""}${localExists && remoteExists ? "+" : ""}${remoteExists ? "远程" : ""}),换个版本号或先删除`);
  }
  console.log(`打 tag ${tag} 并 push origin...`);
  sh(`git tag -a ${tag} -m "trigger CNB docker build ${tag}"`);
  sh(`git push origin ${tag}`);
  console.log(`已推送 ${tag},CNB 应开始 tag_push 构建`);
  return tag;
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const has = (name) => rest.includes(`--${name}`);
  const flag = (name, def) => {
    const i = rest.indexOf(`--${name}`);
    return i >= 0 ? rest[i + 1] : def;
  };
  const dryRun = has("dry-run");
  // 位置参数(排除 --flag 及其值):版本号等
  const positional = rest.filter((a, i) => !a.startsWith("--") && !(i > 0 && rest[i - 1] === "--timeout"));

  // check 自己诊断 origin,不预先解析;trigger 只需 git 不需 API ctx。
  if (cmd === "check") return cmdCheck();
  if (cmd === "trigger") return void cmdTrigger(positional[0], { dryRun });

  const ctx = parseRemote();
  switch (cmd) {
    case "status":
      return cmdStatus(ctx);
    case "watch":
      return cmdWatch(ctx, Number(flag("timeout", "900")));
    case "packages":
      return cmdPackages(ctx);
    case "image":
      return cmdImage(ctx, flag("tag"));
    case "kuboard-secret":
      return cmdKuboardSecret(ctx, {
        namespace: flag("namespace", "default"),
        secretName: flag("name", "cnb-registry"),
        useOriginToken: has("use-origin-token"),
      });
    case "release": {
      cmdTrigger(positional[0], { dryRun });
      if (dryRun) {
        console.log("\n(dry-run:跳过 watch。去掉 --dry-run 即实际触发并轮询。)");
        return;
      }
      await new Promise((r) => setTimeout(r, 8000));
      return cmdWatch(ctx, Number(flag("timeout", "900")));
    }
    default:
      console.log(
        "用法: node driver.mjs <check|status|watch|packages|image|trigger|release> [args]\n" +
          "  check                        预检参数:探测已有项,标出缺失/需确认项\n" +
          "  status                       拉最新构建状态\n" +
          "  watch [--timeout 900]         轮询到终态\n" +
          "  packages                     列出 docker 制品\n" +
          "  image [--tag t]               打印镜像 pull 地址\n" +
          "  kuboard-secret [--namespace default] [--name cnb-registry] [--use-origin-token]\n" +
          "                               生成 K8s imagePullSecret YAML + Kuboard 操作指引\n" +
          "  trigger <version> [--dry-run] 打 v<version> tag 触发(--dry-run 只预览)\n" +
          "  release <version> [--dry-run] trigger + watch(--dry-run 只预览)",
      );
      process.exit(cmd ? 1 : 0);
  }
}

main().catch((e) => {
  console.error("ERROR:", e.message);
  process.exit(1);
});
