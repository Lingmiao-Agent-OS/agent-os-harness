import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const PLATFORMS = ['github', 'cnb'];
const PRODUCTION = new Set(['deploy', 'prod', 'production']);
const MAIN = 'refs/heads/main';
const OID = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
const IN_PROGRESS = ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-apply', 'rebase-merge', 'sequencer', 'BISECT_START'];

function repoAddress(url) {
  const match = url.match(/^https:\/\/(github\.com|cnb\.cool)(?::443)?\/([\w./-]+)$/i)
    ?? url.match(/^ssh:\/\/git@(github\.com|cnb\.cool)(?::22)?\/([\w./-]+)$/i)
    ?? url.match(/^ssh:\/\/git@(ssh\.github\.com):443\/([\w./-]+)$/i)
    ?? url.match(/^git@(github\.com|cnb\.cool):\/?([\w./-]+)$/i);
  if (!match) return null;
  const host = match[1].toLowerCase().replace(/^ssh\.github\.com$/, 'github.com');
  const platform = host === 'github.com' ? 'github' : 'cnb';
  const repo = match[2].replace(/\/$/, '').replace(/\.git$/, '');
  const parts = repo.split('/');
  if (parts.length < 2 || (platform === 'github' && parts.length !== 2) ||
      parts.some(part => !/^[\w.][\w.-]*$/.test(part) || part === '.' || part === '..')) return null;
  return { host, repo, platform };
}

const lines = text => text.replace(/\r?\n$/, '').split(/\r?\n/);
const publicRemote = ({ name, host, repo }) => ({ name, host, repo });
const remoteBinding = ({ name, fetchUrl, pushUrl }) => [name, fetchUrl, pushUrl];

function readRemote(git, name) {
  const [fetchUrls, pushUrls] = [[], ['--push']].map(mode =>
    lines(git(['remote', 'get-url', '--all', ...mode, '--', name], '读取远端 URL').stdout));
  if (fetchUrls.length !== 1 || pushUrls.length !== 1) throw new Error('fetch 或 push URL 不唯一');
  const [fetchUrl] = fetchUrls;
  const [pushUrl] = pushUrls;
  const fetch = repoAddress(fetchUrl);
  const push = repoAddress(pushUrl);
  if (!fetch || !push) throw new Error('不支持的 fetch/push URL 格式，或 URL 含凭证');
  const slug = remote => remote.platform === 'github' ? remote.repo.toLowerCase() : remote.repo;
  if (fetch.host !== push.host || slug(fetch) !== slug(push)) throw new Error('fetch 和 push URL 指向不同的仓库');
  return { name, ...fetch, fetchUrl, pushUrl };
}

function discoverRemotes(git) {
  const pools = { github: [], cnb: [] };
  const ignored = [];
  for (const name of lines(git(['remote']).stdout).filter(Boolean)) {
    if (!/^[\w.][\w./-]*$/.test(name) || git(['check-ref-format', `refs/remotes/${name}/main`], '核对远端别名', [0, 1]).status !== 0) {
      ignored.push({ reason: '不支持的远端别名' });
    } else if (PRODUCTION.has(name.toLowerCase())) {
      ignored.push({ name, reason: '排除生产远端别名' });
    } else {
      try {
        const remote = readRemote(git, name);
        pools[remote.platform].push(remote);
      } catch (error) {
        ignored.push({ name, reason: error.message });
      }
    }
  }
  return { pools, ignored };
}

function runGit(cwd, args) {
  return spawnSync('git', args, {
    cwd, encoding: 'utf8', timeout: 120_000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_NO_REPLACE_OBJECTS: '1' },
  });
}

