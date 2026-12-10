import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { extractFeatureSpec, validateFeature, featureDigest, featureSourceDigest, featureIds, featureEvidenceRequirements, validateFeatureEvidenceLinks } from '../../plugins/lingmiao-ai-bridge/contracts/feature/validate-feature.mjs';
import { validateFeatureSpecSet } from '../../plugins/lingmiao-ai-bridge/contracts/feature/validate-feature-set.mjs';
import { validateTaskDag, taskPlanDigests } from '../../plugins/lingmiao-ai-bridge/contracts/task/validate-task-dag.mjs';
import { validateEvidenceRecord } from '../../plugins/lingmiao-ai-bridge/contracts/evidence/validate-evidence.mjs';

const plugin=path.resolve(import.meta.dirname,'../../plugins/lingmiao-ai-bridge');
const fence=String.fromCharCode(96).repeat(3);
const fields=['behavior','rules','states','permissions','exceptions','acceptance'];
const spec=()=>({featureRef:'FEAT-42',title:'Submit draft',behavior:['BHV-1: Submit current draft'],rules:['RULE-1: Idempotent'],states:['ST-1: Draft to submitted'],permissions:['PERM-1: Workspace member'],exceptions:['EX-1: Reject stale revision'],acceptance:['AC-1: Submit once','AC-2: Deny stale or foreign revision'],docsImpact:'api',contractVersion:'dev-spec/v1'});
function markdown(value,links) {
  return ['---',...Object.entries(value).flatMap(([k,v])=>Array.isArray(v)?[k+':',...v.map(x=>'  - '+JSON.stringify(x))]:[k+': '+JSON.stringify(v)]),'---','','## Traceability',
    ...(links?[ '<!-- AIB_FEATURE_LINKS_START -->',fence+'json',JSON.stringify(links),fence,'<!-- AIB_FEATURE_LINKS_END -->']:[]),
    ...fields.flatMap(k=>['','## '+k,...value[k].map(x=>'- '+x)]),''].join('\n');
}
function fixture(t) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'aib-spec-links-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const value=spec();
  const boundary={...value,contractVersion:'dev-refine/v1'};
  const docs={featureRef:value.featureRef,contractVersion:'dev-refine/v1',docsImpact:'api',owner:'API owner',affectedPaths:['docs/api.md'],verification:'Run public API acceptance'};
  const files={boundary:path.join(root,'boundary.md'),docsImpact:path.join(root,'docs-impact.json'),spec:path.join(root,'feature-spec.md'),featureMap:path.join(root,'feature-map.md')};
  fs.writeFileSync(files.boundary,markdown(boundary));
  fs.writeFileSync(files.docsImpact,JSON.stringify(docs));
  fs.writeFileSync(files.featureMap,'## FEAT-42 Submit draft\n');
  const links={version:'feature-links/v1',sources:['boundary','docsImpact','featureMap'].map(kind=>({kind,sha256:featureSourceDigest(kind,fs.readFileSync(files[kind],'utf8'))})),
    acceptance:[{id:'AC-1',covers:['BHV-1','RULE-1','ST-1'],evidenceRoute:'business API',profiles:[]},{id:'AC-2',covers:['PERM-1','EX-1'],evidenceRoute:'real API rejection and state check',profiles:[]}],
    retired:[],upstream:[...featureIds(value).keys()].filter(id=>!id.startsWith('AC-')).map(id=>({ref:'boundary#'+id,disposition:'mapped',targets:[id],reason:'Inherited boundary'}))};
  const save=()=>{const body=markdown(value,links);fs.writeFileSync(files.spec,body);return body;};
  const run=()=>validateFeatureSpecSet({files,prototypeBaseline:files.prototype});
  return {root,files,value,links,save,run};
}

