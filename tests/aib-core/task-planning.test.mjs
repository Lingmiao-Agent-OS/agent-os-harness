import test from 'node:test';
import assert from 'node:assert/strict';
import { extractTaskDag, validateTaskDag, taskFrontier, taskPlanDigests, taskEvidenceErrors } from '../../plugins/lingmiao-ai-bridge/contracts/task/validate-task-dag.mjs';

const digest='a'.repeat(64), candidate='b'.repeat(40);
const context={feature:{featureRef:'FEAT-1',acceptance:['AC-1: test','AC-2: other']},acceptanceRefs:['AC-1','AC-2'],featureSpecDigest:digest,featureAcceptance:[{id:'AC-1',profiles:['pc','wechat-mini-program']},{id:'AC-2',profiles:[]}]};
const node=(taskRef,ac,write)=>({taskRef,result:'Deliver '+taskRef,dependsOn:[],risk:'medium',acceptanceRef:[ac],executionMode:'parallel',status:'NOT_RUN',verification:['node --test'],plan:{depth:'standard',profileCoverage:ac==='AC-1'?['pc','wechat-mini-program'].map(targetProfile=>({acceptanceRef:ac,targetProfile})):[],writePaths:[write],readPaths:[],protectedPaths:[],resources:[],consumes:[],produces:[]}});
const make=()=>({contract:'dev-tasks/v1',contractVersion:'dev-tasks/v1',tasksRef:'TASKS-1',featureRef:'FEAT-1',sourceRefs:['feature-spec.md','feature-spec-sha256:'+digest],statusAuthority:'Plane / Agent-OS',createdAt:'2026-11-25T00:00:00Z',planning:{version:'task-planning/v1',retired:[]},tasks:[node('T-1','AC-1','web/'),node('T-2','AC-2','api/')]});
const check=d=>validateTaskDag(d,context);
test('enhanced plan covers exact AC profiles and preserves legacy structural validation',()=>{
 const d=make();assert.deepEqual(check(d),[]);d.tasks[0].plan.profileCoverage.pop();assert.ok(check(d).some(x=>x.includes('uncovered Feature acceptance profile')));
 d.tasks[0].plan.profileCoverage.push({acceptanceRef:'AC-1',targetProfile:'mobile-web'});assert.ok(check(d).some(x=>x.includes('unknown AC/profile')));
});
test('ready frontier distinguishes declared parallel conflicts and logical dependencies',()=>{
 const d=make();assert.deepEqual(taskFrontier(d,context).parallelCandidatePairs,[['T-1','T-2']]);
 d.tasks[1].plan.readPaths=['web/a.ts'];let f=taskFrontier(d,context);assert.deepEqual(f.ready,['T-1','T-2']);assert.deepEqual(f.parallelCandidatePairs,[]);assert.match(f.parallelConflicts[0].reasons.join(),/path conflict/);
 d.tasks[1].plan.readPaths=[];d.tasks[0].plan.resources=['db:test'];d.tasks[1].plan.resources=['DB:TEST'];assert.match(taskFrontier(d,context).parallelConflicts[0].reasons.join(),/exclusive resource/);
 d.tasks[0].plan.produces=['export-api'];d.tasks[1].plan.consumes=['export-api'];assert.ok(check(d).some(x=>x.includes('producer dependency')));
 d.tasks[1].dependsOn=['T-1'];assert.deepEqual(check(d),[]);assert.deepEqual(taskFrontier(d,context).longestDependencyChain,['T-1','T-2']);
 d.tasks[0].plan.writePaths=['../outside'];assert.ok(check(d).some(x=>x.includes('unsafe writePaths')));
});
test('enhanced history preserves retired IDs and rejects downgrade',()=>{
 const old=make(),d=structuredClone(old);d.tasks[1].taskRef='T-3';assert.ok(validateTaskDag(d,{...context,previousDag:old}).some(x=>x.includes('historical task ID')));
 d.planning.retired=[{taskRef:'T-2',reason:'replaced',replacedBy:['T-3']}];assert.deepEqual(validateTaskDag(d,{...context,previousDag:old}),[]);
 const later=structuredClone(d);later.tasks[1].taskRef='T-2';assert.ok(validateTaskDag(later,{...context,previousDag:d}).length);
 delete later.planning;for(const t of later.tasks)delete t.plan;assert.ok(validateTaskDag(later,{...context,previousDag:d}).some(x=>x.includes('downgraded')));
});
test('completed enhanced task needs actual retained evidence bound to task and transitive plan',()=>{
 const d=make();d.tasks[1].dependsOn=['T-1'];d.tasks[0].status='PASS';d.tasks[0].evidenceRef=['EV-1'];
 assert.equal(taskFrontier(d,context).status,'BLOCKED');
 const record={evidenceId:'EV-1',kind:'unit-test',commandOrUrl:'node --test',status:'PASS',observedAt:'2026-11-25T00:00:00Z',sourceRevision:candidate,artifacts:['test.log'],exitCode:0,acceptanceRefs:['AC-1'],featureSpecDigest:digest,taskRef:'T-1',taskPlanDigest:taskPlanDigests(d).get('T-1')};
 const options={...context,records:[record],now:new Date('2026-11-26T00:00:00Z')};
 assert.deepEqual(taskFrontier(d,options).ready,['T-2']);assert.deepEqual(taskEvidenceErrors(d,[record],{candidate,now:options.now}),[]);
 assert.ok(taskEvidenceErrors(d,[record],{candidate:'c'.repeat(40),now:options.now}).length);
 assert.ok(taskEvidenceErrors(d,[record],{candidate,requireProfiles:true,now:options.now}).some(x=>x.includes('wechat-mini-program')));
 const platformRecords=['pc','wechat-mini-program'].map((targetProfile,i)=>({...record,evidenceId:'EV-P'+i,targetProfile,kind:targetProfile==='pc'?'browser':'mini-program',observation:'Observed approved platform flow'}));
 d.tasks[0].evidenceRef=['EV-1',...platformRecords.map(x=>x.evidenceId)];
 assert.deepEqual(taskEvidenceErrors(d,[record,...platformRecords],{candidate,requireProfiles:true,now:options.now}),[]);
 d.tasks[0].evidenceRef=['EV-1'];
 const before=taskPlanDigests(d).get('T-2');d.tasks[0].result='changed';assert.notEqual(taskPlanDigests(d).get('T-2'),before);assert.equal(taskFrontier(d,options).status,'BLOCKED');
});
test('human gates stay gated and only matching current approval is a candidate',()=>{
 const d=make(),t=d.tasks[0];t.risk='high';t.executionMode='human-gated';
 assert.ok(check(d).some(x=>x.includes('review gate')));
 Object.assign(t.plan,{riskRationale:'migration',reviewGate:'independent review',gate:{scope:'apply migration',reason:'irreversible'}});
 assert.deepEqual(taskFrontier(d,context).gated,['T-1']);
 t.approval={scope:'apply migration',approvedBy:'owner',authorityRef:'approval-1',approvedAt:'2026-11-25T00:00:00Z',featureSpecDigest:digest,taskPlanDigest:taskPlanDigests(d).get('T-1'),candidate,expiresAt:'2026-11-27T00:00:00Z'};
 const options={...context,candidate,now:new Date('2026-11-26T00:00:00Z')};
 assert.deepEqual(taskFrontier(d,options).approvalCandidates,['T-1']);assert.deepEqual(taskFrontier(d,{...options,candidate:'c'.repeat(40)}).approvalCandidates,[]);
 assert.deepEqual(taskFrontier(d,{...options,now:new Date('2026-11-28T00:00:00Z')}).approvalCandidates,[]);
 t.approval.scope='different';assert.equal(taskFrontier(d,options).status,'BLOCKED');
});
test('enhanced Markdown rejects mismatched frontmatter and duplicate authority',()=>{
 const d=make(),keys=['tasksRef','featureRef','contractVersion','sourceRefs','statusAuthority','createdAt'];
 const text='---\n'+keys.map(k=>k+': '+JSON.stringify(d[k])).join('\n')+'\n---\n<!-- AIB_TASK_DAG_START -->\n```json\n'+JSON.stringify(d)+'\n```\n<!-- AIB_TASK_DAG_END -->\n';
 assert.deepEqual(extractTaskDag(text),d);assert.throws(()=>extractTaskDag(text.replace('featureRef: "FEAT-1"','featureRef: "FEAT-2"')),/FRONTMATTER_MISMATCH/);
});


