import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncMain } from '../../plugins/lingmiao-ai-bridge/skills/repo-sync/repo-sync.mjs';

const script = fileURLToPath(new URL('../../plugins/lingmiao-ai-bridge/skills/repo-sync/repo-sync.mjs', import.meta.url));

test('repo-sync only delegates an API merge when the approved GitHub head is locked', () => {
  const instructions = readFileSync(path.join(path.dirname(script), 'SKILL.md'), 'utf8');
  const cnb = instructions.split('\n').find(line => line.startsWith('- CNB：'));
  assert.match(cnb ?? '', /只读.*不代合并/);
  assert.doesNotMatch(instructions, /\bcnb\s+pulls\s+merge-pull\b/);
  assert.match(instructions, /--method PUT[^\n]*\/merge[^\n]* -f sha="\$PR_HEAD"/);
});

function fixture(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'aib repo sync-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const local = path.join(root, 'local');
  const env = {
    ...process.env,
    GIT_CONFIG_GLOBAL: path.join(root, 'no-global-config'),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_COUNT: '0',
    GIT_AUTHOR_NAME: 'Repo Sync Test', GIT_COMMITTER_NAME: 'Repo Sync Test',
    GIT_AUTHOR_EMAIL: 'test@example.invalid', GIT_COMMITTER_EMAIL: 'test@example.invalid',
  };
  const exec = (cwd, args) => spawnSync('git', args, { cwd, env, encoding: 'utf8' });
  const git = (cwd, ...args) => {
    const result = exec(cwd, args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
  const head = (cwd = local) => git(cwd, 'rev-parse', 'refs/heads/main');
  const commit = (cwd, contents, file = 'file.txt') => {
    writeFileSync(path.join(cwd, file), `${contents}\n`);
    git(cwd, 'add', file);
    git(cwd, 'commit', '-m', contents);
    return head(cwd);
  };
  git(root, 'init', '-b', 'main', local);
  const base = commit(local, 'base');
  const urls = {};
  const addRemote = (name, fetch, push = fetch) => {
    const bare = path.join(root, `remote-${Object.keys(urls).length}.git`);
    git(root, 'init', '--bare', '-b', 'main', bare);
    git(local, 'remote', 'add', name, bare);
    git(local, 'push', name, 'main');
    urls[name] = { fetch, push };
    return bare;
  };
  const names = { github: 'public-mirror', cnb: 'team/cnb-mirror', deploy: 'deploy' };
  const remotes = {
    github: addRemote(names.github, 'ssh://git@github.com/ExampleOrg/public-repo.git', 'https://github.com/exampleorg/public-repo'),
    cnb: addRemote(names.cnb, 'git@cnb.cool:example.org/Dev/other-repo.git', 'https://cnb.cool/example.org/Dev/other-repo.git/'),
    deploy: addRemote(names.deploy, 'https://cnb.cool/example.org/production/other-repo.git'),
  };
  const executed = [];
  const sync = (approval, selection) => syncMain(local, {
    approval, selection,
    execGit(cwd, args) {
      executed.push(args);
      // 替换 URL 探测，fetch / merge / push 仍使用真实 Git 和本地裸仓库。
      if (args[0] === 'remote' && args[1] === 'get-url') {
        const url = urls[args.at(-1)]?.[args.includes('--push') ? 'push' : 'fetch'];
        if (url !== undefined) return { status: 0, stdout: `${url}\n` };
      }
      return exec(cwd, args);
    },
  });
  let clones = 0;
  const advance = (remote, text, file) => {
    const clone = path.join(root, `clone-${clones++}`);
    git(root, 'clone', remotes[remote], clone);
    const sha = commit(clone, text, file);
    git(clone, 'push', 'origin', 'main');
    return sha;
  };
  return { base, local, remotes, names, urls, addRemote, advance, head, commit, git, env, sync, executed };
}

for (const [source, target] of [['github', 'cnb'], ['cnb', 'github']]) {
  test(`preview and approved fast-forward with discovered remotes: ${source} → local main → ${target}`, t => {
    const { base, local, remotes, names, advance, head, git, sync, executed } = fixture(t);
    const tip = advance(source, 'incoming');
    const plan = sync();
    assert.equal(plan.state, 'sync', plan.reason);
    assert.deepEqual(plan.remotes, {
      github: { name: names.github, host: 'github.com', repo: 'ExampleOrg/public-repo' },
      cnb: { name: names.cnb, host: 'cnb.cool', repo: 'example.org/Dev/other-repo' },
    });
    assert.equal(plan.source, source);
    assert.equal(plan.target, target);
    assert.equal(plan.tip, tip);
    assert.equal(head(), base);
    assert.equal(head(remotes[target]), base);
    git(local, 'config', `remote.${names[target]}.mirror`, 'true');
    git(local, 'config', 'push.followTags', 'true');
    git(local, 'tag', '-a', 'local-only-tag', tip, '-m', 'do not publish');
    const result = sync(plan.approval);
    assert.equal(result.state, 'synced', result.reason);
    assert.deepEqual(result.final, { local: tip, github: tip, cnb: tip });
    assert.equal(head(remotes.deploy), base);
    assert.equal(executed.some(args => args.includes(names.deploy)), false);
    assert.equal(git(remotes[target], 'tag', '--list'), '');
    assert.equal(sync().state, 'aligned');
  });
}

test('equal remote heads can advance only the local branch', t => {
  const { local, remotes, advance, git, sync, executed } = fixture(t);
  const tip = advance('github', 'incoming');
  git(remotes.cnb, 'fetch', remotes.github, 'refs/heads/main:refs/heads/main');
  const plan = sync();
  assert.equal(plan.target, null);
  assert.equal(plan.tip, tip);
  assert.equal(sync(plan.approval).state, 'synced');
  assert.equal(git(local, 'rev-parse', 'HEAD'), tip);
  assert.equal(executed.some(args => args.includes('push') && args[0] !== 'remote'), false);
});

test('diverged remote tips and local-only commits never yield an approval', t => {
  const first = fixture(t);
  first.advance('github', 'github-only');
  first.advance('cnb', 'cnb-only');
  assert.match(first.sync().reason, /分叉/);
  assert.equal(first.head(), first.base);
  const second = fixture(t);
  const localOnly = second.commit(second.local, 'local-only');
  assert.match(second.sync().reason, /本地独有提交/);
  assert.equal(second.head(), localOnly);
  assert.equal(second.head(second.remotes.cnb), second.base);
});

test('a new source commit invalidates the approved snapshot before any update', t => {
  const { base, remotes, advance, head, sync } = fixture(t);
  advance('github', 'first');
  const plan = sync();
  advance('github', 'second');
  const result = sync(plan.approval);
  assert.equal(result.state, 'blocked');
  assert.match(result.reason, /重新预览/);
  assert.equal(head(), base);
  assert.equal(head(remotes.cnb), base);
});

test('different fetch and push repositories are rejected before any fetch or push', t => {
  const { urls, names, sync, executed } = fixture(t);
  urls[names.cnb].push = 'https://cnb.cool/example.org/production/other-repo.git';
  const result = sync();
  assert.equal(result.state, 'blocked');
  assert.match(JSON.stringify(result.ignored), /fetch.*push.*不同/);
  assert.equal(executed.some(args => args[0] === 'fetch' || args.includes('--no-follow-tags')), false);
});

test('ambiguous remotes require a choice and only the selected pair is fetched or updated', t => {
  const { addRemote, base, names, advance, head, sync, executed } = fixture(t);
  const alternate = addRemote('another-cnb', 'https://cnb.cool/alternate/project.git');
  const result = sync();
  assert.equal(result.state, 'choose');
  assert.deepEqual(result.candidates.cnb.map(candidate => candidate.name), ['another-cnb', names.cnb]);
  assert.equal(executed.some(args => args[0] === 'fetch'), false);
  assert.equal(sync(undefined, { cnb: names.deploy }).state, 'blocked');
  assert.equal(sync(undefined, { github: names.cnb }).state, 'blocked');
  const tip = advance('github', 'new change');
  const plan = sync(undefined, { cnb: names.cnb });
  assert.equal(plan.tip, tip);
  assert.equal(sync(plan.approval, { cnb: names.cnb }).state, 'synced');
  assert.equal(head(alternate), base);
  assert.equal(executed.some(args => args[0] === 'fetch' && args.includes('another-cnb')), false);
});

test('approval binds the selected repositories even if all commit hashes match', t => {
  const { urls, names, advance, head, base, remotes, sync } = fixture(t);
  advance('github', 'incoming');
  const plan = sync();
  urls[names.cnb] = { fetch: 'https://cnb.cool/another/repo.git', push: 'git@cnb.cool:another/repo.git' };
  const actual = sync(plan.approval);
  assert.equal(actual.state, 'blocked');
  assert.match(actual.reason, /重新预览/);
  assert.equal(head(), base);
  assert.equal(head(remotes.cnb), base);
});

test('credential URLs, lookalike hosts and multiple push URLs are never selected or printed', t => {
  const { names, urls, sync, executed } = fixture(t);
  urls[names.github].fetch = 'https://x:secret-fixture@github.com/ExampleOrg/public-repo.git';
  urls[names.cnb].push += '\nhttps://cnb.cool/another/repo.git';
  const result = sync();
  assert.doesNotMatch(JSON.stringify(result), /secret-fixture/);
  assert.equal(result.state, 'blocked');
  assert.deepEqual(result.candidates, { github: [], cnb: [] });
  urls[names.github].fetch = 'https://github.com.evil.example/ExampleOrg/public-repo.git';
  assert.deepEqual(sync().candidates.github, []);
  assert.equal(executed.some(args => args[0] === 'fetch'), false);
});

test('fast-forward does not overwrite an ignored local file', t => {
  const { base, local, remotes, advance, head, sync } = fixture(t);
  const file = path.join(local, 'local.env');
  appendFileSync(path.join(local, '.git/info/exclude'), '\n/local.env\n');
  writeFileSync(file, 'preserve me\n');
  advance('github', 'incoming tracked file', 'local.env');
  const plan = sync();
  assert.equal(plan.state, 'sync');
  assert.equal(sync(plan.approval).state, 'blocked');
  assert.equal(readFileSync(file, 'utf8'), 'preserve me\n');
  assert.equal(head(), base);
  assert.equal(head(remotes.cnb), base);
});

test('dirty worktrees and non-main branches are blocked before fetching', t => {
  const { local, git, sync, executed } = fixture(t);
  git(local, 'switch', '-c', 'work');
  assert.match(sync().reason, /本地 main/);
  git(local, 'switch', 'main');
  writeFileSync(path.join(local, 'untracked.txt'), 'preserve this file');
  assert.match(sync().reason, /工作区不干净/);
  assert.equal(executed.some(args => args[0] === 'fetch'), false);
});

test('installed CLI resolves a linked cache directory and discovers the calling checkout', t => {
  const { local, names, git, env } = fixture(t);
  git(local, 'remote', 'set-url', names.github, 'https://github.com/ExampleOrg/public-repo.git');
  git(local, 'remote', 'set-url', names.cnb, 'https://cnb.cool/example.org/Dev/other-repo.git');
  const installedDir = path.join(path.dirname(local), 'installed aib', 'skills', 'repo-sync');
  mkdirSync(installedDir, { recursive: true });
  copyFileSync(script, path.join(installedDir, 'repo-sync.mjs'));
  const linkedDir = path.join(path.dirname(local), 'linked cache');
  symlinkSync(installedDir, linkedDir, 'junction');
  const installed = path.join(linkedDir, 'repo-sync.mjs');
  const subdir = path.join(local, 'app');
  mkdirSync(subdir);
  writeFileSync(path.join(subdir, 'dirty.txt'), 'keep this checkout dirty to avoid network');
  const result = spawnSync(process.execPath, [installed, 'plan', '--github', names.github], { cwd: subdir, env, encoding: 'utf8' });
  assert.equal(result.status, 1, result.stderr);
  const plan = JSON.parse(result.stdout);
  assert.equal(plan.remotes.github.name, names.github);
  assert.equal(plan.remotes.cnb.repo, 'example.org/Dev/other-repo');
  assert.match(plan.reason, /工作区不干净/);
});
