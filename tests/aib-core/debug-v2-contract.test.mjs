import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {validateBugRecord} from '../../plugins/lingmiao-ai-bridge/contracts/bug/validate-bug-record.mjs';
import {candidateRegressionErrors, regressionDefinitionDigest, validateBugOrigin} from '../../plugins/lingmiao-ai-bridge/contracts/bug/debug-contract.mjs';
import {validateEvidenceRecord} from '../../plugins/lingmiao-ai-bridge/contracts/evidence/validate-evidence.mjs';
import {validateBugGitChain} from '../../plugins/lingmiao-ai-bridge/contracts/delivery/validate-delivery.mjs';
import {ciSnapshotDigest, contractDigest, verificationContractErrors, classifyVerificationRetry} from '../../plugins/lingmiao-ai-bridge/contracts/verification/verify-contract.mjs';
import {hashBytes} from '../../plugins/lingmiao-ai-bridge/contracts/review/review-contract.mjs';

const source = '1'.repeat(40), fix = '2'.repeat(40), candidate = '3'.repeat(40), digest = 'a'.repeat(64);
const at = n => '2026-11-21T00:' + String(n).padStart(2,'0') + ':00Z';
const definition = {scenarioId:'REG-1',testRef:'test/authorization.test.mjs',commandOrUrl:'node --test test/authorization.test.mjs',
  testDigest:digest,fixtureDigest:digest,expectationDigest:digest,resetDigest:digest};