test('load-bearing implementation scope invalidates task and dependent evidence while explanatory notes do not',()=>{
 const d=make();d.tasks[1].dependsOn=['T-1'];d.tasks[0].scope='Reuse permission check; preserve idempotency.';
 const before=taskPlanDigests(d);
 d.tasks[0].notes='Explanatory comment only';
 assert.deepEqual(taskPlanDigests(d),before);
 d.tasks[0].scope='Reuse permission check; preserve idempotency and tenant isolation.';
 const after=taskPlanDigests(d);
 assert.notEqual(after.get('T-1'),before.get('T-1'));
 assert.notEqual(after.get('T-2'),before.get('T-2'));
});


test('frontier rejects task evidence bound to a stale candidate SHA',()=>{
 const d=make();d.tasks[0].status='PASS';d.tasks[0].evidenceRef=['EV-STALE'];
 const record={evidenceId:'EV-STALE',kind:'unit-test',commandOrUrl:'node --test',status:'PASS',observedAt:'2026-11-25T00:00:00Z',sourceRevision:candidate,artifacts:['test.log'],exitCode:0,acceptanceRefs:['AC-1'],featureSpecDigest:digest,taskRef:'T-1',taskPlanDigest:taskPlanDigests(d).get('T-1')};
 const stale={...context,records:[record],candidate:'c'.repeat(40),now:new Date('2026-11-26T00:00:00Z')};
 const frontier=taskFrontier(d,stale);
 assert.equal(frontier.status,'BLOCKED');
 assert.match(frontier.errors.join('\\n'),/stale|missing|invalid/i);
});
