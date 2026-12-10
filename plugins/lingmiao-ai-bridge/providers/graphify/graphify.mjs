import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { runtimePath, projectGitEnvironment } from '../../scripts/lib/project-storage.mjs';
import { projectIdentity, gitBytes, worktreeChanges } from '../../scripts/lib/project-git.mjs';

export const graphifyPin='0.9.114';
function binary(env) {
  for(const dir of (env.PATH||'').split(path.delimiter)) {
    if(!path.isAbsolute(dir)) continue;
    const candidate=path.join(dir,process.platform==='win32'?'graphify.exe':'graphify');
    try {if(fs.statSync(candidate).isFile()){fs.accessSync(candidate,fs.constants.X_OK);return fs.realpathSync(candidate);}} catch {}
  }
  return null;
}
const localEnv=env=>Object.fromEntries(Object.entries(projectGitEnvironment(env)).filter(([k])=>!/(?:TOKEN|API.?KEY|SECRET|PASSWORD|CREDENTIAL)/i.test(k)));
function invoke(exe,args,root,env,timeout) {
  return spawnSync(exe,args,{cwd:root,env:localEnv(env),shell:false,windowsHide:true,encoding:'utf8',timeout,maxBuffer:4*1024*1024,stdio:['ignore','pipe','pipe']});
}
export function inspectGraphify({root,env=process.env}={}) {
  const exe=binary(env);
  const info={component:'graphify',expectedVersion:graphifyPin,hostVerification:'NOT_RUN',graphGenerated:false};
  if(!exe) return {...info,ok:false,status:'unavailable',reason:'Graphify is not installed; use native source analysis.'};
  const run=invoke(exe,['--version'],root,env,5000);
  const version=(run.stdout||'').match(/\b\d+\.\d+\.\d+\b/)?.[0];
  if(run.error||run.status!==0||version!==graphifyPin) return {...info,ok:false,status:'unavailable',reason:'Graphify version probe failed or does not match the reviewed pin.'};
  return {...info,ok:true,status:'available',version,exe,reason:'Pinned Graphify CLI available; extraction not run.'};
}
export function manageGraphify({context,operation='check',confirm=false,env=process.env}) {
  const root=context.root, common={component:'graphify',operation,executed:false,changed:false};
  const inspection=inspectGraphify({root,env});
  if(operation==='check') return {...common,status:inspection.status,error:!inspection.ok,inspection,reason:inspection.reason};
  if(operation!=='analyze') return {...common,status:'not_implemented',error:true,reason:'Graphify installation, upgrade and removal are not automated.'};
  const plan={mode:'local-code-only',scope:'current clean project',output:'.aib-runtime/graphify/<run>/graphify-out/graph.json',
    version:graphifyPin,semanticExtraction:'NOT_RUN',clustering:'NOT_RUN'};
  if(!inspection.ok) return {...common,status:'blocked',error:true,inspection,plan,reason:inspection.reason};
  if(!confirm) return {...common,status:'planned',plan,inspection,reason:'Explicit --confirm is required for graph extraction.'};
  let executed=false;
  try {
    const id=projectIdentity(root);
    if(worktreeChanges(id.root).length) throw new Error('GRAPHIFY_DIRTY_SOURCE');
    gitBytes(id.root,['check-ignore','-q','--','.aib-runtime/graphify/probe/graphify-out/graph.json']);
    if(gitBytes(id.root,['ls-files','-z','--','.aib-runtime/graphify']).length) throw new Error('GRAPHIFY_TRACKED_RUNTIME');
    const base=runtimePath(id.root,'graphify');
    fs.mkdirSync(base,{recursive:true,mode:0o700});
    const output=fs.mkdtempSync(path.join(base,'run-'));
    executed=true;
    const run=invoke(inspection.exe,['extract',id.root,'--code-only','--no-cluster','--out',output],id.root,env,120000);
    if(run.error||run.status!==0) throw new Error('GRAPHIFY_EXECUTION_FAILED');
    const graph=runtimePath(id.root,'graphify',path.basename(output),'graphify-out','graph.json');
    const st=fs.lstatSync(graph);
    if(!st.isFile()||st.isSymbolicLink()||st.size>32*1024*1024||!st.size) throw new Error('GRAPHIFY_OUTPUT_INVALID');
    const bytes=fs.readFileSync(graph);
    const value=JSON.parse(bytes.toString('utf8'));
    if(!Array.isArray(value.nodes)||!value.nodes.length||!Array.isArray(value.edges||value.links)) throw new Error('GRAPHIFY_OUTPUT_INVALID');
    if(projectIdentity(id.root).head!==id.head||worktreeChanges(id.root).length) throw new Error('GRAPHIFY_SOURCE_DRIFT');
    return {...common,status:'PASS',executed:true,changed:true,inspection,plan,reason:'Local graph artifact observed; semantic completeness and live host acceptance are not certified.',
      sourceCommit:id.head,worktreeId:id.worktreeId,generatedAt:new Date().toISOString(),graphPath:path.relative(id.root,graph).split(path.sep).join('/'),
      graphDigest:createHash('sha256').update(bytes).digest('hex'),semanticExtraction:'NOT_RUN',reportStatus:'NOT_RUN',hostVerification:'NOT_RUN'};
  } catch(e) {return {...common,status:'blocked',error:true,executed,changed:executed,inspection,plan,reason:/^GRAPHIFY_[A-Z_]+$/.test(e.message)?e.message:'GRAPHIFY_SOURCE_OR_RUNTIME_UNAVAILABLE'};}
}