export function syncMain(cwd, { approval, selection = {}, execGit = runGit } = {}) {
  let worktree = cwd;
  const git = (args, label = `git ${args[0]}`, allowed = [0]) => {
    const result = execGit(worktree, args);
    // Git 错误输出可能包含认证信息；只返回已知的操作名与状态。
    if (!allowed.includes(result.status)) throw new Error(`${label}失败（${result.status ?? result.error?.code ?? '中断'}）。`);
    return result;
  };
  const output = (...args) => git(args).stdout.trimEnd();
  const commit = ref => output('rev-parse', '--verify', `${ref}^{commit}`);
  const ancestor = (base, tip) => base === tip || git(['merge-base', '--is-ancestor', base, tip], '比较提交祖先关系', [0, 1]).status === 0;
  const checkWorktree = () => {
    if (git(['symbolic-ref', '--quiet', 'HEAD'], '读取当前分支', [0, 1]).stdout.trim() !== MAIN) {
      throw new Error('请在检出本地 main 的工作区运行；未切换分支。');
    }
    const paths = output('rev-parse', ...IN_PROGRESS.flatMap(ref => ['--git-path', ref])).split('\n');
    if (paths.some(file => existsSync(path.resolve(worktree, file)))) throw new Error('请先完成正在进行的 Git 操作。');
    if (output('status', '--porcelain=v1', '--untracked-files=all', '--ignore-submodules=none')) {
      throw new Error('工作区不干净；未暂存或覆盖改动。');
    }
  };
  const fetchMain = ({ name }) => {
    const tracking = `refs/remotes/${name}/main`;
    git(['fetch', '--no-tags', '--no-prune', '--no-prune-tags', '--no-recurse-submodules', '--no-write-fetch-head', '--refmap=', '--', name, `+${MAIN}:${tracking}`], `读取 ${name}/main`);
    return commit(tracking);
  };
  const remoteMain = ({ name }) => {
    const line = git(['ls-remote', '--exit-code', '--refs', '--', name, MAIN], `核验 ${name}/main`).stdout.trimEnd();
    const [sha, ref, extra] = line.split('\t');
    if (!OID.test(sha) || ref !== MAIN || extra !== undefined) throw new Error(`${name}/main 核验结果不明确。`);
    return sha;
  };

  let plan = {};
  let final;
  let localUpdated = false;
  let pushSucceeded = false;
  try {
    if (approval !== undefined && !/^[a-f0-9]{64}$/.test(approval)) throw new Error('执行需要预览返回的完整 approval。');
    worktree = realpathSync(git(['rev-parse', '--show-toplevel'], '定位当前 Git 工作区').stdout.trimEnd());
    const { pools, ignored } = discoverRemotes(git);
    plan = { candidates: Object.fromEntries(PLATFORMS.map(side => [side, pools[side].map(publicRemote)])), ignored };
    const selected = {};
    const choose = [];
    for (const side of PLATFORMS) {
      const pool = pools[side];
      if (selection[side] !== undefined) {
        selected[side] = pool.find(remote => remote.name === selection[side]);
        if (!selected[side]) throw new Error(`--${side} 未指向可用远端，请检查候选与排除原因。`);
      } else if (pool.length === 1) {
        selected[side] = pool[0];
      } else if (pool.length > 1) {
        choose.push(side);
      } else {
        throw new Error(`找不到可用的 ${side === 'cnb' ? 'CNB' : 'GitHub'} 远端，请检查 Git remote 配置。`);
      }
    }
    if (choose.length) {
      if (approval !== undefined) throw new Error('远端不唯一，请指定远端后重新预览并确认。');
      return { state: 'choose', ...plan, choose };
    }
    plan = { remotes: Object.fromEntries(PLATFORMS.map(side => [side, publicRemote(selected[side])])), ignored };
    const checkRemotes = () => {
      for (const remote of Object.values(selected)) {
        const current = readRemote(git, remote.name);
        if (current.fetchUrl !== remote.fetchUrl || current.pushUrl !== remote.pushUrl) {
          throw new Error(`${remote.name} 的地址已变化，请重新预览。`);
        }
      }
    };
    checkWorktree();
    if (output('rev-parse', '--is-shallow-repository') === 'true') throw new Error('浅克隆无法可靠判断祖先关系，请使用完整克隆。');

    const tips = { local: commit(MAIN), github: fetchMain(selected.github), cnb: fetchMain(selected.cnb) };
    plan = { ...plan, tips };
    let source = null;
    let target = null;
    let tip = tips.github;
    if (tips.github !== tips.cnb) {
      if (ancestor(tips.cnb, tips.github)) [source, target] = ['github', 'cnb'];
      else if (ancestor(tips.github, tips.cnb)) [source, target, tip] = ['cnb', 'github', tips.cnb];
      else throw new Error('两端 main 已分叉，不能快进；请先人工审查并整合历史。');
    }
    if (!ancestor(tips.local, tip)) throw new Error('本地 main 有远端未包含的本地独有提交；不会自动发布。');
    plan = { ...plan, source, target, tip };
    if (target === null && tips.local === tip && approval === undefined) return { state: 'aligned', ...plan };

    const binding = PLATFORMS.map(side => remoteBinding(selected[side]));
    const id = createHash('sha256').update(JSON.stringify([worktree, binding, tips])).digest('hex');
    if (approval === undefined) return { state: 'sync', ...plan, approval: id };
    if (approval !== id) throw new Error('远端配置或三方 main 与已确认计划不同，请重新预览并确认。');

    checkWorktree();
    checkRemotes();
    if (commit(MAIN) !== tips.local) throw new Error('本地 main 已变化，请重新预览。');
    if (tips.local !== tip) {
      git(['-c', 'submodule.recurse=false', 'merge', '--ff-only', '--no-autostash', '--no-overwrite-ignore', tip], '快进本地 main（检查本地文件冲突）');
      localUpdated = true;
    }
    if (target !== null) {
      checkWorktree();
      if (commit(MAIN) !== tip) throw new Error('本地 main 已变化，请重新预览。');
      checkRemotes();
      if (remoteMain(selected.github) !== tips.github || remoteMain(selected.cnb) !== tips.cnb) {
        throw new Error('远端 main 已变化，请重新预览。');
      }
      checkRemotes();
      const { name } = selected[target];
      // 只推已确认的提交到指定 main，不继承镜像、follow-tags 或子模块推送行为。
      git(['-c', `remote.${name}.mirror=false`, 'push', '--no-follow-tags', '--recurse-submodules=no', '--', name, `${tip}:${MAIN}`], `推送 ${name}/main（检查权限、分支保护或并发更新）`);
      pushSucceeded = true;
    }
    checkRemotes();
    final = { local: commit(MAIN), github: remoteMain(selected.github), cnb: remoteMain(selected.cnb) };
    if (Object.values(final).some(sha => sha !== tip)) throw new Error('同步后核验不一致；请重新预览，不自动重试或回滚。');
    return { state: 'synced', ...plan, final };
  } catch (error) {
    return { state: 'blocked', ...plan, final, reason: error.message, localUpdated, pushSucceeded };
  }
}

function isMain() {
  try {
    // Node 默认解析模块所在的符号链接，argv 则保留调用者传入的路径。
    return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href;
  } catch {
    return false;
  }
}

if (isMain()) {
  try {
    const { values, positionals } = parseArgs({ options: { github: { type: 'string' }, cnb: { type: 'string' } }, allowPositionals: true });
    const [command = 'plan', approval, ...extra] = positionals;
    if (extra.length || !((command === 'plan' && approval === undefined) || (command === 'apply' && approval))) throw new Error('参数无效');
    const result = syncMain(process.cwd(), { approval, selection: values });
    console.log(JSON.stringify(result, null, 2));
    if (result.state === 'blocked') process.exitCode = 1;
  } catch {
    console.error('用法：repo-sync.mjs plan | apply <approval> [--github <remote>] [--cnb <remote>]');
    process.exitCode = 2;
  }
}
