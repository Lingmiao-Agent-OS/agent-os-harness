import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { requiredVisualCases, compareVisualCases, compareVisualLoop, verifyVisualLoopBundle, writeVisualManifest, captureVisualState, writeVisualReport, validateVisualReview } from '../../plugins/lingmiao-ai-bridge/contracts/ui/visual-fidelity-loop.mjs';

const sha=x=>createHash('sha256').update(x).digest('hex');
const prototypeVersion='prototype-v1',candidate='a'.repeat(40);
const scenario={pageId:'PAGE-HOME',stateId:'STATE-HOME-OPEN',profile:'pc',viewportClass:'desktop'};
const styles=Object.fromEntries(['display','position','fontSize','lineHeight','fontWeight','color','backgroundColor','borderRadius','gap','padding'].map(k=>[k,'test']));
const metrics={width:1,height:1,dpr:1,scrollX:0,scrollY:0,overflow:0,locale:'zh-CN',timezone:'UTC',colorScheme:'light'};
const environment={browser:'chromium',version:'test',platform:'test',arch:'test',targetKind:'loopback'};
// A real 1×1 PNG used only to exercise artifact integrity, not browser evidence.
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=','base64');
const makeCase=()=>({...scenario,observation:'synthetic test state',metrics:{...metrics},environment:{...environment},regions:[{id:'layout',mode:'fixed',rect:{x:0,y:0,width:100,height:30},style:{...styles}}],images:{viewport:{path:'viewport.png',width:1,height:1,sha256:sha(png)},full:{path:'full.png',width:1,height:1,sha256:sha(png)}}});
function fixture(t) {
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'aib-visual-loop-')); t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const contract={contractVersion:'ui-fidelity/v1',prototypeVersion,fixtures:{seed:'synthetic',contentProfile:'small'},targetProfiles:[{id:'pc',status:'in-scope',viewportClasses:['desktop']},{id:'mobile-web',status:'planned',viewportClasses:['mobile']}],implementationRefs:[{pageId:scenario.pageId,stateIds:[scenario.stateId]}]};
  const bundle={schemaVersion:'aib.visual-loop/v1',contractRef:'contract.json',prototypeBaselineRef:'baseline.json',baselineManifestRef:'prototype/manifest.json',candidateManifestRef:'implementation/manifest.json',reviewRef:'review.json'};
  function write(ref,value){fs.writeFileSync(path.join(root,ref),JSON.stringify(value));}
  function manifest(phase,cases,rev){const dir=path.join(root,phase);fs.mkdirSync(dir,{recursive:true});for(const c of cases)for(const img of Object.values(c.images))fs.writeFileSync(path.join(dir,img.path),png);fs.rmSync(path.join(dir,'manifest.json'),{force:true});return writeVisualManifest(dir,{phase,prototypeVersion,sourceRevision:rev,fixtures:contract.fixtures,cases});}
  const b=manifest('prototype',[makeCase()],'b'.repeat(40));manifest('implementation',[makeCase()],candidate);
  const baseline={prototypeVersion,states:[{id:scenario.stateId,pageId:scenario.pageId}],approval:{status:'APPROVED',approvedVersion:prototypeVersion,reviewer:'test owner',visualManifestSha256:b.sha256}};
  write('contract.json',contract);write('baseline.json',baseline);write('visual-loop.json',bundle);
  const options={root,bundle,contract,baseline,candidate};
  function compare(){return compareVisualLoop(options);}
  function review(result=compare()){write('review.json',{reportSha256:result.reportSha256,reviewer:'test reviewer',reviewerKind:'agent',cases:result.report.cases.map(c=>({id:c.id,status:'PASS',observation:'synthetic test'}))});}
  function verify(phase='verify',sha=candidate){return verifyVisualLoopBundle({root,bundleRef:'visual-loop.json',candidate:sha,phase});}
  return {root,contract,bundle,baseline,manifest,write,compare,review,verify};
}

