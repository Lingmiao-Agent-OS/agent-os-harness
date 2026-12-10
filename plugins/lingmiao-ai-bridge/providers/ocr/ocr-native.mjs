#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { contractDigest, hashBytes, observeReviewRange } from '../../contracts/review/review-contract.mjs';
import { resolveBinary } from './review-provider.mjs';
import { parseContractJSON } from '../../scripts/lib/contract-json.mjs';

const pin = JSON.parse(fs.readFileSync(new URL('./release.json',import.meta.url),'utf8'));
const object = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = v => typeof v === 'string' && v.trim().length > 0;
const sha = v => typeof v === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(v);
const digest = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const exactKeys = (v, keys) => object(v) && Object.keys(v).length === keys.length && keys.every(k=>Object.hasOwn(v,k));
const safePath = v => text(v) && !v.startsWith('-') && !/[\0\r\n\\]/.test(v) && !path.posix.isAbsolute(v) && !path.win32.isAbsolute(v) && v.split('/').every(p=>p && p!=='.' && p!=='..' && p.toLowerCase()!=='.git');
const validRange = r => exactKeys(r,['baseSha','candidateSha','mergeBaseSha','diffDigest']) && [r.baseSha,r.candidateSha,r.mergeBaseSha].every(sha) && digest(r.diffDigest);
const positive = (v,max) => Number.isSafeInteger(v) && v>0 && v<=max;
const budgetKeys = ['concurrency','effort','taskTimeoutMinutes','wallTimeMs','maxTokensBudget'];
const validBudget = b => exactKeys(b,budgetKeys) && positive(b.concurrency,8) && ['low','medium','high'].includes(b.effort) && positive(b.taskTimeoutMinutes,15) && positive(b.wallTimeMs,480000) && positive(b.maxTokensBudget,10000000);
const slug = v => typeof v==='string' && /^[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)+$/.test(v) && !v.split('/').some(p=>p==='.'||p==='..');
const modelName = v => text(v) && v.length <= 200 && !/[\0\r\n]/.test(v);
export const requestHash = r => { const {requestDigest,...payload}=r; return contractDigest(payload); };

