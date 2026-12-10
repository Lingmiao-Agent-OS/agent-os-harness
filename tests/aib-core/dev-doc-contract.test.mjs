import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {snapshotContext,inspectContext,worktreeChanges,candidateDocInventory,candidateDocDigest,docAuditErrors,docAuditEvidenceErrors,docCategories}
  from '../../plugins/lingmiao-ai-bridge/contracts/documents/doc-contract.mjs';
import {candidateDigest,contractDigest} from '../../plugins/lingmiao-ai-bridge/contracts/delivery/delivery-contract.mjs';
import {manageGraphify} from '../../plugins/lingmiao-ai-bridge/providers/graphify/graphify.mjs';
import {parseOptions} from '../../plugins/lingmiao-ai-bridge/scripts/doctor.mjs';
function git(root,...args) {
  const v=spawnSync('git',['-C',root,...args],{encoding:'utf8',env:{...process.env,GIT_AUTHOR_NAME:'Fixture',GIT_AUTHOR_EMAIL:'fixture@example.test',GIT_COMMITTER_NAME:'Fixture',GIT_COMMITTER_EMAIL:'fixture@example.test'}});
  assert.equal(v.status,0,v.stderr);
  return v.stdout.trim();
}
function fixture(t) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'aib-doc-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const root=path.join(dir,'repo');fs.mkdirSync(root);
  git(root,'init','-b','main');
  for(const [name,value] of Object.entries({'docs/project-context.md':'Context\n','docs/api.md':'API v1\n','README.md':'Read me\n','src/a/x.js':'export const x=1;\n','src/b/y.js':'export const y=2;\n','.gitignore':'.aib-runtime/\n'})) {
    const file=path.join(root,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,value);
  }
  git(root,'add','.');git(root,'commit','-m','initial');
  const request={contextRef:'pc-fixture',contextPath:'docs/project-context.md',implementationState:'brownfield',knowledgeState:'known',
    sourceRefs:[{path:'docs/project-context.md',kind:'core',scope:'core'},{path:'src/a/x.js',kind:'module',scope:'a'},{path:'src/b/y.js',kind:'module',scope:'b'}],
    watchScopes:[{path:'src/a',scope:'a'},{path:'src/b',scope:'b'}]};
  return {dir,root,request,head:git(root,'rev-parse','HEAD')};
}
test('context reuses unchanged sources and refreshes only affected scopes',t=>{
  const f=fixture(t), pack=snapshotContext(f.root,f.request);
  assert.deepEqual(inspectContext(f.root,pack,{scopes:['a']}).selectedRefs,['docs/project-context.md','src/a/x.js']);
  fs.writeFileSync(path.join(f.root,'unrelated.md'),'Unrelated');
  git(f.root,'add','unrelated.md');git(f.root,'commit','-m','unrelated');
  assert.equal(inspectContext(f.root,pack).status,'current');
  fs.writeFileSync(path.join(f.root,'src/a/x.js'),'export const x=3;\n');
  const changed=inspectContext(f.root,pack,{scopes:['a','b']});
  assert.equal(changed.status,'partial_stale');assert.deepEqual(changed.refreshScopes,['a']);
  assert.deepEqual(changed.selectedRefs,['docs/project-context.md','src/b/y.js']);
  fs.writeFileSync(path.join(f.root,'docs/project-context.md'),'Changed core');
  assert.equal(inspectContext(f.root,pack).status,'stale');
});
test('context detects staged/new/deleted files and worktree isolation',t=>{
  const f=fixture(t), pack=snapshotContext(f.root,f.request);
  fs.writeFileSync(path.join(f.root,'src/a/x.js'),'staged change');
  git(f.root,'add','src/a/x.js');fs.writeFileSync(path.join(f.root,'src/a/x.js'),'export const x=1;\n');
  fs.writeFileSync(path.join(f.root,'src/b/new.js'),'new');
  assert.deepEqual(worktreeChanges(f.root),['src/a/x.js','src/b/new.js']);
  assert.deepEqual(inspectContext(f.root,pack).refreshScopes,['a','b']);
  const refreshed=snapshotContext(f.root,f.request);
  git(f.root,'add','src/a/x.js'); // staged bytes change without changing disk bytes
  assert.equal(inspectContext(f.root,refreshed).status,'partial_stale');
  fs.unlinkSync(path.join(f.root,'src/b/y.js'));
  assert.ok(inspectContext(f.root,pack).changedPaths.includes('src/b/y.js'));
  const other=path.join(f.dir,'worktree');
  git(f.root,'worktree','add','-b','other',other);
  assert.equal(inspectContext(other,pack).reason,'WORKTREE_MISMATCH');
  assert.equal(inspectContext(f.root,{contractVersion:'dev-doc/v1'}).status,'unknown');
  assert.throws(()=>snapshotContext(f.root,{...f.request,sourceRefs:[{path:'../secret',kind:'core',scope:'core'}]}));
});
test('candidate audit covers all categories and rejects stale or incomplete proof',t=>{
  const f=fixture(t);
  fs.writeFileSync(path.join(f.root,'docs/api.md'),'API v2\n');fs.writeFileSync(path.join(f.root,'README.md'),'New API usage\n');
  git(f.root,'add','.');git(f.root,'commit','-m','api and docs');
  const candidate={baseSha:f.head,mergeBaseSha:f.head,candidateSha:git(f.root,'rev-parse','HEAD'),diffDigest:'a'.repeat(64)};
  candidate.candidateId=candidateDigest(candidate);
  const inventory=candidateDocInventory(f.root,candidate);
  const reviewed=['README.md','docs/api.md'].map(p=>({path:p,digest:candidateDocDigest(f.root,candidate,p)}));
  const impacts=docCategories.map(category=>({category,disposition:['api','readme'].includes(category)?'required':'none',reason:'fixture checked scope',owner:'owner',
    status:['api','readme'].includes(category)?'PASS':'SKIPPED',paths:category==='api'?['docs/api.md']:category==='readme'?['README.md']:[],
    evidenceRefs:['api','readme'].includes(category)?['e-doc']:[]}));
  const audit={contractVersion:'dev-doc/v2',candidateId:candidate.candidateId,baseSha:candidate.baseSha,candidateSha:candidate.candidateSha,
    diffDigest:candidate.diffDigest,...inventory,contextRef:'pc-fixture',depth:'standard',reason:'candidate audited',status:'PASS',reviewed,impacts,findings:[]};
  assert.deepEqual(docAuditErrors(audit,candidate,{root:f.root,primary:'api'}),[]);
  const evidence={evidenceId:'e-doc',sourceRevision:candidate.candidateSha,status:'PASS',docCoverage:{categories:['api','readme'],paths:['docs/api.md','README.md']}};
  assert.deepEqual(docAuditEvidenceErrors(audit,[evidence],candidate.candidateSha),[]);
  assert.match(docAuditEvidenceErrors(audit,[{...evidence,docCoverage:{categories:['api'],paths:['docs/api.md']}}],candidate.candidateSha).join(' '),/unrelated/);
  assert.match(docAuditEvidenceErrors(audit,[{...evidence,sourceRevision:f.head}],candidate.candidateSha).join(' '),/stale/);
  assert.match(docAuditErrors({...audit,candidateSha:f.head},candidate,{root:f.root}).join(' '),/identity mismatch/);
  const omitted=['README.md'];
  assert.match(docAuditErrors({...audit,changedPaths:omitted,inventoryDigest:contractDigest(omitted)},candidate,{root:f.root}).join(' '),/actual candidate Git changes/);
  assert.match(docAuditErrors({...audit,reviewed:[{...reviewed[0],digest:'b'.repeat(64)},reviewed[1]]},candidate,{root:f.root}).join(' '),/digest mismatch/);
  assert.match(docAuditErrors({...audit,impacts:impacts.slice(1)},candidate).join(' '),/all documentation categories/);
  assert.match(docAuditErrors({...audit,findings:[{severity:'blocking',reason:'ADR conflict',owner:'architecture',state:'open'}]},candidate).join(' '),/blocking documentation drift/);
  fs.writeFileSync(path.join(f.root,'docs/api.md'),'dirty later');
  assert.deepEqual(docAuditErrors(audit,candidate,{root:f.root,primary:'api'}),[]); // candidate bytes, not worktree
  assert.throws(()=>candidateDocDigest(f.root,candidate,'../secret'));
});
test('Graphify is optional, version-bound and explicit local-only analysis',{skip:process.platform==='win32'},t=>{
  const f=fixture(t), bin=path.join(f.dir,'bin');fs.mkdirSync(bin);
  const env={...process.env,PATH:bin+path.delimiter+process.env.PATH};
  const executable=path.join(bin,'graphify');
  fs.writeFileSync(executable,'#!/bin/sh\nif [ "$1" = --version ]; then echo "graphify 0.9.114"; exit 0; fi\n[ "$1" = extract ] && [ "$3" = --code-only ] && [ "$4" = --no-cluster ] && [ "$5" = --out ] || exit 1\nmkdir -p "$6/graphify-out"\nprintf \'{"nodes":[{"id":"fixture"}],"edges":[]}\' > "$6/graphify-out/graph.json"\n',{mode:0o755});
  const context={root:f.root};
  assert.equal(parseOptions(['--component=graphify','--analyze']).operation,'analyze');
  assert.throws(()=>parseOptions(['--component=ocr','--analyze']));
  assert.equal(manageGraphify({context,operation:'check',env}).status,'available');
  assert.equal(manageGraphify({context,operation:'analyze',env}).status,'planned');
  assert.equal(fs.existsSync(path.join(f.root,'.aib-runtime')),false);
  const run=manageGraphify({context,operation:'analyze',confirm:true,env});
  assert.equal(run.status,'PASS',run.reason);assert.equal(run.sourceCommit,f.head);assert.equal(run.semanticExtraction,'NOT_RUN');
  assert.ok(fs.existsSync(path.join(f.root,run.graphPath)));
  fs.writeFileSync(path.join(f.root,'README.md'),'dirty');
  assert.equal(manageGraphify({context,operation:'analyze',confirm:true,env}).reason,'GRAPHIFY_DIRTY_SOURCE');
  fs.writeFileSync(executable,'#!/bin/sh\necho "graphify 0.0.1"\n',{mode:0o755});
  assert.equal(manageGraphify({context,operation:'check',env}).status,'unavailable');
});