test('coverage derives every in-scope web page/state/viewport, not captures',()=>{
  const contract={targetProfiles:[{id:'pc',status:'in-scope',viewportClasses:['desktop','wide']},{id:'mobile-web',status:'in-scope',viewportClasses:['mobile']},{id:'wechat-mini-program',status:'in-scope',viewportClasses:['mobile']}],implementationRefs:[{pageId:'PAGE-A',stateIds:['STATE-A','STATE-B']},{pageId:'PAGE-B',stateIds:['STATE-C']}]};
  assert.equal(requiredVisualCases(contract).length,9);
  contract.implementationRefs[0].stateIds.push('STATE-A');assert.throws(()=>requiredVisualCases(contract),/DUPLICATE/);
});
test('geometry detects missing anchors, drift, overflow and fixed versus flow height',()=>{
  const b=makeCase(),a=makeCase();assert.deepEqual(compareVisualCases(b,a),[]);
  a.regions[0].rect.x=17;a.metrics.overflow=3;
  assert.deepEqual(compareVisualCases(b,a).filter(x=>x.severity==='FAIL').map(x=>x.metric),['overflow','x']);
  a.regions=[];assert.ok(compareVisualCases(b,a).some(x=>x.metric==='missing'));
  const c=makeCase();b.regions[0].mode=c.regions[0].mode='flow';c.regions[0].rect.height=200;assert.equal(compareVisualCases(b,c)[0].severity,'REVIEW');
});
test('build uses approved manifest only, verify requires explicit reviewed pairs',t=>{
  const f=fixture(t);assert.equal(f.verify('build').gateStatus,'PASS');
  fs.rmSync(path.join(f.root,'implementation'),{recursive:true});assert.equal(f.verify('build').gateStatus,'PASS');
  f.manifest('implementation',[makeCase()],candidate);
  const result=f.compare();assert.equal(result.report.status,'PASS');assert.equal(result.report.visualAcceptance,false);
  assert.throws(()=>f.verify(),/ENOENT/);f.review(result);assert.equal(f.verify().gateStatus,'PASS');
  writeVisualReport({root:f.root,bundle:f.bundle,outDir:path.join(f.root,'report'),result});assert.equal(fs.readdirSync(path.join(f.root,'report')).length,6);
});
test('missing required state or viewport blocks, not a platform-level PASS',t=>{
  const f=fixture(t);f.contract.implementationRefs[0].stateIds.push('STATE-OTHER');f.baseline.states.push({id:'STATE-OTHER',pageId:scenario.pageId});
  assert.throws(()=>f.compare(),/MISSING_APPROVED_BASELINE/);
  f.contract.implementationRefs[0].stateIds.pop();f.baseline.states.pop();
  // Candidate manifest with a different state has no required state.
  const c=makeCase();c.stateId='STATE-OTHER';f.manifest('implementation',[c],candidate);
  const result=f.compare();assert.equal(result.report.status,'BLOCKED');assert.throws(()=>validateVisualReview(result,{}),/NOT_PASS/);
});
test('tampered bytes, stale candidate, and unapproved baseline cannot pass',t=>{
  const f=fixture(t);f.review();assert.throws(()=>f.verify('verify','c'.repeat(40)),/STALE_CANDIDATE/);
  f.baseline.approval.visualManifestSha256='0'.repeat(64);assert.throws(()=>f.compare(),/UNAPPROVED/);
  f.baseline.approval.visualManifestSha256=sha(fs.readFileSync(path.join(f.root,'prototype/manifest.json')));
  fs.appendFileSync(path.join(f.root,'implementation/viewport.png'),'tamper');assert.throws(()=>f.compare(),/INVALID_PNG|IMAGE_DIGEST/);
});
test('in-memory fixture is never accepted as project runtime evidence',t=>{
  const f=fixture(t),c=makeCase();c.environment.targetKind='in-memory-test';f.manifest('implementation',[c],candidate);
  assert.throws(()=>f.compare(),/INVALID_CAPTURE/);
});
test('profile and approved source digests cannot be silently substituted',t=>{
  const f=fixture(t);f.review();
  const links={prototype:{version:prototypeVersion,refs:[scenario.pageId,scenario.stateId],profiles:[{id:'pc',status:'in-scope'}]},sources:[{kind:'prototype',sha256:sha(fs.readFileSync(path.join(f.root,'baseline.json')))},{kind:'uiFidelity',sha256:sha(JSON.stringify({contractVersion:'ui-fidelity/v1',prototypeVersion,targetProfiles:f.contract.targetProfiles}))}]};
  const verify=()=>verifyVisualLoopBundle({root:f.root,bundleRef:'visual-loop.json',candidate,featureLinks:links});
  assert.equal(verify().gateStatus,'PASS');links.prototype.refs.push('STATE-OMITTED');assert.throws(verify,/FEATURE_STATE_OMITTED/);
  links.prototype.refs.pop();links.sources[0].sha256='0'.repeat(64);assert.throws(verify,/FEATURE_BASELINE_DIGEST_MISMATCH/);
});
test('review must bind exact report and cover all cases',t=>{
  const f=fixture(t),r=f.compare();
  assert.throws(()=>validateVisualReview(r,{reportSha256:'0'.repeat(64),reviewer:'test',reviewerKind:'human',cases:[]}),/VISUAL_REVIEW_REQUIRED/);
  assert.throws(()=>validateVisualReview(r,{reportSha256:r.reportSha256,reviewer:'test',reviewerKind:'agent',cases:[]}),/VISUAL_REVIEW_COVERAGE/);
});

test('real Playwright capture of both synthetic rendered states', {skip:!process.env.AIB_TEST_PLAYWRIGHT_MODULE}, async t=>{
  const require=createRequire(import.meta.url),{chromium}=require(process.env.AIB_TEST_PLAYWRIGHT_MODULE);
  const browser=await chromium.launch({headless:true,...(process.env.AIB_TEST_CHROMIUM?{executablePath:process.env.AIB_TEST_CHROMIUM}: {})});
  t.after(()=>browser.close());
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'aib-visual-real-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const context=await browser.newContext({viewport:{width:800,height:600},deviceScaleFactor:1,locale:'zh-CN',timezoneId:'UTC',colorScheme:'light'});
  const page=await context.newPage();await page.setContent('<!doctype html><html><style>body{margin:0}main{width:400px;height:200px;background:#abc}button{display:block}</style><main><button onclick="document.querySelector(\'h1\').textContent=\'Opened\'">Open</button><h1>Closed</h1></main></html>');
  await page.getByRole('button',{name:'Open'}).click();assert.equal(await page.locator('h1').innerText(),'Opened');
  const run=outDir=>captureVisualState(page,{outDir,case:scenario,anchors:[{id:'main',mode:'fixed',locator:page.locator('main')}],synthetic:true,inMemoryTest:true,observation:'button click opened state'});
  const a=await run(path.join(root,'prototype'));const b=await run(path.join(root,'implementation'));
  assert.equal(a.environment.targetKind,'in-memory-test');assert.equal(a.images.viewport.width,800);assert.equal(a.images.viewport.height,600);assert.deepEqual(compareVisualCases(a,b),[]);
  await page.locator('main').evaluate(el=>el.style.marginLeft='40px');
  const drift=await run(path.join(root,'drift'));assert.ok(compareVisualCases(a,drift).some(f=>f.metric==='x'&&f.severity==='FAIL'));
});