test('enhanced Feature links require explicit active acceptance and source coverage',t=>{
  const f=fixture(t), body=f.save();
  const ok=validateFeature(extractFeatureSpec(body),{body,enhanced:true});
  assert.equal(ok.status,'PASS',JSON.stringify(ok.errors));
  assert.equal(ok.associationStatus,'PASS');
  assert.equal(ok.historyStatus,'NOT_RUN');
  assert.equal(ok.specDigest,featureDigest(body));
  const legacy=markdown(f.value);
  assert.equal(validateFeature(f.value,{body:legacy}).associationStatus,'NOT_RUN');
  assert.equal(validateFeature(f.value,{body:legacy,enhanced:true}).status,'FAIL');
  for (const change of [
    l=>l.acceptance[0].covers.push('BHV-999'), l=>l.acceptance[0].covers.pop(),
    l=>l.acceptance[0].evidenceRoute='', l=>l.acceptance.pop(), l=>l.upstream.pop(),
    l=>l.retired.push({id:'AC-1',reason:'reuse'}), l=>l.sources.push(l.sources[0])
  ]) {
    const links=structuredClone(f.links); change(links);
    assert.equal(validateFeature(f.value,{body:markdown(f.value,links)}).status,'FAIL');
  }
  const noDefinition=body.replace('- BHV-1: Submit current draft','~~~text\nBHV-1: Submit current draft\n~~~');
  assert.equal(validateFeature(f.value,{body:noDefinition,enhanced:true}).status,'FAIL');
  const exampleOnly=legacy+'\n~~~text\n'+body.slice(body.indexOf('<!-- AIB_FEATURE_LINKS_START -->'),body.indexOf('<!-- AIB_FEATURE_LINKS_END -->')+'<!-- AIB_FEATURE_LINKS_END -->'.length)+'\n~~~\n';
  assert.equal(validateFeature(f.value,{body:exampleOnly,enhanced:true}).status,'FAIL');
  const duplicate=body+'\n'+body.slice(body.indexOf('<!-- AIB_FEATURE_LINKS_START -->'),body.indexOf('<!-- AIB_FEATURE_LINKS_END -->')+'<!-- AIB_FEATURE_LINKS_END -->'.length)+'\n';
  assert.equal(validateFeature(f.value,{body:duplicate}).status,'FAIL');
});
test('Feature update identifies changed IDs and blocks lost or reused historical IDs',t=>{
  const f=fixture(t),old=f.save();
  f.value.rules[0]='RULE-1: At most one per workspace and revision';
  let body=f.save(), checked=validateFeature(f.value,{body,enhanced:true,previous:old});
  assert.equal(checked.status,'PASS',JSON.stringify(checked));
  assert.deepEqual(checked.changes.changed,['RULE-1']);
  assert.equal(checked.changes.contentChanged,true);
  f.value.rules[0]='RULE-2: Revised rule';
  f.links.acceptance[0].covers[1]='RULE-2';
  f.links.upstream.find(x=>x.targets.includes('RULE-1')).targets=['RULE-2'];
  body=f.save();
  assert.equal(validateFeature(f.value,{body,previous:old}).status,'FAIL');
  f.links.retired.push({id:'RULE-1',reason:'Replaced by RULE-2'});
  body=f.save(); assert.equal(validateFeature(f.value,{body,previous:old}).status,'PASS');
  const retiredVersion=body;
  f.value.rules[0]='RULE-1: Improper reuse'; f.links.acceptance[0].covers[1]='RULE-1';
  f.links.upstream.find(x=>x.targets.includes('RULE-2')).targets=['RULE-1'];
  f.links.retired=[{id:'RULE-2',reason:'Changed'}];
  assert.equal(validateFeature(f.value,{body:f.save(),previous:retiredVersion}).status,'FAIL');
});
test('Feature set binds exact boundary and docs impact and retains legacy paths',t=>{
  const f=fixture(t),body=f.save();
  assert.equal(f.run().status,'PASS',JSON.stringify(f.run()));
  assert.equal(fs.readFileSync(f.files.spec,'utf8'),body);
  const script=path.join(plugin,'contracts/feature/validate-feature-set.mjs');
  const args=[script,'--spec',f.files.spec,'--boundary',f.files.boundary,'--docs-impact',f.files.docsImpact,'--feature-map',f.files.featureMap,'--json'];
  const cli=spawnSync(process.execPath,args,{encoding:'utf8'});assert.equal(cli.status,0,cli.stdout+cli.stderr);
  fs.appendFileSync(f.files.boundary,'\nChanged boundary');
  assert.ok(f.run().issues.some(x=>x.code==='STALE_OR_MISSING_SOURCE'));
  f.links.sources.find(x=>x.kind==='boundary').sha256=featureDigest(fs.readFileSync(f.files.boundary,'utf8'));
  f.value.docsImpact='ops';f.save();
  assert.ok(f.run().issues.some(x=>x.code==='SPEC_DOCS_IMPACT'));
  f.value.docsImpact='api';f.value.featureRef='FEAT-420';f.save();
  assert.ok(f.run().issues.some(x=>x.code==='SPEC_BOUNDARY_IDENTITY'));
  f.value.featureRef='FEAT-42';f.value.rules[0]='RULE-9: Replacement';f.links.acceptance[0].covers[1]='RULE-9';
  f.links.upstream.find(x=>x.targets.includes('RULE-1')).targets=['RULE-9'];f.save();
  assert.ok(f.run().issues.some(x=>x.code==='BOUNDARY_ID_LOST'));
});

