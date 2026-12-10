#!/usr/bin/env node
// Execute only from an administrator-approved private runner revision/image.
// The target checkout is data and is never the pipeline/entrypoint.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { requestErrors,nativePolicyErrors,verifyNativeRequest } from '../ocr-native.mjs';
import { createCnbArtifact } from './cnb-review.mjs';
import { parseContractJSON } from '../../../scripts/lib/contract-json.mjs';
import { contractDigest } from '../../../contracts/review/review-contract.mjs';
const env=process.env;
const fail=code=>{throw new Error(code);};
const run=(cmd,args,{cwd,env:childEnv,timeout=60000,input,allowFailure=false}={})=>{
  const r=spawnSync(cmd,args,{cwd,env:childEnv,timeout,input,encoding:'utf8',maxBuffer:4*1024*1024,stdio:['pipe','pipe','pipe'],shell:false});
  if(r.error||r.signal||(!allowFailure&&r.status!==0))fail('RUNNER_COMMAND_FAILED');
  return r;
};
const load=f=>parseContractJSON(fs.readFileSync(f,'utf8'));
const minimal=Object.fromEntries(Object.entries(env).filter(([k])=>/^(?:PATH|LANG|LC_[A-Z_]+|SystemRoot|SYSTEMROOT)$/.test(k)));
const cleanGit=home=>({...minimal,HOME:home,XDG_CONFIG_HOME:home,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:os.devNull,GIT_TERMINAL_PROMPT:'0'});
let work,container;
try {
  const request=parseContractJSON(env.AIB_REVIEW_REQUEST_JSON||'');
  const policy=load(path.join(import.meta.dirname,'runner-policy.json'));
  // The protected checkout supplies its own revision; a tracked file cannot pin its own Git SHA.
  if(!policy.runner||Object.hasOwn(policy.runner,'commit'))fail('RUNNER_POLICY_SELF_PIN');
  policy.runner={...policy.runner,commit:env.CNB_COMMIT};
  if(requestErrors(request).length||nativePolicyErrors(request,policy).length||request.executor!=='cnb'||
     env.CNB_EVENT!=='api_trigger_aib_review'||env.CNB_REPO_SLUG!==request.runner.repo||env.CNB_COMMIT!==request.runner.commit||
     !env.CNB_BUILD_ID||!env.CNB_PIPELINE_ID||policy.artifactVisibility!=='private'||policy.egressVerified!==true||
     !/^[A-Za-z0-9_.-]+$/.test(policy.dockerNetwork||'')||['host','none','bridge','default'].includes(policy.dockerNetwork))fail('RUNNER_POLICY_OR_IDENTITY_BLOCKED');
  const project=policy.projects[request.repositoryId],source=new URL(project.sourceUrl);
  if(source.protocol!=='https:'||!['github.com','cnb.cool'].includes(source.hostname)||source.port||source.username||source.password||source.search||source.hash||
    source.hostname+source.pathname.replace(/\.git$/,'').replace(/\/$/,'')!==request.repositoryId)fail('RUNNER_SOURCE_NOT_ALLOWLISTED');
  if(!/^AIB_REVIEW_SOURCE_TOKEN_[A-Z0-9_]+$/.test(project.sourceTokenEnv||'')||!/^AIB_REVIEW_LLM_TOKEN_[A-Z0-9_]+$/.test(project.modelTokenEnv||''))fail('RUNNER_PROJECT_SECRET_NAMES_REQUIRED');
  const sourceToken=env[project.sourceTokenEnv],modelToken=env[project.modelTokenEnv];
  if(project.credentialRequired!==false&&!sourceToken)fail('RUNNER_SOURCE_CREDENTIAL_MISSING');
  if(!modelToken||!env.CNB_TOKEN)fail('RUNNER_CREDENTIAL_MISSING');
  // Docker bind paths are under the CNB shared workspace, not a daemon-local
  // /tmp. Only this per-job directory is mounted into the child.
  work=fs.mkdtempSync(path.join(fs.realpathSync(env.CNB_BUILD_WORKSPACE||process.cwd()),'.aib-review-job-'));
  const sourceDir=path.join(work,'source'),home=path.join(work,'git-home'),out=path.join(work,'out'),conf=path.join(work,'config');
  for(const d of [sourceDir,home,out,conf])fs.mkdirSync(d,{mode:0o700});
  const ask=path.join(home,'askpass.sh');
  fs.writeFileSync(ask,'#!/bin/sh\ncase "$1" in *Username*) printf "%s\\n" "$AIB_REVIEW_SOURCE_USER";; *) printf "%s\\n" "$AIB_REVIEW_SOURCE_TOKEN";; esac\n',{mode:0o700,flag:'wx'});
  const gitEnv=cleanGit(home),g=(args,opts={})=>run('git',['-C',sourceDir,'-c','core.hooksPath=/dev/null','-c','protocol.file.allow=never','-c','http.followRedirects=false',...args],{env:gitEnv,...opts});
  g(['init','--quiet']);g(['remote','add','origin',source.href]);
  const credentials={...gitEnv,GIT_ASKPASS:ask,AIB_REVIEW_SOURCE_USER:source.hostname==='cnb.cool'?'cnb':'x-access-token',AIB_REVIEW_SOURCE_TOKEN:sourceToken||''};
  const shas=[...new Set([request.deliveryRange.baseSha,request.scope.baseSha,request.scope.candidateSha])];
  g(['fetch','--no-tags','--no-recurse-submodules','origin',...shas],{env:credentials,timeout:120000});
  g(['checkout','--detach','--force',request.scope.candidateSha]);
  if(verifyNativeRequest(request,sourceDir).length)fail('RUNNER_STALE_SOURCE');
  fs.rmSync(home,{recursive:true,force:true});
  fs.writeFileSync(path.join(conf,'request.json'),JSON.stringify(request),{flag:'wx',mode:0o600});
  // Only the selected project's non-secret model policy crosses the boundary.
  fs.writeFileSync(path.join(conf,'policy.json'),JSON.stringify({contract:policy.contract,enabled:true,runner:policy.runner,projects:{[request.repositoryId]:{enabled:true,model:project.model,protocol:project.protocol,modelEndpoint:project.modelEndpoint,maxTokensBudget:project.maxTokensBudget,maxConcurrency:project.maxConcurrency,maxWallTimeMs:project.maxWallTimeMs}}}),{flag:'wx',mode:0o600});
  // Use a pre-pulled immutable image with Node, Git, the pinned OCR and AIB
  // plugin at /opt/aib. The sandbox has NO docker socket or platform/source
  // token; administrator supplies a dedicated model-only egress network.
  container='aib-review-'+contractDigest([env.CNB_BUILD_ID,env.CNB_PIPELINE_ID,request.requestDigest]).slice(0,24);
  console.log('Starting isolated OCR review '+request.requestDigest.slice(0,12));
  // CNB default workers are ephemeral: pull the exact approved image each
  // Job, with isolated publisher auth. Never fall back to a tag or pass that
  // auth directory or platform token into the OCR container.
  const dockerAuth=path.join(work,'docker-home');fs.mkdirSync(dockerAuth,{mode:0o700});
  const registryEnv={...minimal,HOME:dockerAuth,DOCKER_CONFIG:dockerAuth};
  if(!request.runner.image.startsWith('docker.cnb.cool/'+request.runner.repo.toLowerCase()+'/'))fail('RUNNER_IMAGE_NOT_OWNED');
  run('docker',['login','docker.cnb.cool','-u','cnb','--password-stdin'],{env:registryEnv,input:env.CNB_TOKEN+'\n'});
  run('docker',['pull',request.runner.image],{env:registryEnv,timeout:120000});
  fs.rmSync(dockerAuth,{recursive:true,force:true});
  const dockerEnv={...minimal,OCR_LLM_TOKEN:modelToken};
  const args=['run','--rm','--name',container,'--pull=never','--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--pids-limit=128','--memory=2g','--network',policy.dockerNetwork,'--tmpfs','/tmp:rw,noexec,nosuid,nodev,size=256m',
    '--user',String(process.getuid())+':'+String(process.getgid()),
    '--mount','type=bind,source='+sourceDir+',target=/repo,readonly',
    '--mount','type=bind,source='+conf+',target=/input,readonly',
    '--mount','type=bind,source='+out+',target=/out',
    '--env','AIB_REVIEW_ISOLATED=1','--env','OCR_LLM_TOKEN','--entrypoint','node',request.runner.image,
    '/opt/aib/providers/ocr/ocr-native.mjs','--mode','run','--request','/input/request.json','--policy','/input/policy.json','--root','/repo','--binary','/opt/ocr/ocr','--out','/out/review-normalized.json'];
  const resultRun=run('docker',args,{env:dockerEnv,timeout:request.budget.wallTimeMs+10000,allowFailure:true});
  const resultFile=path.join(out,'review-normalized.json');
  if(!fs.existsSync(resultFile)||fs.lstatSync(resultFile).isSymbolicLink()||fs.statSync(resultFile).size>4*1024*1024)fail('RUNNER_RESULT_MISSING');
  const result=load(resultFile);
  const manifest=createCnbArtifact(request,result,{runnerRepo:env.CNB_REPO_SLUG,runnerCommit:env.CNB_COMMIT,buildId:env.CNB_BUILD_ID,pipelineId:env.CNB_PIPELINE_ID});
  fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest),{flag:'wx',mode:0o600});
  // Private OCI only. Model claims may contain source fragments: no raw logs,
  // prompt traces, session directory, or candidate code is published.
  const authDir=path.join(work,'oras-home');fs.mkdirSync(authDir,{mode:0o700});
  const orasEnv={...minimal,HOME:authDir,DOCKER_CONFIG:authDir};
  run('oras',['login','oci.cnb.cool','-u','cnb','--password-stdin'],{env:orasEnv,input:env.CNB_TOKEN+'\n'});
  const tag=contractDigest([request.requestDigest,env.CNB_BUILD_ID,env.CNB_PIPELINE_ID]);
  const artifact='oci.cnb.cool/'+request.runner.repo.toLowerCase()+'/aib-review:'+tag;
  const pushed=run('oras',['push',artifact,'manifest.json:application/json','review-normalized.json:application/json'],{cwd:out,env:orasEnv,timeout:120000});
  // Only the immutable OCI manifest digest is reported (no raw CLI output).
  const m=pushed.stdout.match(/(?:^|\n)Digest:\s*(sha256:[a-f0-9]{64})/);
  if(!m)fail('RUNNER_OCI_DIGEST_NOT_OBSERVED');
  console.log(JSON.stringify({requestDigest:request.requestDigest,buildId:env.CNB_BUILD_ID,pipelineId:env.CNB_PIPELINE_ID,artifactRef:artifact.slice(0,artifact.lastIndexOf(':'))+'@'+m[1],providerStatus:result.status}));
  if(resultRun.status!==0||result.status!=='COMPLETE')process.exitCode=1;
}catch(error){console.log(JSON.stringify({status:'BLOCKED',error:/^[A-Z0-9_]+$/.test(error.message)?error.message:'RUNNER_BLOCKED'}));process.exitCode=1;}
finally{
  if(container)spawnSync('docker',['rm','-f',container],{env:minimal,timeout:10000,stdio:'ignore'});
  if(work)fs.rmSync(work,{recursive:true,force:true});
}