export function requestErrors(r) {
  if (!object(r)) return ['native request required'];
  const expected=['contract','reviewId','repositoryId','tupleDigest','deliveryRange','scope','provider','executor','model','budget','runner','attempt','requestDigest'];
  if (!exactKeys(r,expected) || r.contract!=='aib-review-request/v1' || !text(r.reviewId) || !slug(r.repositoryId) || !digest(r.tupleDigest) ||
    !validRange(r.deliveryRange) || !validRange(r.scope) || r.deliveryRange.candidateSha!==r.scope.candidateSha ||
    r.provider!=='ocr' || !['local','cnb'].includes(r.executor) || !modelName(r.model) || !validBudget(r.budget) ||
    !positive(r.attempt,3) || r.requestDigest!==requestHash(r)) return ['invalid or modified native Review request'];
  if (r.executor==='cnb' && (!exactKeys(r.runner,['repo','commit','image']) || !slug(r.runner.repo) || !sha(r.runner.commit) || !/^[a-zA-Z0-9./_:-]+@sha256:[a-f0-9]{64}$/.test(r.runner.image))) return ['CNB request requires a trusted runner pin'];
  if (r.executor==='local' && r.runner!==null) return ['local request must not name a remote runner'];
  return [];
}
export function makeNativeRequest(record,settings,root) {
  const t=record?.reviewTuple;
  if (!t || record.scope?.mode!=='range' || record.scope.head!==t.candidateSha || record.sourceRevision!==t.candidateSha ||
    (record.reviewRelation?.kind==='initial' && record.scope.base!==t.baseSha) ||
    (record.reviewRelation?.kind==='incremental' && record.scope.base!==record.reviewRelation.changedSince)) throw new Error('NATIVE_REVIEW_SCOPE_REQUIRED');
  const deliveryRange=observeReviewRange(root,t.baseSha,t.candidateSha);
  if (deliveryRange.mergeBaseSha!==t.mergeBaseSha || deliveryRange.diffDigest!==t.diffDigest) throw new Error('NATIVE_REVIEW_STALE_TUPLE');
  const scope=observeReviewRange(root,record.scope.base,t.candidateSha);
  if (record.reviewRelation?.kind==='incremental' && scope.baseSha!==scope.mergeBaseSha) throw new Error('NATIVE_REVIEW_NON_ANCESTOR_FRONTIER');
  const r={contract:'aib-review-request/v1',reviewId:record.reviewId,repositoryId:t.repositoryId,tupleDigest:contractDigest(t),deliveryRange,scope,provider:'ocr',executor:settings.executor,model:settings.model,budget:settings.budget,runner:settings.runner??null,attempt:settings.attempt??1};
  r.requestDigest=requestHash(r);
  if (requestErrors(r).length) throw new Error('NATIVE_REVIEW_INVALID_REQUEST');
  return r;
}
export function verifyNativeRequest(r,root) {
  const errors=requestErrors(r);
  if (errors.length) return errors;
  try {
    for (const range of [r.deliveryRange,r.scope]) if (contractDigest(observeReviewRange(root,range.baseSha,range.candidateSha))!==contractDigest(range)) errors.push('native request Git range mismatch');
  } catch { errors.push('native request Git objects unavailable'); }
  return errors;
}
const git = (root,args,env) => {
  const r=spawnSync('git',['-C',root,...args],{env,encoding:'utf8',timeout:10000,maxBuffer:4*1024*1024,shell:false,windowsHide:true,stdio:['ignore','pipe','ignore']});
  if(r.status!==0||r.error)throw new Error('NATIVE_GIT_UNAVAILABLE');return r.stdout;
};
export function nativeInventory(root,scope,env=process.env) {
  const cleanEnv=Object.fromEntries(Object.entries(env).filter(([k])=>!/^GIT_/i.test(k)));
  const values=git(root,['diff','--no-ext-diff','--no-textconv','--find-renames','--name-only','-z',scope.mergeBaseSha,scope.candidateSha,'--'],cleanEnv).split('\0').filter(Boolean);
  if(!values.length||values.some(v=>!safePath(v))||new Set(values).size!==values.length)throw new Error('NATIVE_GIT_INVENTORY_INVALID');
  return values;
}
export function nativePolicyErrors(r,policy) {
  const errors=requestErrors(r);
  if (errors.length) return errors;
  const project=policy?.projects?.[r.repositoryId];
  if (policy?.contract!=='aib-review-runner-policy/v1'||policy.enabled!==true||!object(project)||project.enabled!==true||
    project.model!==r.model || !['openai','anthropic','openai-responses'].includes(project.protocol) ||
    !positive(project.maxTokensBudget,10000000)||r.budget.maxTokensBudget>project.maxTokensBudget ||
    !positive(project.maxConcurrency,8)||r.budget.concurrency>project.maxConcurrency ||
    !positive(project.maxWallTimeMs,480000)||r.budget.wallTimeMs>project.maxWallTimeMs ||
    (r.executor==='cnb'&&contractDigest(r.runner)!==contractDigest(policy.runner))) return ['native Review policy authorization missing or exceeded'];
  try {
    const u=new URL(project.modelEndpoint);
    if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error();
  } catch {return ['approved HTTPS model endpoint required'];}
  return [];
}
function coverageEntries(v,excluded=false) {
  if(!Array.isArray(v))throw new Error('OCR_MANIFEST_COVERAGE_INVALID');
  const m=new Map(),paths=new Set();
  for(const x of v){
    if(!object(x)||!digest(x.item_id)||!safePath(x.path)||(x.old_path!==undefined&&!safePath(x.old_path))||
      m.has(x.item_id)||paths.has(x.path)||(excluded?!text(x.exclude_reason):!digest(x.fingerprint)))throw new Error('OCR_MANIFEST_ITEM_INVALID');
    m.set(x.item_id,x);paths.add(x.path);
  }
  return m;
}
export function normalizeOcrResult(raw,{request,inventory,exitCode,rawDigest}) {
  if(requestErrors(request).length||!Array.isArray(inventory)||!inventory.length||inventory.some(v=>!safePath(v))||new Set(inventory).size!==inventory.length||!digest(rawDigest))throw new Error('OCR_NORMALIZE_INPUT_INVALID');
  const m=raw?.manifest,c=m?.coverage,i=m?.input;
  if(m?.schema_version!=='ocr.run-manifest/v1'||m.operation!=='review'||!text(m.run_id)||!object(c)||
    i?.mode!=='range'||i.resolved_base!==request.scope.mergeBaseSha||i.resolved_head!==request.scope.candidateSha||
    i.exact_range!==request.scope.mergeBaseSha+'..'+request.scope.candidateSha||
    !['complete','partial','failed','skipped'].includes(m.terminal_state)||raw.status!==m.terminal_state||
    !Array.isArray(raw.comments)||raw.llm?.model!==request.model||
    (m.execution?.model!==undefined&&m.execution.model!==request.model))throw new Error('OCR_MANIFEST_SCOPE_OR_VERSION_MISMATCH');
  const selected=coverageEntries(c.selected),excluded=coverageEntries(c.excluded,true);
  const partitions=['completed','reused','failed','waived'].map(k=>[k,coverageEntries(c[k])]);
  const allPaths=[...selected.values(),...excluded.values()].map(v=>v.path);
  if(allPaths.length!==inventory.length||new Set(allPaths).size!==allPaths.length||allPaths.some(x=>!inventory.includes(x)))throw new Error('OCR_MANIFEST_GIT_INVENTORY_MISMATCH');
  const seen=new Set(),coverage=[];
  for(const [kind,part] of partitions)for(const [id,item] of part){
    const original=selected.get(id);
    if(!original||seen.has(id)||item.path!==original.path||item.old_path!==original.old_path||item.fingerprint!==original.fingerprint)throw new Error('OCR_MANIFEST_PARTITION_MISMATCH');
    seen.add(id);
    // Cross-job OCR session reuse is not yet authorized; a reused item is
    // visible but cannot establish fresh completed coverage in this adapter.
    coverage.push({path:item.path,status:kind==='completed'?'reviewed':kind,classification:item.classification??null});
  }
  if(seen.size!==selected.size||[...excluded.keys()].some(id=>selected.has(id)))throw new Error('OCR_MANIFEST_INCOMPLETE_PARTITION');
  for(const item of excluded.values())coverage.push({path:item.path,status:'excluded',reason:item.exclude_reason});
  const claims=raw.comments.map((x,n)=>{
    if(!object(x)||!safePath(x.path)||!allPaths.includes(x.path)||!text(x.content)||x.content.length>32000||
      !Number.isSafeInteger(x.start_line)||!Number.isSafeInteger(x.end_line)||x.start_line<1||x.end_line<x.start_line)throw new Error('OCR_FINDING_INVALID');
    return {id:'ocr-'+n+'-'+contractDigest([x.path,x.start_line,x.end_line,x.content]).slice(0,16),path:x.path,startLine:x.start_line,endLine:x.end_line,severity:['critical','high','medium','low'].includes(x.severity)?x.severity:'unknown',category:text(x.category)?x.category:'other',summary:x.content};
  });
  const complete=exitCode===0&&m.terminal_state==='complete'&&!m.run_failure&&!raw.summary?.budget_exceeded&&selected.size>0&&coverage.filter(x=>x.status!=='excluded').every(x=>x.status==='reviewed');
  const status=complete?'COMPLETE':m.terminal_state==='failed'||exitCode!==0?'FAILED':'PARTIAL';
  const usage=Object.fromEntries(['total_tokens','input_tokens','output_tokens','cache_read_tokens','cache_write_tokens'].filter(k=>Number.isSafeInteger(raw.summary?.[k])&&raw.summary[k]>=0).map(k=>[k,raw.summary[k]]));
  return {contract:'aib-ocr-result/v1',status,provider:'ocr',version:pin.version,model:request.model,requestDigest:request.requestDigest,tupleDigest:request.tupleDigest,scope:request.scope,rawDigest,runId:m.run_id,sessionId:text(raw.session_id)?raw.session_id:null,exitCode,coverage,claims,usage,elapsedMs:Number.isSafeInteger(m.elapsed_ms)&&m.elapsed_ms>=0?m.elapsed_ms:null};
}
export function nativeEnvironment(env,home,project) {
  const allowed=/^(?:PATH|PATHEXT|SystemRoot|SYSTEMROOT|WINDIR|COMSPEC|LANG|LC_[A-Z_]+)$/;
  if(!text(env.OCR_LLM_TOKEN))throw new Error('NATIVE_MODEL_CREDENTIAL_MISSING');
  return {...Object.fromEntries(Object.entries(env).filter(([k])=>allowed.test(k))),
    HOME:home,USERPROFILE:home,XDG_CONFIG_HOME:home,XDG_CACHE_HOME:home,XDG_DATA_HOME:home,XDG_STATE_HOME:home,TMPDIR:home,TMP:home,TEMP:home,
    GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:os.devNull,GIT_TERMINAL_PROMPT:'0',GIT_OPTIONAL_LOCKS:'0',
    OCR_NO_UPDATE:'1',OCR_ENABLE_TELEMETRY:'0',OCR_CONTENT_LOGGING:'0',
    OCR_LLM_URL:project.modelEndpoint,OCR_LLM_TOKEN:env.OCR_LLM_TOKEN,OCR_LLM_MODEL:project.model,OCR_LLM_PROTOCOL:project.protocol,OCR_LLM_TIMEOUT:'120'};
}
export function runNativeReview({request,policy,root,env=process.env,binary}) {
  if(nativePolicyErrors(request,policy).length)throw new Error('NATIVE_POLICY_BLOCKED');
  // This is a deliberate opt-in from the isolated executor, not an OS sandbox.
  // Never set it for a normal host checkout. The CNB template enforces a
  // separate read-only container and an approved egress network.
  if(env.AIB_REVIEW_ISOLATED!=='1')throw new Error('NATIVE_ISOLATED_EXECUTOR_REQUIRED');
  root=fs.realpathSync(root);
  if(verifyNativeRequest(request,root).length)throw new Error('NATIVE_STALE_REQUEST');
  const resolved=binary||resolveBinary(env),asset=pin.assets[process.platform+'-'+process.arch];
  if(typeof resolved!=='string'||!path.isAbsolute(resolved)||!asset)throw new Error('NATIVE_PINNED_OCR_REQUIRED');
  const stat=fs.statSync(resolved);
  if(!stat.isFile()||stat.size!==asset.bytes||hashBytes(fs.readFileSync(resolved))!==asset.sha256)throw new Error('NATIVE_OCR_PIN_MISMATCH');
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'aib-ocr-native-'));
  try{
    const procEnv=nativeEnvironment(env,home,policy.projects[request.repositoryId]);
    const head=git(root,['rev-parse','HEAD'],procEnv).trim();
    if(head!==request.scope.candidateSha||git(root,['status','--porcelain=v1','--untracked-files=all'],procEnv).trim())throw new Error('NATIVE_CLEAN_PINNED_CHECKOUT_REQUIRED');
    const inventory=nativeInventory(root,request.scope,procEnv),b=request.budget;
    const args=['review','--from',request.scope.baseSha,'--to',request.scope.candidateSha,'--audience','agent','--format','json','--no-filter','--concurrency',String(b.concurrency),'--effort',b.effort,'--timeout',String(b.taskTimeoutMinutes),'--max-tools','50','--max-tokens-budget',String(b.maxTokensBudget)];
    const run=spawnSync(resolved,args,{cwd:root,env:procEnv,timeout:b.wallTimeMs,maxBuffer:4*1024*1024,shell:false,windowsHide:true,stdio:['ignore','pipe','pipe']});
    if(run.error||run.signal||!run.stdout?.length)throw new Error(run.error?.code==='ETIMEDOUT'?'NATIVE_OCR_TIMEOUT':'NATIVE_OCR_NO_RESULT');
    const raw=parseContractJSON(run.stdout.toString('utf8'));
    const normalized=normalizeOcrResult(raw,{request,inventory,exitCode:run.status,rawDigest:hashBytes(run.stdout)});
    if(verifyNativeRequest(request,root).length||git(root,['status','--porcelain=v1','--untracked-files=all'],procEnv).trim())throw new Error('NATIVE_CANDIDATE_CHANGED');
    return normalized;
  }finally{fs.rmSync(home,{recursive:true,force:true});}
}
function main(){
  const args=process.argv.slice(2),o={};
  for(let i=0;i<args.length;i+=2){const k=args[i],v=args[i+1];if(!['--mode','--request','--record','--settings','--policy','--root','--binary','--out'].includes(k)||!v||v.startsWith('--')||Object.hasOwn(o,k))throw new Error('NATIVE_INVALID_OPTIONS');o[k]=v;}
  const load=f=>parseContractJSON(fs.readFileSync(path.resolve(f),'utf8'));
  if(o['--mode']==='request'){console.log(JSON.stringify(makeNativeRequest(load(o['--record']),load(o['--settings']),path.resolve(o['--root']))));return;}
  if(o['--mode']!=='run'||!o['--out']||!o['--root'])throw new Error('NATIVE_MODE_REQUIRED');
  const root=fs.realpathSync(o['--root']),out=path.resolve(o['--out']),parent=fs.realpathSync(path.dirname(out));
  if(parent===root||parent.startsWith(root+path.sep)||fs.existsSync(out))throw new Error('NATIVE_OUTPUT_MUST_BE_NEW_AND_OUTSIDE_SOURCE');
  const result=runNativeReview({request:load(o['--request']),policy:load(o['--policy']),root,binary:o['--binary']});
  fs.writeFileSync(out,JSON.stringify(result),{flag:'wx',mode:0o600});
  console.log(JSON.stringify({status:result.status,validationScope:'provider-result-only',requestDigest:result.requestDigest,resultDigest:contractDigest(result)}));
  if(result.status!=='COMPLETE')process.exitCode=1;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){try{main();}catch(error){console.log(JSON.stringify({status:'BLOCKED',error:/^[A-Z0-9_]+$/.test(error.message)?error.message:'NATIVE_REVIEW_BLOCKED'}));process.exitCode=1;}}
