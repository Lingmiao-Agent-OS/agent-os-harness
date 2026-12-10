import test from 'node:test';
import assert from 'node:assert/strict';
import { contractDigest } from '../../plugins/lingmiao-ai-bridge/contracts/review/review-contract.mjs';
import { requestHash,requestErrors,normalizeOcrResult,nativeEnvironment,nativePolicyErrors } from '../../plugins/lingmiao-ai-bridge/providers/ocr/ocr-native.mjs';
import { cnbTriggerPlan,submitCnbReview,cnbObservationErrors,cnbResumeAction,cnbCancelPlan,createCnbArtifact,validateCollectedCoverage } from '../../plugins/lingmiao-ai-bridge/providers/ocr/cnb-runner/cnb-review.mjs';
const sha=c=>c.repeat(40),hash=c=>c.repeat(64);
const range={baseSha:sha('a'),candidateSha:sha('b'),mergeBaseSha:sha('a'),diffDigest:hash('c')};
const runner={repo:'org/private-runner',commit:sha('d'),image:'docker.cnb.cool/org/private-runner/ocr@sha256:'+hash('e')};
function request(){const r={contract:'aib-review-request/v1',reviewId:'R1',repositoryId:'github.com/org/project',tupleDigest:hash('f'),deliveryRange:range,scope:range,provider:'ocr',executor:'cnb',model:'review-model',budget:{concurrency:2,effort:'low',taskTimeoutMinutes:3,wallTimeMs:120000,maxTokensBudget:30000},runner,attempt:1};return {...r,requestDigest:requestHash(r)};}
function policy(){return {contract:'aib-review-runner-policy/v1',enabled:true,runner,projects:{'github.com/org/project':{enabled:true,model:'review-model',protocol:'openai',modelEndpoint:'https://gateway.example.invalid/v1',maxTokensBudget:100000,maxConcurrency:4,maxWallTimeMs:480000}}};}
const item={item_id:hash('1'),path:'src/a.js',fingerprint:hash('2')};
function raw(){return {status:'complete',llm:{model:'review-model'},summary:{total_tokens:123},comments:[{path:'src/a.js',content:'check boundary',start_line:1,end_line:2,severity:'high',thinking:'do not export',existing_code:'raw',suggestion_code:'raw'}],manifest:{schema_version:'ocr.run-manifest/v1',run_id:'run1',operation:'review',terminal_state:'complete',input:{mode:'range',resolved_base:range.mergeBaseSha,resolved_head:range.candidateSha,exact_range:range.mergeBaseSha+'..'+range.candidateSha},execution:{model:'review-model'},coverage:{selected:[item],completed:[item],reused:[],failed:[],waived:[],excluded:[]}}};}
function normalize(r=raw()){return normalizeOcrResult(r,{request:request(),inventory:['src/a.js'],exitCode:0,rawDigest:hash('9')});}
test('OCR native manifest verifies exact scope and full terminal partitions',()=>{
  const n=normalize();assert.equal(n.status,'COMPLETE');assert.equal(n.claims[0].severity,'high');assert.equal(n.claims[0].thinking,undefined);assert.equal(n.claims[0].existing_code,undefined);
  let r=raw();r.manifest.input.resolved_head=sha('c');assert.throws(()=>normalize(r),/MISMATCH/);
  r=raw();r.manifest.coverage.completed=[];assert.throws(()=>normalize(r),/INCOMPLETE/);
  r=raw();r.manifest.coverage.completed=[{...item,path:'different.js'}];assert.throws(()=>normalize(r),/MISMATCH/);
});
test('OCR budget-zero exit and waived or reused items cannot establish completion',()=>{
  let r=raw();r.status=r.manifest.terminal_state='partial';r.manifest.coverage.completed=[];r.manifest.coverage.failed=[{...item,classification:'budget'}];r.summary.budget_exceeded=true;assert.equal(normalize(r).status,'PARTIAL');
  r=raw();r.manifest.coverage.completed=[];r.manifest.coverage.waived=[item];assert.equal(normalize(r).status,'PARTIAL');
  r=raw();r.manifest.coverage.completed=[];r.manifest.coverage.reused=[item];assert.equal(normalize(r).status,'PARTIAL');
});
test('native credentials are explicit and do not inherit host or platform tokens',()=>{
  const r=request(),p=policy();
  assert.deepEqual(nativePolicyErrors(r,p),[]);
  const env=nativeEnvironment({PATH:'/bin',OCR_LLM_TOKEN:'model-only',CNB_TOKEN:'platform',ANTHROPIC_AUTH_TOKEN:'host',OCR_LLM_URL:'https://evil.invalid',NODE_OPTIONS:'bad',OTEL_EXPORTER_OTLP_ENDPOINT:'bad'},'/tmp/private-home',p.projects[r.repositoryId]);
  assert.equal(env.OCR_LLM_TOKEN,'model-only');assert.equal(env.OCR_LLM_URL,'https://gateway.example.invalid/v1');assert.equal(env.CNB_TOKEN,undefined);assert.equal(env.ANTHROPIC_AUTH_TOKEN,undefined);assert.equal(env.NODE_OPTIONS,undefined);assert.equal(env.OTEL_EXPORTER_OTLP_ENDPOINT,undefined);
  const changed={...r,budget:{...r.budget,maxTokensBudget:0}};changed.requestDigest=requestHash(changed);assert.ok(requestErrors(changed).length);
});
test('CNB trigger is pinned and ambiguous trigger never auto-retries',async()=>{
  const r=request(),p=policy(),plan=cnbTriggerPlan(r,p);
  assert.equal(plan.body.sha,runner.commit);assert.equal(plan.body.event,'api_trigger_aib_review');assert.equal(plan.status,'NOT_RUN');
  let calls=0;
  const result=await submitCnbReview(r,p,{confirm:true,token:'fixture-token',fetcher:async()=>{calls++;throw Error('timeout');}});
  assert.equal(result.status,'UNKNOWN');assert.equal(calls,1);
  assert.equal((await submitCnbReview(r,p,{token:'fixture-token',fetcher:async()=>{calls++;}})).status,'BLOCKED');assert.equal(calls,1);
});
test('CNB execution identity and artifact result bind to the same tuple',()=>{
  const r=request(),result=normalize(),obs={requestDigest:r.requestDigest,runnerRepo:runner.repo,runnerCommit:runner.commit,buildId:'build-1',pipelineId:'pipeline-1',status:'RUNNING',observedAt:'2026-11-26T00:00:00Z',observationRef:'private observation'};
  assert.deepEqual(cnbObservationErrors(r,obs),[]);assert.equal(cnbResumeAction(r,obs).next,'inspect');assert.equal(cnbCancelPlan(r,obs).status,'BLOCKED');assert.equal(cnbCancelPlan(r,obs,true).status,'NOT_RUN');
  const a=createCnbArtifact(r,result,obs);assert.equal(a.resultDigest,contractDigest(result));
  assert.throws(()=>createCnbArtifact(r,{...result,tupleDigest:hash('0')},obs),/SCOPE/);
  assert.ok(cnbObservationErrors(r,{...obs,runnerCommit:sha('0')}).length);
});

test('CNB collector independently checks inventory, claims and false completion',()=>{
  const n=normalize();assert.doesNotThrow(()=>validateCollectedCoverage(n,['src/a.js']));
  assert.throws(()=>validateCollectedCoverage(n,['src/a.js','src/omitted.js']),/COVERAGE/);
  assert.throws(()=>validateCollectedCoverage({...n,coverage:[{path:'src/a.js',status:'failed'}]},['src/a.js']),/FALSE_COMPLETION/);
  assert.throws(()=>validateCollectedCoverage({...n,claims:[n.claims[0],n.claims[0]]},['src/a.js']),/CLAIM/);
});
