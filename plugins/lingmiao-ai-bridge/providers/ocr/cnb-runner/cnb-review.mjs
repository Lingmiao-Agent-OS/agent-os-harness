#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { contractDigest, hashBytes } from '../../../contracts/review/review-contract.mjs';
import { requestErrors, nativePolicyErrors, verifyNativeRequest, nativeInventory } from '../ocr-native.mjs';
import { parseContractJSON } from '../../../scripts/lib/contract-json.mjs';

const text=v=>typeof v==='string'&&v.trim().length>0;
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(v);
const event='api_trigger_aib_review';
export function cnbTriggerPlan(request,policy){
  if(request?.executor!=='cnb'||nativePolicyErrors(request,policy).length)throw new Error('CNB_REVIEW_POLICY_BLOCKED');
  const repo=request.runner.repo.split('/').map(encodeURIComponent).join('/');
  return {contract:'aib-cnb-review-trigger/v1',requestDigest:request.requestDigest,repository:request.runner.repo,
    endpoint:'https://api.cnb.cool/'+repo+'/-/build/start',method:'POST',
    body:{branch:'main',sha:request.runner.commit,event,env:{AIB_REVIEW_REQUEST_JSON:JSON.stringify(request)}},
    status:'NOT_RUN',requiresExplicitAuthorization:true};
}
// CLI-first: the host uses installed cnb build start-build --help and the
// verified flags; this documented OpenAPI fallback is opt-in, single attempt.
// A timeout is ambiguous, not permission to automatically submit again.
export async function submitCnbReview(request,policy,{token,confirm=false,fetcher=fetch}={}){
  const plan=cnbTriggerPlan(request,policy);
  if(!confirm||!text(token))return {...plan,status:'BLOCKED',reason:'explicit trigger authorization and scoped CNB credential required'};
  try{
    const response=await fetcher(plan.endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(plan.body),redirect:'error',signal:AbortSignal.timeout(20000)});
    if(!response.ok)return {status:'BLOCKED',requestDigest:request.requestDigest,httpStatus:response.status,reason:'inspect CNB before retrying'};
    // API response shape varies with CLI/provider; return only the observed
    // build/pipeline identity when explicitly present. Never assume job success.
    const body=parseContractJSON(await response.text());
    const buildId=body.build_id??body.buildId, pipelineId=body.pipeline_id??body.pipelineId;
    if(!id(String(buildId??'')))return {status:'UNKNOWN',requestDigest:request.requestDigest,reason:'trigger response lacks confirmed build ID; inspect before retry'};
    return {status:'SUBMITTED',requestDigest:request.requestDigest,runnerRepo:request.runner.repo,runnerCommit:request.runner.commit,buildId:String(buildId),...(id(String(pipelineId??''))?{pipelineId:String(pipelineId)}:{})};
  }catch{return {status:'UNKNOWN',requestDigest:request.requestDigest,reason:'trigger result unknown; inspect before retry'};}
}
export function cnbObservationErrors(request,obs){
  if(requestErrors(request).length||request.executor!=='cnb')return ['invalid CNB request'];
  const errors=[];
  if(obs?.requestDigest!==request.requestDigest||obs.runnerRepo!==request.runner.repo||obs.runnerCommit!==request.runner.commit||
    !id(obs.buildId)||!id(obs.pipelineId)||!['QUEUED','RUNNING','SUCCESS','FAILED','TIMEOUT','CANCELLED','UNKNOWN'].includes(obs.status)||
    !text(obs.observedAt)||!Number.isFinite(Date.parse(obs.observedAt))||!text(obs.observationRef))errors.push('CNB observation identity/status missing or mismatched');
  return errors;
}
export function cnbResumeAction(request,obs){
  if(cnbObservationErrors(request,obs).length)return {status:'BLOCKED',next:'inspect',reason:'unverified/mismatched remote observation'};
  if(obs.status==='SUCCESS'||(['FAILED','TIMEOUT','CANCELLED'].includes(obs.status)&&text(obs.artifactRef)))return {status:'PENDING',next:'collect',buildId:obs.buildId,pipelineId:obs.pipelineId};
  if(['QUEUED','RUNNING','UNKNOWN'].includes(obs.status))return {status:'PENDING',next:'inspect',buildId:obs.buildId,pipelineId:obs.pipelineId};
  return {status:'BLOCKED',next:'retain-partial-or-authorized-retry',buildId:obs.buildId,pipelineId:obs.pipelineId,reason:obs.status};
}
export function cnbCancelPlan(request,obs,confirm=false){
  if(cnbObservationErrors(request,obs).length||!['QUEUED','RUNNING'].includes(obs.status)||!confirm)return {status:'BLOCKED',reason:'cancel requires current observed job identity and explicit authorization'};
  // No guessed CLI/API name. The installed official CLI help/OpenAPI
  // determines the real cancellation call. Re-read the job afterward.
  return {status:'NOT_RUN',operation:'cancel',runnerRepo:obs.runnerRepo,buildId:obs.buildId,pipelineId:obs.pipelineId,requestDigest:request.requestDigest,requiresLiveCliDiscovery:true};
}
export function createCnbArtifact(request,result,context){
  if(requestErrors(request).length||request.executor!=='cnb'||context?.runnerRepo!==request.runner.repo||context.runnerCommit!==request.runner.commit||!id(context.buildId)||!id(context.pipelineId))throw new Error('CNB_RUNNER_IDENTITY_MISMATCH');
  if(result?.requestDigest!==request.requestDigest||result.tupleDigest!==request.tupleDigest||contractDigest(result.scope)!==contractDigest(request.scope))throw new Error('CNB_RESULT_SCOPE_MISMATCH');
  return {contract:'aib-cnb-review-artifact/v1',requestDigest:request.requestDigest,tupleDigest:request.tupleDigest,runnerRepo:context.runnerRepo,runnerCommit:context.runnerCommit,buildId:context.buildId,pipelineId:context.pipelineId,resultDigest:contractDigest(result)};
}
function readFile(dir,name){
  const file=path.join(dir,name),st=fs.lstatSync(file);
  if(!st.isFile()||st.isSymbolicLink()||st.size>4*1024*1024)throw new Error('CNB_ARTIFACT_FILE_INVALID');
  return parseContractJSON(fs.readFileSync(file,'utf8'));
}
export function validateCollectedCoverage(result,inventory){
  if(!Array.isArray(result?.coverage)||!Array.isArray(result?.claims)||!Array.isArray(inventory)||!inventory.length||new Set(inventory).size!==inventory.length)throw new Error('CNB_ARTIFACT_COVERAGE_INVALID');
  const paths=new Set(inventory),seen=new Set();
  for(const row of result.coverage){
    if(!row||!paths.has(row.path)||seen.has(row.path)||!['reviewed','reused','failed','waived','excluded'].includes(row.status)||(row.status==='excluded'&&!text(row.reason)))throw new Error('CNB_ARTIFACT_COVERAGE_INVALID');
    seen.add(row.path);
  }
  if(seen.size!==paths.size)throw new Error('CNB_ARTIFACT_COVERAGE_INVALID');
  const ids=new Set();
  for(const claim of result.claims){
    if(!claim||!text(claim.id)||ids.has(claim.id)||!paths.has(claim.path)||!text(claim.summary)||!Number.isSafeInteger(claim.startLine)||!Number.isSafeInteger(claim.endLine)||claim.startLine<1||claim.endLine<claim.startLine||!['critical','high','medium','low','unknown'].includes(claim.severity))throw new Error('CNB_ARTIFACT_CLAIM_INVALID');
    ids.add(claim.id);
  }
  if(result.status==='COMPLETE'&&(result.exitCode!==0||!result.coverage.some(x=>x.status==='reviewed')||result.coverage.some(x=>!['reviewed','excluded'].includes(x.status))))throw new Error('CNB_ARTIFACT_FALSE_COMPLETION');
}
export function collectCnbReview({request,observation,record,root,artifactDir}){
  const errors=cnbObservationErrors(request,observation);
  if(errors.length||!['SUCCESS','FAILED','TIMEOUT','CANCELLED'].includes(observation.status)||record?.reviewId!==request.reviewId||contractDigest(record.reviewTuple)!==request.tupleDigest||
    record.scope?.base!==request.scope.baseSha||record.sourceRevision!==request.scope.candidateSha||verifyNativeRequest(request,root).length)throw new Error('CNB_COLLECT_STALE_OR_INCOMPLETE');
  const prefix='oci.cnb.cool/'+request.runner.repo.toLowerCase()+'/aib-review@sha256:';
  if(typeof observation.artifactRef!=='string'||!observation.artifactRef.startsWith(prefix)||!digest(observation.artifactRef.slice(prefix.length))||
    !text(observation.retrievalEvidence))throw new Error('CNB_ARTIFACT_IMMUTABLE_RETRIEVAL_REQUIRED');
  const dir=fs.realpathSync(artifactDir),manifest=readFile(dir,'manifest.json'),result=readFile(dir,'review-normalized.json');
  const expected=createCnbArtifact(request,result,observation);
  if(contractDigest(manifest)!==contractDigest(expected))throw new Error('CNB_ARTIFACT_DIGEST_OR_PROVENANCE_MISMATCH');
  if(result.contract!=='aib-ocr-result/v1'||result.provider!=='ocr'||result.model!==request.model||!digest(result.rawDigest)||
    !['COMPLETE','PARTIAL','FAILED','BLOCKED'].includes(result.status)||!Array.isArray(result.coverage)||!Array.isArray(result.claims))throw new Error('CNB_ARTIFACT_RESULT_INVALID');
  validateCollectedCoverage(result,nativeInventory(root,request.scope));
  const providerStatus=observation.status==='SUCCESS'?result.status:'PARTIAL';
  return {status:'COLLECTED',providerStatus,remoteStatus:observation.status,validationScope:'retained-remote-result-integrity',hostVerification:'NOT_RUN',requestDigest:request.requestDigest,tupleDigest:request.tupleDigest,buildId:observation.buildId,pipelineId:observation.pipelineId,artifactRef:observation.artifactRef,artifactDigest:contractDigest(manifest),result};
}
async function main(){
  const args=process.argv.slice(2),o={};
  for(let i=0;i<args.length;){const k=args[i++];if(k==='--confirm'){if(o[k])throw Error();o[k]=true;continue;}const v=args[i++];if(!['--mode','--request','--policy','--observation','--record','--root','--artifact'].includes(k)||!v||v.startsWith('--')||Object.hasOwn(o,k))throw Error();o[k]=v;}
  const load=f=>parseContractJSON(fs.readFileSync(path.resolve(f),'utf8')),request=load(o['--request']);
  let result;
  switch(o['--mode']){
    case 'plan':result=cnbTriggerPlan(request,load(o['--policy']));break;
    case 'submit':result=await submitCnbReview(request,load(o['--policy']),{token:process.env.CNB_TOKEN,confirm:o['--confirm']===true});break;
    case 'inspect':result=cnbResumeAction(request,load(o['--observation']));break;
    case 'cancel':result=cnbCancelPlan(request,load(o['--observation']),o['--confirm']===true);break;
    case 'collect':result=collectCnbReview({request,observation:load(o['--observation']),record:load(o['--record']),root:path.resolve(o['--root']),artifactDir:o['--artifact']});break;
    default:throw Error();
  }
  console.log(JSON.stringify(result));if(result.status==='BLOCKED'||result.status==='UNKNOWN')process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){try{await main();}catch{console.log(JSON.stringify({status:'BLOCKED',error:'CNB_REVIEW_INVALID_OR_UNAVAILABLE'}));process.exitCode=1;}}
