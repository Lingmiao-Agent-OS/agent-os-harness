import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { projectGitEnvironment } from './project-storage.mjs';
import { contractDigest } from './contract-digest.mjs';

const MAX = 4 * 1024 * 1024;
const sha = x => typeof x === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(x);
const sorted = xs => [...new Set(xs)].sort();

export function gitBytes(root, args) {
  const out = spawnSync('git',['-C',root,...args],{env:projectGitEnvironment(),shell:false,windowsHide:true,
    timeout:10000,maxBuffer:MAX,stdio:['ignore','pipe','ignore']});
  if (out.error || out.status !== 0 || !Buffer.isBuffer(out.stdout)) throw new Error('GIT_SCOPE_UNAVAILABLE');
  return out.stdout;
}
export const gitText = (root,args) => gitBytes(root,args).toString('utf8');
export const paths = b => b.toString('utf8').split('\0').filter(Boolean);
export function projectIdentity(root) {
  const real = fs.realpathSync(root);
  const top = fs.realpathSync(gitText(real,['rev-parse','--show-toplevel']).trimEnd());
  const gitDir = fs.realpathSync(path.resolve(real,gitText(real,['rev-parse','--absolute-git-dir']).trimEnd()));
  const head = gitText(real,['rev-parse','--verify','HEAD']).trim();
  if (!sha(head)) throw new Error('GIT_SCOPE_UNAVAILABLE');
  return {root:real,top,worktreeId:contractDigest({root:real,top,gitDir}),head};
}
// NUL-separated Git paths include both sides of rename via --no-renames.
export function worktreeChanges(root) {
  return sorted([
    ...paths(gitBytes(root,['diff','--no-ext-diff','--no-textconv','--no-renames','--relative','--name-only','-z','HEAD','--','.'])),
    ...paths(gitBytes(root,['diff','--cached','--no-ext-diff','--no-textconv','--no-renames','--relative','--name-only','-z','HEAD','--','.'])),
    ...paths(gitBytes(root,['ls-files','--others','--exclude-standard','-z','--','.']))
  ]);
}
