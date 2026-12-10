import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseContractJSON } from '../../../scripts/lib/contract-json.mjs';
import { projectGitEnvironment } from '../../../scripts/lib/project-storage.mjs';

const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const keys=(v,allowed)=>object(v)&&Object.keys(v).every(k=>allowed.includes(k));
const slug=v=>typeof v==='string'&&/^[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)+$/.test(v)&&v.split('/').every(x=>x!=='.'&&x!=='..');
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const image=v=>typeof v==='string'&&/^docker\.cnb\.cool\/[a-z0-9._/-]+@sha256:[a-f0-9]{64}$/.test(v)&&v.split('/').every(x=>x!=='.'&&x!=='..');
const bounded=(v,max)=>Number.isSafeInteger(v)&&v>0&&v<=max;
const within=(parent,child)=>child===parent||child.startsWith(parent+path.sep);
const setupGuide='providers/ocr/cnb-runner/README.md';

// The identity is derived from the current repository, not guessed from the
// runner slug or an inherited Git directory. Credentials in a URL are rejected
// rather than printed or silently copied into any runner configuration.
export function reviewRepositoryId(value){
  if(typeof value!=='string'||/[\r\n\0\\%]/.test(value)||/(?:\/|:)\.{1,2}(?:\/|$)/.test(value))return null;
  const scp=value.match(/^git@(github\.com|cnb\.cool):([^?#]+)$/);
  let host,pathname;
  if(scp){[,host,pathname]=scp;}
  else{
    try{
      const u=new URL(value);
      if(!['https:','ssh:'].includes(u.protocol)||u.password||u.port||u.search||u.hash||
        (u.protocol==='https:'&&u.username)||(u.protocol==='ssh:'&&u.username!=='git'))return null;
      host=u.hostname;pathname=u.pathname.replace(/^\/+/,'');
    }catch{return null;}
  }
  pathname=pathname.replace(/\/$/,'').replace(/\.git$/,'');
  return ['github.com','cnb.cool'].includes(host)&&slug(pathname)?host+'/'+pathname:null;
}
function currentProject(context,env){
  const r=spawnSync('git',['-C',context.root,'config','--local','--get','remote.origin.url'],
    {env:projectGitEnvironment(env),encoding:'utf8',timeout:5000,maxBuffer:65536,stdio:['ignore','pipe','ignore'],shell:false,windowsHide:true});
  if(r.status!==0||r.error)return null;
  return reviewRepositoryId(r.stdout.trim());
}
function validEndpoint(value){
  try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&!u.port||false;}catch{return false;}
}
// Host policy is deliberately smaller than the runner policy. It contains
// identifiers and limits only, never tokens, secret values, arbitrary commands,
// credential paths, or the runner's security attestations.
export function reviewRunnerPolicyErrors(policy){
  if(!keys(policy,['contract','enabled','runner','projects'])||policy.contract!=='aib-review-runner-policy/v1'||
    typeof policy.enabled!=='boolean'||!keys(policy.runner,['repo','commit','image'])||!slug(policy.runner.repo)||
    !sha(policy.runner.commit)||!image(policy.runner.image)||!object(policy.projects)||!Object.keys(policy.projects).length)return ['REVIEW_RUNNER_POLICY_SHAPE'];
  if(!policy.runner.image.startsWith('docker.cnb.cool/'+policy.runner.repo.toLowerCase()+'/'))return ['REVIEW_RUNNER_IMAGE_NOT_OWNED'];
  for(const [id,project] of Object.entries(policy.projects)){
    if(!['github.com/','cnb.cool/'].some(prefix=>id.startsWith(prefix)&&slug(id.slice(prefix.length)))||
       !keys(project,['enabled','model','protocol','modelEndpoint','maxTokensBudget','maxConcurrency','maxWallTimeMs'])||
       typeof project.enabled!=='boolean'||typeof project.model!=='string'||!project.model.trim()||project.model.length>200||/[\r\n\0]/.test(project.model)||
       !['openai','anthropic','openai-responses'].includes(project.protocol)||!validEndpoint(project.modelEndpoint)||
       !bounded(project.maxTokensBudget,10000000)||!bounded(project.maxConcurrency,8)||!bounded(project.maxWallTimeMs,480000))return ['REVIEW_RUNNER_PROJECT_POLICY_INVALID'];
  }
  return [];
}
function policyPath(context,env){
  const value=env.AIB_REVIEW_RUNNER_POLICY||path.join(context.dataDir,'providers','review-runner','host-policy.json');
  if(!path.isAbsolute(value)||/[\r\n\0]/.test(value))throw Error('REVIEW_RUNNER_POLICY_PATH_INVALID');
  const file=path.resolve(value);
  // Do not use an untrusted project policy or a symlink to one. Inspect each
  // existing path component, with realpath at the nearest existing ancestor.
  // macOS /var and /tmp can be system aliases; resolve the ancestor, then
  // refuse symlink files and symlinks inside the private policy directory.
  const parent=path.dirname(file);
  let ancestor=parent;
  while(!fs.existsSync(ancestor)&&ancestor!==path.dirname(ancestor))ancestor=path.dirname(ancestor);
  const realAncestor=fs.realpathSync(ancestor),resolved=path.resolve(realAncestor,path.relative(ancestor,file));
  const root=fs.realpathSync(context.root);
  if(within(root,resolved)||within(root,file))throw Error('REVIEW_RUNNER_POLICY_IN_PROJECT');
  const git=spawnSync('git',['-C',realAncestor,'rev-parse','--is-inside-work-tree'],{env:projectGitEnvironment(env),encoding:'utf8',timeout:3000,maxBuffer:4096,stdio:['ignore','pipe','ignore'],shell:false,windowsHide:true});
  if(git.status===0&&git.stdout.trim()==='true')throw Error('REVIEW_RUNNER_POLICY_IN_GIT');
  for(const target of [parent,file]){
    try{if(fs.lstatSync(target).isSymbolicLink())throw Error('REVIEW_RUNNER_POLICY_SYMLINK');}
    catch(error){if(error.code!=='ENOENT')throw error;}
  }
  return file;
}
function readPolicy(file){
  try{
    const st=fs.lstatSync(file);
    if(!st.isFile()||st.isSymbolicLink()||st.size>128*1024||
       (process.platform!=='win32'&&((st.mode&0o077)!==0||(typeof process.getuid==='function'&&st.uid!==process.getuid()))))throw Error('REVIEW_RUNNER_POLICY_NOT_PRIVATE');
    const fd=fs.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));
    try{
      const actual=fs.fstatSync(fd);
      if(actual.ino!==st.ino||actual.dev!==st.dev||actual.size!==st.size||!actual.isFile())throw Error('REVIEW_RUNNER_POLICY_CHANGED');
      return parseContractJSON(fs.readFileSync(fd,'utf8'));
    }finally{fs.closeSync(fd);}
  }catch(error){if(error.code==='ENOENT')return null;throw Error('REVIEW_RUNNER_POLICY_UNREADABLE_OR_UNSAFE');}
}
export function reviewRunnerSetupPlan(context,{inspection,operation='install'}={}){
  return {
    kind:'agent-guided-review-runner-setup/v1',operation,scope:'one explicitly approved private CNB runner repository; no dedicated machine by default',
    requiresScopedApproval:true,agentHandoff:true,guide:path.join(context.pluginRoot,setupGuide),
    templates:{
      pipeline:path.join(context.pluginRoot,'providers/ocr/cnb-runner/cnb.yml.example'),
      runnerPolicy:path.join(context.pluginRoot,'providers/ocr/cnb-runner/runner-policy.example.json'),
      hostPolicy:path.join(context.pluginRoot,'providers/ocr/cnb-runner/host-policy.example.json'),
      innerImage:path.join(context.pluginRoot,'providers/ocr/cnb-runner/Dockerfile.ocr.example'),
      outerImage:path.join(context.pluginRoot,'providers/ocr/cnb-runner/Dockerfile.outer.example')
    },
    policyFile:inspection?.policyFile??null,repositoryId:inspection?.repositoryId??null,
    runner:inspection?.runner??null,suggestedRepositoryName:'aib-review-runner',
    steps:[
      {id:'discover',owner:'host Agent',action:'Check CNB CLI/auth and existing private runner with explicit target; never infer missing repo from 403/404. Reuse if already present.'},
      {id:'authorize',owner:'user/admin',action:'Confirm target organization/repo, source projects, pinned images, model endpoint/protocol/model, token budget, private artifact permissions, and exact mutations. Do not request secret values in chat.'},
      {id:'prepare',owner:'host Agent + cnb-setup',action:'Create or reuse the approved private repo using verified official CLI; stage trusted templates only in its clean checkout. Build/publish fixed inner/outer images and inspect their immutable digests. No business source is uploaded.'},
      {id:'secrets',owner:'user/admin',action:'Use protected CNB secret imports and per-project read-only source/model credentials. Verify trigger caller permission, secret immutability, runner isolation, egress and private OCI access; do not disable safeguards.'},
      {id:'configure',owner:'host Agent',action:'After confirming actual runner main SHA, write only non-secret host policy outside Git, mode 0600; compare existing policy and preserve unrelated projects. Do not auto-enable unverified runner.'},
      {id:'smoke',owner:'host Agent + dev-review',action:'After separate bounded model/cost approval, submit a harmless committed synthetic fixture; collect actual OCI artifact by digest, verify candidate and coverage via cnb-review.mjs. Only real smoke evidence may justify enabling remote Review.'},
      {id:'recheck',owner:'Doctor + host Agent',action:'Run component check again; report actual observations and remaining NOT_RUN/BLOCKED surfaces. Keep the old approved pin on failed upgrade; do not auto-delete remote repos, images, credentials or artifacts.'}
    ],
    preserve:'No cloud resources, secret files, git remotes, product repo, host settings or formal review state are changed by this Doctor command.',
    fallback:'Continue native host/delegation Review when allowed. Do not require OCR Native, CNB, local Docker or a self-hosted machine.'
  };
}
async function jsonResponse(response){
  if(!response.ok){await response.body?.cancel();return null;}
  if(!response.body)throw Error('NO_BODY');
  const reader=response.body.getReader();let size=0;const chunks=[];
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>256*1024)throw Error('RESPONSE_TOO_LARGE');chunks.push(Buffer.from(value));}}
  finally{await reader.cancel().catch(()=>{});}
  return parseContractJSON(Buffer.concat(chunks).toString('utf8'));
}
// Explicit read-only OpenAPI observation for a configured runner. No remote
// writes, paid model calls, repo code reads, stored CNB credentials extraction,
// redirects, or arbitrary endpoints. If only CLI login is available, the Agent
// uses the verified official CLI and retains observations instead.
export async function probeReviewRunner(runner,{env=process.env,fetcher=fetch}={}){
  if(!slug(runner?.repo)||!sha(runner?.commit))return {status:'BLOCKED',reason:'invalid runner identity'};
  if(!env.CNB_TOKEN||!env.CNB_TOKEN.trim())return {status:'NOT_RUN',reason:'No scoped CNB_TOKEN for explicit API read; use verified logged-in CNB CLI.'};
  const url='https://api.cnb.cool/'+runner.repo.split('/').map(encodeURIComponent).join('/');
  const get=async suffix=>{
    const response=await fetcher(url+suffix,{method:'GET',headers:{Authorization:'Bearer '+env.CNB_TOKEN,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(5000)});
    const value=await jsonResponse(response);
    return {code:response.status,value};
  };
  try{
    const info=await get('');
    if(info.code!==200)return {status:'BLOCKED',httpStatus:info.code,reason:'Runner access not confirmed; do not infer repository absence from denial.'};
    const expectedUrl='https://cnb.cool/'+runner.repo;
    if(info.value?.private!==true||info.value?.visibility&&info.value.visibility!=='private'||
      info.value?.default_branch!=='main'||info.value?.html_url!==expectedUrl)return {status:'BLOCKED',reason:'Private main runner identity/visibility not confirmed.'};
    const branch=await get('/-/git/branches/main');
    if(branch.code!==200)return {status:'BLOCKED',httpStatus:branch.code,reason:'Runner main pin could not be observed.'};
    if(branch.value?.name!=='main'||branch.value?.commit?.sha!==runner.commit)return {status:'BLOCKED',reason:'Runner main differs from approved SHA or response shape is unsupported.'};
    return {status:'PASS',scope:'private-repository-and-main-pin-only',remoteExecution:'NOT_RUN',reason:'Authenticated private repository and main SHA observed; Docker, gateway, permissions and actual smoke still require acceptance.'};
  }catch{return {status:'BLOCKED',reason:'CNB read-only probe unavailable or returned invalid data.'};}
}

export async function inspectReviewRunner({context,env=process.env,cnbCli,probe=false,explicit=false,fetcher=fetch}){
  const base={component:'review-runner',ok:false,optional:true,configured:false,probe:'NOT_RUN',remoteExecution:'NOT_RUN',
    checks:{cli:cnbCli?.ok?'PASS':'BLOCKED',policy:'NOT_RUN',project:'NOT_RUN',remote:'NOT_RUN',images:'NOT_RUN',secrets:'NOT_RUN',isolation:'NOT_RUN',smoke:'NOT_RUN'},repositoryId:currentProject(context,env)};
  let file,policy;
  try{file=policyPath(context,env);base.policyFile=file;policy=readPolicy(file);}
  catch{return {...base,status:'BLOCKED',reason:'Runner policy must be a private, valid, non-symlinked JSON file outside Git. No changes attempted.'};}
  if(!policy)return {...base,status:explicit||env.AIB_REVIEW_RUNNER_POLICY?'SETUP_REQUIRED':'NOT_RUN',needsSetup:Boolean(explicit||env.AIB_REVIEW_RUNNER_POLICY),reason:'Optional remote Review is not configured. Host Review remains available.'};
  if(reviewRunnerPolicyErrors(policy).length)return {...base,status:'BLOCKED',needsSetup:true,reason:'Runner policy contains invalid or unsupported fields; inspect privately. No policy contents emitted.'};
  base.configured=true;base.runner={...policy.runner};base.checks.policy='PASS';
  if(!policy.enabled)return {...base,status:'NOT_RUN',needsSetup:explicit,reason:'Remote Review policy disabled; not an error for host-only review.'};
  if(!base.repositoryId||!Object.hasOwn(policy.projects,base.repositoryId)||policy.projects[base.repositoryId].enabled!==true)return {...base,status:'BLOCKED',needsSetup:true,reason:'Current origin is not an enabled project in the approved host policy.'};
  base.checks.project='PASS';
  if(!cnbCli?.ok)return {...base,status:'BLOCKED',needsSetup:true,reason:'Install or repair official CNB CLI using Doctor first.'};
  if(probe){
    const remote=await probeReviewRunner(base.runner,{env,fetcher});base.remote=remote;base.checks.remote=remote.status;base.probe=remote.status;
    if(remote.status==='BLOCKED')return {...base,status:'BLOCKED',needsSetup:true,reason:remote.reason};
  }
  return {...base,status:'NOT_RUN',needsSetup:false,configurationReady:true,reason:'Local configuration is valid. Actual private runner, isolation, model and artifact smoke need live acceptance; no job started.'};
}
export async function manageReviewRunner({context,operation='check',confirm=false,probe=false,env=process.env,cnbCli}){
  const common={component:'review-runner',operation,changed:false,executed:false};
  const inspection=await inspectReviewRunner({context,env,cnbCli,probe:operation==='check'&&probe,explicit:true});
  if(operation==='check')return {...common,status:inspection.status,error:inspection.status==='BLOCKED',inspection,plan:inspection.needsSetup?reviewRunnerSetupPlan(context,{inspection}):undefined,reason:inspection.reason};
  if(!['install','repair','upgrade'].includes(operation))return {...common,status:'BLOCKED',error:true,reason:'Shared runner removal is an explicit administrator operation; Doctor does not delete cloud resources.'};
  return {...common,status:'planned',inspection,plan:reviewRunnerSetupPlan(context,{inspection,operation}),
    // Confirmation here requests the Agent handoff, not a blanket cloud write.
    handoff:confirm?'agent-setup':'preview',reason:confirm?'Agent must show and obtain scoped approval before any cloud writes or paid smoke. No resources were created by Doctor.':'Review Runner setup is optional; preview the scoped plan before handing it to the host Agent.'};
}
