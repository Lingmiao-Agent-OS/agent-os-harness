import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {reviewRepositoryId,reviewRunnerPolicyErrors,inspectReviewRunner,manageReviewRunner,probeReviewRunner} from '../../plugins/lingmiao-ai-bridge/providers/ocr/cnb-runner/review-runner-setup.mjs';
import {manageComponent} from '../../plugins/lingmiao-ai-bridge/scripts/lib/components.mjs';
const plugin=path.resolve(import.meta.dirname,'../../plugins/lingmiao-ai-bridge');
const runner={repo:'org/private-runner',commit:'a'.repeat(40),image:'docker.cnb.cool/org/private-runner/ocr@sha256:'+'b'.repeat(64)};
const repo='github.com/org/project',policy=()=>({contract:'aib-review-runner-policy/v1',enabled:true,runner:{...runner},projects:{[repo]:{enabled:true,model:'review-model',protocol:'openai',modelEndpoint:'https://gateway.example.invalid/v1',maxTokensBudget:10000,maxConcurrency:2,maxWallTimeMs:120000}}});
function fixture(t){
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'aib-review-setup-'));t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
 const root=path.join(base,'project'),dataDir=path.join(base,'private');fs.mkdirSync(root);fs.mkdirSync(dataDir);
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^GIT_|^AIB_REVIEW_RUNNER_POLICY$|^CNB_TOKEN$/.test(k)));
 const git=(...args)=>{const r=spawnSync('git',['-C',root,...args],{env,encoding:'utf8'});assert.equal(r.status,0,r.stderr);};
 git('init');git('remote','add','origin','git@github.com:org/project.git');
 const context={root,dataDir,pluginRoot:plugin},file=path.join(dataDir,'providers','review-runner','host-policy.json');
 const put=(value)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(value),{mode:0o600});};
 return {context,env,file,put,base};
}
test('runner discovery rejects credential-bearing remotes and invalid policy fields',()=>{
 assert.equal(reviewRepositoryId('git@github.com:org/project.git'),repo);
 assert.equal(reviewRepositoryId('https://cnb.cool/group/sub/project.git'),'cnb.cool/group/sub/project');
 assert.equal(reviewRepositoryId('https://token@github.com/org/project.git'),null);
 assert.equal(reviewRepositoryId('https://github.com/org/../project'),null);
 assert.deepEqual(reviewRunnerPolicyErrors(policy()),[]);
 const p=policy();p.projects[repo].apiKey='do-not-print';
 assert.ok(reviewRunnerPolicyErrors(p).length);
 const q=policy();q.runner.image='docker.cnb.cool/another/repo/ocr@sha256:'+'b'.repeat(64);assert.ok(reviewRunnerPolicyErrors(q).length);
});
test('optional runner setup is read-only even after confirmation, and never creates a remote job',async t=>{
 const f=fixture(t),cnbCli={ok:true};
 const a=await inspectReviewRunner({...f,cnbCli,fetcher:()=>{throw Error('network forbidden');}});
 assert.equal(a.status,'NOT_RUN');assert.equal(a.needsSetup,false);
 const b=await manageReviewRunner({...f,cnbCli,operation:'install',confirm:true});
 assert.equal(b.status,'planned');assert.equal(b.handoff,'agent-setup');assert.equal(b.executed,false);
 assert.equal(b.plan.requiresScopedApproval,true);assert.equal(b.plan.steps.some(x=>x.id==='smoke'),true);assert.equal(fs.existsSync(f.file),false);
 const c=await manageComponent({context:f.context,component:'review-runner',operation:'install',confirm:false,env:{...f.env,AIB_CNB_CLI:path.join(f.base,'no-cli')},manifest:{}});
 assert.equal(c.status,'planned');assert.equal(c.executed,false);
 const d=await manageReviewRunner({...f,cnbCli,operation:'remove',confirm:true});assert.equal(d.status,'BLOCKED');
});
test('valid private host policy remains NOT_RUN; project mismatch, embedded secrets and symlinks block',async t=>{
 const f=fixture(t),cnbCli={ok:true};f.put(policy());
 const a=await inspectReviewRunner({...f,cnbCli});assert.equal(a.configurationReady,true);assert.equal(a.status,'NOT_RUN');assert.equal(a.remoteExecution,'NOT_RUN');
 const b=await inspectReviewRunner({...f,cnbCli:{ok:false}});assert.equal(b.status,'BLOCKED');
 const p=policy();p.projects[repo].enabled=false;f.put(p);assert.equal((await inspectReviewRunner({...f,cnbCli})).status,'BLOCKED');
 const q=policy();q.projects[repo].token='secret-marker-123';f.put(q);
 const invalid=await inspectReviewRunner({...f,cnbCli});assert.equal(invalid.status,'BLOCKED');assert.doesNotMatch(JSON.stringify(invalid),/secret-marker-123/);
 if(process.platform!=='win32'){
  fs.unlinkSync(f.file);const target=path.join(f.base,'target.json');fs.writeFileSync(target,JSON.stringify(policy()),{mode:0o600});fs.symlinkSync(target,f.file);
  assert.equal((await inspectReviewRunner({...f,cnbCli})).status,'BLOCKED');
 }
});
test('explicit CNB health probe only reads fixed private repo and main, never assumes access or smoke',async()=>{
 const observed=[];const env={CNB_TOKEN:'fixture-private-key'};
 const info={private:true,visibility:'private',default_branch:'main',html_url:'https://cnb.cool/org/private-runner'};
 const fetcher=async(url,options)=>{observed.push({url,method:options.method,redirect:options.redirect});assert.equal(options.headers.Authorization,'Bearer fixture-private-key');return new Response(JSON.stringify(url.endsWith('/main')?{name:'main',commit:{sha:runner.commit}}:info),{status:200});};
 const a=await probeReviewRunner(runner,{env,fetcher});assert.equal(a.status,'PASS');assert.equal(a.remoteExecution,'NOT_RUN');assert.equal(observed.length,2);assert.ok(observed.every(x=>x.method==='GET'&&x.redirect==='error'&&x.url.startsWith('https://api.cnb.cool/')));
 const b=await probeReviewRunner(runner,{env,fetcher:async()=>new Response('permission denied secret-marker',{status:403})});assert.equal(b.status,'BLOCKED');assert.doesNotMatch(JSON.stringify(b),/secret-marker/);
 const c=await probeReviewRunner(runner,{env,fetcher:async(url)=>new Response(JSON.stringify(url.endsWith('/main')?{name:'main',commit:{sha:'c'.repeat(40)}}:info),{status:200})});assert.equal(c.status,'BLOCKED');
 assert.equal((await probeReviewRunner(runner,{env:{},fetcher})).status,'NOT_RUN');
});