function uiFixture(f) {
  const version='prototype-v1';
  const profiles=['pc','mobile-web','wechat-mini-program','dingtalk-mini-program'].map(id=>({id,status:id==='dingtalk-mini-program'?'planned':'in-scope',viewportClasses:['mobile'],restrictions:['approved adapter only'],capabilities:{}}));
  const overlays=['modal','dialog','drawer','popover','toast','confirm','alert','global-error'].map(type=>({id:'OVERLAY-'+type.toUpperCase(),type,status:'required',ownerPageId:'PAGE-ORDERS',trigger:'EVENT-ORDERS-OPEN',visibleState:'STATE-ORDERS-READY',dismissal:'close',focus:'return',tokenRef:'tokens.overlay',platformVariants:{}}));
  const base={contractVersion:'dev-prototype/v1',projectRef:{repository:'example/project',revision:'abc123'},prototypeVersion:version,question:'Choose navigation',entryPoint:{target:'/orders',runCommand:'npm run dev'},
    pages:[{id:'PAGE-ORDERS',purpose:'Review orders',route:'/orders',stateIds:['STATE-ORDERS-EMPTY','STATE-ORDERS-READY']}],
    states:[{id:'STATE-ORDERS-EMPTY',pageId:'PAGE-ORDERS',family:'empty',actions:['EVENT-ORDERS-RETRY']},{id:'STATE-ORDERS-READY',pageId:'PAGE-ORDERS',family:'populated',actions:['EVENT-ORDERS-OPEN']}],
    events:[{id:'EVENT-ORDERS-RETRY',pageId:'PAGE-ORDERS',resultingState:'STATE-ORDERS-READY',feedback:'List loaded'},{id:'EVENT-ORDERS-OPEN',pageId:'PAGE-ORDERS',resultingState:'STATE-ORDERS-READY',feedback:'Opened',reversible:true}],
    responsive:{viewports:[{id:'mobile',class:'mobile'},{id:'tablet',class:'tablet'},{id:'laptop',class:'laptop'},{id:'wide-desktop',class:'wide desktop'}]},
    visual:{hierarchy:'Primary first',tokens:{},components:[],interaction:{},content:{},accessibility:{}},evidence:[{kind:'screenshot',path:'evidence/orders.png'}],approval:{status:'APPROVED',reviewer:'owner',approvedVersion:version,unresolvedQuestions:[]},next:'dev-blueprint',scope:'surface',targetProfiles:profiles,overlayCatalog:overlays};
  const ui={contractVersion:'ui-fidelity/v1',prototypeVersion:version,prototypeBaselineRef:'prototype.json',targetProfiles:profiles,
    implementationRefs:[{pageId:'PAGE-ORDERS',route:'/orders',component:'Orders',stateIds:['STATE-ORDERS-READY'],eventIds:['EVENT-ORDERS-OPEN'],tokenSource:'tokens'}],fixtures:{seed:'seed',contentProfile:'max-labels'},
    replay:{flows:profiles.filter(x=>x.status==='in-scope').map(x=>({id:'FLOW-'+x.id,profile:x.id,pageId:'PAGE-ORDERS',steps:[{eventId:'EVENT-ORDERS-OPEN',expectedStateId:'STATE-ORDERS-READY'}]}))},overlayCatalog:overlays,visualEvidence:profiles.filter(x=>x.status==='in-scope').map(x=>({id:'VE-'+x.id,profile:x.id,viewport:'mobile',baselineRef:'baseline.png',implementationRef:'implementation.png',comparison:'Compare approved visual baseline',status:'NOT_RUN'})),approval:{status:'PENDING'},nativeDialogPolicy:'forbidden'};
  f.files.prototype=path.join(f.root,'prototype.json');f.files.uiFidelity=path.join(f.root,'ui-fidelity.json');
  const write=(kind,value)=>{fs.writeFileSync(f.files[kind],JSON.stringify(value));const entry=f.links.sources.find(x=>x.kind===kind);const sha256=featureSourceDigest(kind,fs.readFileSync(f.files[kind],'utf8'));if(entry)entry.sha256=sha256;else f.links.sources.push({kind,sha256});};
  write('prototype',base);write('uiFidelity',ui);
  f.links.prototype={version,profiles:profiles.map(({id,status})=>({id,status})),refs:['PAGE-ORDERS','STATE-ORDERS-READY','EVENT-ORDERS-OPEN','OVERLAY-TOAST']};
  f.links.acceptance[0].profiles=['pc','mobile-web','wechat-mini-program'];f.links.acceptance[0].prototypeRefs=[...f.links.prototype.refs];f.save();
  return {base,ui,write};
}
test('Feature UI links bind approved prototype, overlay and platform scope without freezing implementation evidence',t=>{
  const f=fixture(t),u=uiFixture(f);
  assert.equal(f.run().status,'PASS',JSON.stringify(f.run()));
  const omitted=f.links.acceptance[0].prototypeRefs.pop();
  assert.equal(validateFeature(f.value,{body:f.save(),enhanced:true}).status,'FAIL');
  f.links.acceptance[0].prototypeRefs.push(omitted);f.save();
  const previous=featureSourceDigest('uiFidelity',JSON.stringify(u.ui));
  u.ui.implementationRefs[0].component='ActualOrders';
  assert.equal(featureSourceDigest('uiFidelity',JSON.stringify(u.ui)),previous);
  fs.writeFileSync(f.files.uiFidelity,JSON.stringify(u.ui));
  assert.equal(f.run().status,'PASS',JSON.stringify(f.run()));
  f.links.prototype.refs.push('OVERLAY-NONEXISTENT');f.links.acceptance[0].prototypeRefs.push('OVERLAY-NONEXISTENT');f.save();
  assert.ok(f.run().issues.some(x=>x.code==='UNKNOWN_SPEC_UI_REFERENCE'));
  f.links.prototype.refs.pop();f.links.acceptance[0].prototypeRefs.pop();f.links.prototype.profiles.find(x=>x.id==='dingtalk-mini-program').status='in-scope';
  f.links.acceptance[0].profiles.push('dingtalk-mini-program');f.save();
  assert.ok(f.run().issues.some(x=>x.code==='PROFILE_SCOPE_MISMATCH'));
  f.links.prototype.profiles.find(x=>x.id==='dingtalk-mini-program').status='planned';f.links.acceptance[0].profiles.pop();
  u.base.approval.status='PENDING';u.write('prototype',u.base);f.save();
  assert.ok(f.run().issues.some(x=>x.code==='STALE_OR_UNAPPROVED_PROTOTYPE'));
});
test('same acceptance IDs cannot make stale DAG or platform evidence current',t=>{
  const f=fixture(t);uiFixture(f);const old=f.save(), digest=featureDigest(old);
  const dag={contract:'dev-tasks/v1',contractVersion:'dev-tasks/v1',tasksRef:'TASKS-42',featureRef:f.value.featureRef,sourceRefs:['spec.md','feature-spec-sha256:'+digest],statusAuthority:'Plane / Agent-OS',createdAt:'2026-11-25T00:00:00Z',tasks:[{taskRef:'TASK-1',result:'Submit',dependsOn:[],risk:'low',acceptanceRef:['AC-1','AC-2'],executionMode:'native',status:'NOT_RUN'}]};
  assert.deepEqual(validateTaskDag(dag,{feature:f.value,featureSpecDigest:digest}),[]);
  assert.ok(validateTaskDag(dag,{feature:f.value}).some(e=>e.includes('downgraded')));
  f.value.rules[0]='RULE-1: Revised idempotency';const body=f.save(),changed=featureDigest(body);
  assert.ok(validateTaskDag(dag,{feature:f.value,featureSpecDigest:changed}).some(e=>e.includes('current Feature Spec')));
  const acceptance=featureEvidenceRequirements(body), sha='a'.repeat(40);
  const records=['pc','mobile-web','wechat-mini-program'].map((targetProfile,i)=>({evidenceId:'EV-'+i,kind:targetProfile==='wechat-mini-program'?'mini-program':'browser',commandOrUrl:'actual host',status:'PASS',sourceRevision:sha,observedAt:'2026-11-25T00:00:00Z',artifacts:['proof.log'],observation:'Observed approved flow',acceptanceRefs:['AC-1','AC-2'],targetProfile,featureSpecDigest:changed}));
  assert.deepEqual(validateFeatureEvidenceLinks(records,{specDigest:changed,acceptance}),[]);
  assert.ok(validateFeatureEvidenceLinks(records.slice(0,2),{specDigest:changed,acceptance}).length);
  assert.ok(validateFeatureEvidenceLinks(records,{specDigest:digest,acceptance}).length);
  assert.deepEqual(validateEvidenceRecord(records[2],{candidate:sha,now:new Date('2026-11-26T00:00:00Z')}),[]);
  assert.ok(validateEvidenceRecord({...records[2],kind:'browser'},{candidate:sha,now:new Date('2026-11-26T00:00:00Z')}).length);
  assert.ok(validateFeatureEvidenceLinks([...records.slice(0,2),{...records[2],kind:'browser'}],{specDigest:changed,acceptance}).length);
});