const dd = regressionDefinitionDigest(definition);
function evidence(id, status, revision, roles, minute, extras={}) {
  return {evidenceId:id,kind:'test',commandOrUrl:definition.commandOrUrl,status,sourceRevision:revision,
    observedAt:at(minute),exitCode:status==='PASS'?0:1,artifacts:['test.log'],
    ...(status==='PASS'?{}:{reason:'observed original failing invariant'}),
    debug:{roles,scenarioId:definition.scenarioId,definitionDigest:dd,...(status==='FAIL'?{failureFingerprint:digest}:{})},...extras};
}
function fixture() {
  const red=evidence('red','FAIL',source,['original-failure','minimal-repro','red-regression','probe'],1);
  const green=evidence('green','PASS',fix,['green-regression','original-replay'],3);
  const optional=role=>evidence(role,'SKIPPED',fix,[role],3,{required:false,reason:'No applicable adjacent behavior or owned temporary state',artifacts:[],exitCode:null});
  return {contractVersion:'dev-debug/v2',statusAuthority:'Plane / Agent-OS',sourceCommit:source,createdAt:at(0),status:'PASS',
    bugRef:'BUG-1',category:'regression',severity:'medium',symptom:'invalid request persists a row',environment:{runtime:'Node 22'},
    reproductionEvidence:[red],minimalRepro:'same invalid request and empty fixture',
    hypotheses:[{id:'H1',cause:'validation after write',prediction:'invalid request creates row',state:'confirmed'}],
    probes:[{id:'P1',hypothesisId:'H1',variable:'validation order',prediction:'write precedes validation',evidenceIds:['red'],conclusion:'confirmed'}],
    rootCause:'validation follows persistence',fixCommit:fix,regressionEvidence:[green,optional('adjacent'),optional('cleanup')],remainingRisk:[],
    diagnosisProfile:'quick',profileReason:'clear assertion failure',repositoryId:'owner/repo',formalRef:{system:'Plane',id:'BUG-1'},
    candidateSha:candidate,originObservationRef:{kind:'evidence',evidenceId:'red'},confirmedHypothesisId:'H1',
    regressionPairs:[{mode:'test',definition:{...definition},redEvidenceId:'red',greenEvidenceId:'green'}],
    repairAttempts:[{attempt:1,id:'ATT-1',revision:fix,actor:'agent-A',hypothesisId:'H1',startedAt:at(2),finishedAt:at(4),outcome:'PASS',evidenceIds:['green']}],
    attemptEvidence:[],architectureReviews:[],candidateEvidenceRefs:['current'],resumeAction:null,failureOwnership:'introduced'};
}
const errors = b => validateBugRecord(b).errors.join(' ');
test('v2 repair rejects unrelated red and green evidence while accepting optional skips', () => {
  const b=fixture(), valid=validateBugRecord(b);
  assert.equal(valid.status,'PASS',valid.errors.join('\n'));
  assert.equal(valid.repairEvidenceComplete,true);
  assert.equal(valid.liveVerificationStatus,'NOT_RUN');
  for (const change of [
    b=>b.reproductionEvidence[0].status='PASS',
    b=>b.regressionEvidence[0].debug.definitionDigest='b'.repeat(64),
    b=>b.regressionEvidence[0].commandOrUrl='node --test other.test.mjs',
    b=>b.reproductionEvidence[0].debug.failureFingerprint=undefined,
    b=>b.probes[0].evidenceIds=['missing'],
    b=>b.confirmedHypothesisId='unconfirmed',
    b=>b.regressionEvidence[0].sourceRevision=source,
    b=>b.repairAttempts[0].evidenceIds=['missing'],
    b=>b.regressionEvidence.splice(1,1),
    b=>b.severity='critical'
  ]) { const b=fixture();change(b);assert.equal(validateBugRecord(b).status,'BLOCKED',JSON.stringify(b)); }
  b.regressionPairs[0].mode='replay';
  assert.match(errors(b),/regression pair/);
  Object.assign(b.regressionPairs[0],{reason:'No stable public automated seam',limit:'exact native command replay'});
  assert.equal(validateBugRecord(b).status,'PASS',errors(b));
});
test('diagnosis-only pending red and blocked repair are distinct from completed repair', () => {
  const b=fixture();
  b.status='BLOCKED';b.fixCommit=null;b.candidateSha=null;b.candidateEvidenceRefs=[];
  b.regressionEvidence=[];b.repairAttempts=[];b.regressionPairs[0].greenEvidenceId=null;b.resumeAction='await repair authorization';
  const result=validateBugRecord(b);
  assert.equal(result.status,'PASS',result.errors.join('\n'));
  assert.equal(result.repairEvidenceComplete,false);
  b.status='PASS';b.resumeAction=null;
  assert.equal(validateBugRecord(b).repairEvidenceComplete,false);
});
function failAttempt(b,n) {
  const revision=String(n+4).repeat(40),id='attempt-evidence-'+n;
  b.attemptEvidence.push(evidence(id,'FAIL',revision,['repair-attempt'],n*3+4));
  b.repairAttempts.push({attempt:n,id:'ATT-'+n,revision,actor:'agent-A',hypothesisId:'H1',
    startedAt:at(n*3+3),finishedAt:at(n*3+5),outcome:'FAIL',evidenceIds:[id]});
}
test('three failed repairs stop before another attempt without independent architecture review', () => {
  const b=fixture();
  b.status='BLOCKED';b.fixCommit=null;b.candidateSha=null;b.candidateEvidenceRefs=[];
  b.regressionEvidence=[];b.regressionPairs[0].greenEvidenceId=null;b.repairAttempts=[];
  b.resumeAction='architecture-review: investigate shared state';
  for(let n=1;n<=3;n++)failAttempt(b,n);
  assert.equal(validateBugRecord(b).status,'PASS',errors(b));
  b.resumeAction='repair again';assert.match(errors(b),/architecture-review/);
  failAttempt(b,4);
  assert.match(errors(b),/three failed repairs require independent architecture review/);
  b.architectureReviews=[{afterAttempt:3,reviewer:'agent-B',approvedBy:'maintainer',approvedAt:at(14),evidenceRef:'docs/reviews/architecture.md',evidenceDigest:digest,decision:'replan',plan:'isolate shared state'}];
  assert.equal(validateBugRecord(b).status,'PASS',errors(b));
  b.architectureReviews[0].reviewer='agent-A';assert.match(errors(b),/independent architecture review/);
});
function candidateIndex(b) {
  const current=evidence('current','PASS',b.candidateSha,['green-regression','original-replay'],5);
  return {evidence:[current],verificationHandoff:{candidateSha:b.candidateSha,repositoryId:b.repositoryId,profile:'regression'}};
}
test('candidate replay binds fresh evidence to later candidate and exact fix receipt may be reused', () => {
  const b=fixture(), index=candidateIndex(b);
  assert.deepEqual(candidateRegressionErrors(b,index,candidate),[]);
  index.evidence[0].sourceRevision=fix;assert.match(candidateRegressionErrors(b,index,candidate).join(' '),/current|fresh/);
  index.evidence[0].sourceRevision=candidate;index.evidence[0].observedAt=at(2);assert.match(candidateRegressionErrors(b,index,candidate).join(' '),/fresh/);
  index.evidence[0].observedAt=at(5);index.evidence[0].debug.definitionDigest='c'.repeat(64);assert.match(candidateRegressionErrors(b,index,candidate).join(' '),/same-scenario/);
  const same=fixture();same.candidateSha=fix;same.candidateEvidenceRefs=['green'];
  const i=candidateIndex(same);i.evidence=[structuredClone(same.regressionEvidence[0])];
  assert.deepEqual(candidateRegressionErrors(same,i,fix),[]);
  i.evidence[0].artifacts=['different.log'];assert.match(candidateRegressionErrors(same,i,fix).join(' '),/fresh/);
});
function observation(runId,minute,status) {
  const v={runId,observedAt:at(minute),headSha:source,baseRef:'main',status,requiredChecks:['unit'],
    checks:[{name:'unit',headSha:source,status:'completed',conclusion:status==='PASS'?'success':'failure'}]};
  return {...v,snapshotDigest:ciSnapshotDigest(v)};
}
function ciIndex(obs,status,extra={}) {
  const ci={contract:'verify-ci/v1',provider:'github',baseRef:'main',headSha:source,status,observations:obs,polls:obs.length,
    intervalMs:1000,firstObservedAt:obs[0].observedAt,lastObservedAt:obs.at(-1).observedAt,stopCondition:'bounded',
    ...(status==='PASS'?{}:{resumeAction:'inspect exact failed run'}),...extra};
  return {evidence:[],verificationHandoff:{contract:'verify-handoff/v1',candidateSha:source,repositoryId:'owner/repo',
    evidenceDigest:contractDigest([]),ciObservation:ci}};
}
test('Verify CI origin binds historical failed check rather than current candidate or unrelated run', () => {
  const o=observation('r1',1,'FAIL'),i=ciIndex([o],'FAIL');
  const b={sourceCommit:source,originObservationRef:{kind:'verify-ci',repositoryId:'owner/repo',provider:'github',
    baseRef:'main',candidateSha:source,runId:'r1',observedAt:o.observedAt,snapshotDigest:o.snapshotDigest,
    checkName:'unit',handoffDigest:contractDigest(i.verificationHandoff)}};
  assert.deepEqual(validateBugOrigin(b,i),[]);
  b.originObservationRef.runId='r2';assert.match(validateBugOrigin(b,i).join(' '),/failed check/);
  b.originObservationRef.runId='r1';i.verificationHandoff.ciObservation.resumeAction='rewritten';assert.match(validateBugOrigin(b,i).join(' '),/digest/);
  assert.match(validateBugOrigin(b,undefined).join(' '),/retained/);
});
test('CI observations reject copied timestamps, changed base, run identity drift and repeated automatic retry', () => {
  const first=observation('r1',1,'PASS'),second=observation('r1',2,'PASS');
  assert.deepEqual(verificationContractErrors(ciIndex([first,second],'PASS'),{candidate:source}),[]);
  assert.match(verificationContractErrors(ciIndex([first,first],'PASS'),{candidate:source}).join(' '),/order/);
  assert.match(verificationContractErrors(ciIndex([first,observation('r2',2,'PASS')],'PASS'),{candidate:source}).join(' '),/identical/);
  const changed={...second,baseRef:'other'};changed.snapshotDigest=ciSnapshotDigest(changed);
  assert.match(verificationContractErrors(ciIndex([first,changed],'PASS'),{candidate:source}).join(' '),/base/);
  const a=observation('r1',1,'FAIL'),b=observation('r2',2,'FAIL'),c=observation('r3',3,'FAIL');
  const retry=(from,to,attempt)=>({attempt,fromRunId:from.runId,fromObservedAt:from.observedAt,toRunId:to.runId,toObservedAt:to.observedAt,errorClass:'queue',automatic:true});
  assert.deepEqual(verificationContractErrors(ciIndex([a,b],'FAIL',{retryHistory:[retry(a,b,1)]}),{candidate:source}),[]);
  assert.match(verificationContractErrors(ciIndex([a,b,c],'FAIL',{retryHistory:[retry(a,b,1),retry(b,c,2)]}),{candidate:source}).join(' '),/retry history/);
  assert.equal(classifyVerificationRetry({status:'UNKNOWN',errorClass:'transient-provider'}).automatic,false);
  assert.equal(classifyVerificationRetry({status:'PENDING',errorClass:'queue'}).automatic,false);
});
test('specialized evidence rejects single-sample performance, unsafe production and weak flake claim', () => {
  const e=evidence('perf','PASS',fix,['green-regression'],4);
  e.debug.context={surface:'performance',workloadDigest:digest,environmentDigest:digest,baselineRevision:source,warmup:2,sampleCount:20,metric:'p95-ms',direction:'max',threshold:100,measured:80};
  assert.deepEqual(validateEvidenceRecord(e),[]);
  e.debug.context.sampleCount=1;assert.match(validateEvidenceRecord(e).join(' '),/performance/);
  e.debug.context={surface:'production',readOnly:false,service:'api',deploymentRevision:'rev',window:'1m',queryRef:'metric',redaction:'safe'};
  assert.match(validateEvidenceRecord(e).join(' '),/read-only/);
  e.debug.context.readOnly=true;assert.deepEqual(validateEvidenceRecord(e),[]);
  e.debug.context={surface:'intermittent',trials:1,failures:0,minimumTrials:100,maxFailureRate:.01};
  assert.match(validateEvidenceRecord(e).join(' '),/intermittent/);
  e.debug.context.trials=100;assert.deepEqual(validateEvidenceRecord(e),[]);
  const failedReplay=evidence('failed-replay','FAIL',fix,['original-replay'],4);
  assert.deepEqual(validateEvidenceRecord(failedReplay),[],'failed replay is a truthful observation, not completion');
});
test('Git source/fix/candidate chain accepts later commit and rejects unrelated history', t => {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'aib-debug-git-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  function git(...args){const result=spawnSync('git',['-C',root,...args],{encoding:'utf8',env:Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^GIT_/i.test(k)))});assert.equal(result.status,0,result.stderr);return result.stdout.trim();}
  git('init','-b','main');git('config','user.email','fixture@example.invalid');git('config','user.name','Fixture');
  function commit(content){fs.writeFileSync(path.join(root,'file'),content);git('add','.');git('commit','-m',content);return git('rev-parse','HEAD');}
  const a=commit('source'),b=commit('fix'),c=commit('candidate');
  assert.deepEqual(validateBugGitChain(root,{sourceCommit:a,fixCommit:b},c),[]);
  git('checkout','-b','different',a);const d=commit('other');
  assert.match(validateBugGitChain(root,{sourceCommit:a,fixCommit:b},d).join(' '),/ancestry/);
});
test('Verify CLI consumes canonical Bug digest and current candidate without circular import', t => {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'aib-debug-cli-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const b=fixture(),body=JSON.stringify(b),i=candidateIndex(b);
  Object.assign(i.verificationHandoff,{contract:'verify-handoff/v1',runId:'verify-1',baseSha:source,mergeBaseSha:source,
    diffDigest:digest,evidenceDigest:contractDigest(i.evidence),policyDigest:digest,environmentDigest:digest,
    contracts:{bugDigest:hashBytes(body)},baseline:{ref:'docs/bugs/original.json',digest},
    acceptanceMatrix:[{id:'reg',required:true,acceptanceRefs:[],evidenceIds:['current']}]});
  const bugPath=path.join(root,'bug.json'),indexPath=path.join(root,'evidence.json');
  fs.writeFileSync(bugPath,body);fs.writeFileSync(indexPath,JSON.stringify(i));
  const cli=path.resolve(import.meta.dirname,'../../plugins/lingmiao-ai-bridge/contracts/evidence/validate-evidence.mjs');
  const run=()=>spawnSync(process.execPath,[cli,'--file',indexPath,'--candidate',candidate,'--bug-record',bugPath],{cwd:root,encoding:'utf8',timeout:10000});
  let result=run();assert.equal(result.status,0,result.stdout+result.stderr);assert.equal(JSON.parse(result.stdout).status,'PASS');
  i.verificationHandoff.contracts.bugDigest='b'.repeat(64);fs.writeFileSync(indexPath,JSON.stringify(i));
  result=run();assert.equal(result.status,1,result.stdout+result.stderr);assert.match(result.stdout,/current Bug Record/);
});

test('ZenTao binding is explicit, scoped, and cannot bypass v2 regression evidence', () => {
  const record = fixture();
  record.formalRef = {system:'ZenTao',contract:'zentao/v1',kind:'bug',id:'42',site:'abcdef123456',project:9,run:'a'.repeat(24)};
  record.bugRef = 'zentao:abcdef123456:bug:42';
  record.statusAuthority = 'ZenTao';
  const result = validateBugRecord(record);
  assert.equal(result.status, 'PASS', result.errors.join(','));
  for (const change of [{statusAuthority:'Plane / Agent-OS'},{contractVersion:'dev-debug/v1'},
    {bugRef:'BUG-1'}, {formalRef:{...record.formalRef,token:'forbidden'}},
    {formalRef:{...record.formalRef,run:''}},{regressionEvidence:[]}]) {
    assert.equal(validateBugRecord({...record,...change}).status, 'BLOCKED');
  }
});
