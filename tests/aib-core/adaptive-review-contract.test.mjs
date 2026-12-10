import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { contractDigest, observeReviewRange, makeReviewTuple, freezeVerifyHandoff, verifyHandoffErrors, reviewBindingErrors, reviewTupleErrors, reviewAxes, reviewRelationErrors } from '../../plugins/lingmiao-ai-bridge/contracts/review/review-contract.mjs';
import { validateReviewRecord } from '../../plugins/lingmiao-ai-bridge/contracts/review/validate-review.mjs';
const sha = c => c.repeat(40);
const hash = c => c.repeat(64);
const candidate = sha('b'), base = sha('a');
const evidence = [{evidenceId:'E1',sourceRevision:candidate,status:'PASS',acceptanceRefs:['AC-1']}];
function index() {
  return {evidence:structuredClone(evidence),verificationHandoff:{contract:'verify-handoff/v1',runId:'V1',repositoryId:'github.com/example/repo',baseSha:base,candidateSha:candidate,mergeBaseSha:base,diffDigest:hash('d'),profile:'targeted',contracts:{featureSpecDigest:hash('e')},policyDigest:hash('f'),environmentDigest:hash('1'),baseline:null,evidenceDigest:contractDigest(evidence),acceptanceMatrix:[{id:'AC-1',required:true,acceptanceRefs:['AC-1'],evidenceIds:['E1']}]}};
}
function record(profile='lightweight') {
  const requiredAxes = profile === 'adversarial' ? ['standards','contract','gate-integrity','security','testing','docs','adversarial'] : ['standards','contract','gate-integrity'];
  const reviewTuple = makeReviewTuple(index(),{profile,riskReason:'bounded change',rulesetDigest:hash('2'),policyDigest:hash('3'),requiredAxes,omittedAxes:Object.fromEntries(reviewAxes.filter(a=>!requiredAxes.includes(a)).map(a=>[a,'not affected']))});
  return {contract:'dev-review/v1',reviewId:'R1',scope:{mode:'range',base,head:candidate},sourceRevision:candidate,provider:{kind:'host',mode:'native'},rulesetVersion:'1',featureSpecDigest:hash('e'),reviewableFiles:1,reviewedFiles:1,skippedFiles:[],fileCoverage:[{path:'a.js',status:'reviewed'}],excludedFiles:[],findings:[],disposition:'accepted',reviewRelation:{kind:'initial'},result:'PASS',next:'dev-ship',reviewTuple,reviewers:[{id:'r1',provider:'host',executor:'local',independence:'fresh-context',tupleDigest:contractDigest(reviewTuple),status:'COMPLETE',paths:['a.js'],axes:requiredAxes,claimIds:[],evidence:['review-summary.md']}],claimDecisions:[]};
}
test('enhanced Verify handoff binds candidate, matrix and exact evidence',()=>{
  const i=index(), r=record();
  assert.deepEqual(verifyHandoffErrors(i,{candidate}),[]);
  assert.deepEqual(reviewBindingErrors(r,i,{candidate}),[]);
  assert.equal(validateReviewRecord(r,{candidate,candidateFiles:['a.js']}).status,'PASS');
  i.evidence[0].acceptanceRefs=[];
  assert.ok(reviewBindingErrors(r,i,{candidate}).length);
  const j=index();j.verificationHandoff.policyDigest=hash('9');
  assert.ok(reviewBindingErrors(r,j,{candidate}).length);
  assert.ok(reviewBindingErrors(r,undefined).length);
  assert.ok(reviewBindingErrors({...r,reviewTuple:undefined},index()).length);
});
test('last-commit review, incomplete axes, unresolved claims and fake independence cannot pass',()=>{
  let r=record();r.scope.base=sha('c');
  assert.ok(reviewTupleErrors(r).length);
  r=record();r.reviewers[0].status='PARTIAL';r.reviewers[0].reason='timeout';
  assert.ok(reviewTupleErrors(r).length);
  r=record();r.reviewers[0].claimIds=['claim1'];
  assert.ok(reviewTupleErrors(r).length);
  r.claimDecisions=[{reviewerId:'r1',claimId:'claim1',disposition:'rejected',reason:'branch unreachable',evidence:['a.js:1']}];
  assert.deepEqual(reviewTupleErrors(r),[]);
  r=record('adversarial');r.reviewers[0].independence='self';
  assert.ok(reviewTupleErrors(r).length);
});
test('changed base, policy, contract or profile cannot reuse enhanced incremental history',()=>{
  const r=record(), prior=structuredClone(r);
  r.reviewTuple.rulesetDigest=hash('9');
  assert.ok(reviewRelationErrors(r,prior).length);
  assert.ok(reviewRelationErrors(r,{...prior,reviewTuple:undefined}).length);
});
test('freeze uses actual Git object range and detects stale fingerprint',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'aib-review-range-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const git=(...args)=>{const r=spawnSync('git',['-C',root,...args],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim();};
  git('init');git('config','user.name','Test');git('config','user.email','test@example.invalid');
  fs.writeFileSync(path.join(root,'a.js'),'old\n');git('add','a.js');git('commit','-m','base');const b=git('rev-parse','HEAD');
  fs.writeFileSync(path.join(root,'a.js'),'new\n');git('add','a.js');git('commit','-m','candidate');const c=git('rev-parse','HEAD');
  const i=index();i.evidence[0].sourceRevision=c;
  const f=freezeVerifyHandoff(i,{root,baseSha:b,candidateSha:c});
  assert.equal(f.verificationHandoff.diffDigest,observeReviewRange(root,b,c).diffDigest);
  assert.deepEqual(verifyHandoffErrors(f,{root,candidate:c}),[]);
  f.verificationHandoff.diffDigest=hash('0');
  assert.ok(verifyHandoffErrors(f,{root,candidate:c}).length);
});