test('shared clarification routes keep one protocol and stage-specific strategies',()=>{
  const config=JSON.parse(fs.readFileSync(path.join(plugin,'config/aib-routes.json'),'utf8'));
  for (const [name,strategies] of Object.entries({'dev-discover':['quick','socratic','brainstorm','research'],'dev-refine':['quick','socratic','scenario','adversarial','research'],'dev-spec':['synthesis','clarification','reconciliation'],'dev-tasks':['direct-planning','collaborative-planning','reconciliation']})) {
    const route=config.routes.find(x=>x.name===name), interaction=route.interaction;
    assert.equal(interaction.protocol,'protocols/requirement-clarification.md');
    assert.deepEqual(interaction.strategies,strategies);assert.equal(interaction.askTool,'AskUserQuestion');assert.equal(interaction.freeInput,'Other');
    assert.equal(interaction.oneQuestionPerTurn,true);
    assert.match(fs.readFileSync(path.join(plugin,'skills',name,'SKILL.md'),'utf8'),/requirement-clarification\.md/);
  }
  assert.ok(fs.existsSync(path.join(plugin,'protocols/requirement-clarification.md')));
});


test('enhanced installed Task CLI fails closed without retained proof and reports update impact',t=>{
 const f=fixture(t),body=f.save(),digest=featureDigest(body),taskFile=path.join(f.root,'tasks.md'),prior=path.join(f.root,'previous.json'),index=path.join(f.root,'evidence.json');
 const d={contract:'dev-tasks/v1',contractVersion:'dev-tasks/v1',tasksRef:'TASKS-42',featureRef:f.value.featureRef,sourceRefs:['feature-spec.md','feature-spec-sha256:'+digest],statusAuthority:'Plane / Agent-OS',createdAt:'2026-11-25T00:00:00Z',planning:{version:'task-planning/v1',retired:[]},tasks:[{taskRef:'TASK-1',result:'Submit',dependsOn:[],risk:'low',acceptanceRef:['AC-1','AC-2'],executionMode:'native',status:'NOT_RUN',verification:['node --test'],plan:{depth:'light',profileCoverage:[]}}]};
 const save=()=>fs.writeFileSync(taskFile,['---',...['tasksRef','featureRef','contractVersion','sourceRefs','statusAuthority','createdAt'].map(k=>k+': '+JSON.stringify(d[k])),'---','<!-- AIB_TASK_DAG_START -->',fence+'json',JSON.stringify(d),fence,'<!-- AIB_TASK_DAG_END -->',''].join('\n'));
 fs.writeFileSync(prior,JSON.stringify(d));save();
 const cli=path.join(plugin,'contracts/task/validate-task-dag.mjs');
 const run=(...args)=>spawnSync(process.execPath,[cli,'--file',taskFile,'--feature-spec',f.files.spec,'--frontier',...args],{cwd:f.root,encoding:'utf8',env:{...process.env,AIB_PROJECT_ROOT:f.root}});
 let result=run('--previous-dag',prior);assert.equal(result.status,0,result.stdout+result.stderr);assert.deepEqual(JSON.parse(result.stdout).taskChanges.unchanged,['TASK-1']);
 d.tasks[0].result='Submit and deny stale';save();result=run('--previous-dag',prior);assert.equal(result.status,0,result.stdout+result.stderr);assert.deepEqual(JSON.parse(result.stdout).taskChanges.revalidationRequired,['TASK-1']);
 d.tasks[0].status='PASS';d.tasks[0].evidenceRef=['EV-1'];save();result=run();assert.equal(result.status,1,result.stdout+result.stderr);assert.equal(JSON.parse(result.stdout).status,'BLOCKED');
 const record={evidenceId:'EV-1',kind:'unit-test',commandOrUrl:'node --test',status:'PASS',observedAt:'2026-11-25T00:00:00Z',sourceRevision:'b'.repeat(40),artifacts:['test.log'],exitCode:0,acceptanceRefs:['AC-1','AC-2'],featureSpecDigest:digest,taskRef:'TASK-1',taskPlanDigest:taskPlanDigests(d).get('TASK-1')};
 fs.writeFileSync(index,JSON.stringify([record]));result=run('--evidence',index);assert.equal(result.status,0,result.stdout+result.stderr);assert.equal(JSON.parse(result.stdout).frontier.nextRoute,'dev-verify');
 record.taskPlanDigest='c'.repeat(64);fs.writeFileSync(index,JSON.stringify([record]));result=run('--evidence',index);assert.equal(result.status,1);assert.match(result.stdout,/stale task evidence/);
});
