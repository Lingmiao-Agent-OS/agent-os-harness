#!/usr/bin/env node
// Shared capture and artifact-backed gate. Call captureVisualState from the
// project's installed Playwright tests, after asserting the real UI state.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = value => sha(JSON.stringify(value));
const revision = value => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
const text = value => typeof value === 'string' && !!value.trim();
const web = new Set(['pc', 'mobile-web']);
const ident = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(value);
const assert = (condition, code) => { if (!condition) throw new Error(code); };
const version = 'aib.visual-capture/v1';
const key = c => [c.pageId,c.stateId,c.profile,c.viewportClass].map(v=>{ assert(ident(v),'INVALID_CASE_ID'); return v; }).join('/');
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const styles = ['display','position','fontSize','lineHeight','fontWeight','color','backgroundColor','borderRadius','gap','padding'];
const tolerance = Object.freeze({position:16, size:16, relativeWidth:0.03, fixedHeight:8, overflow:2});

// Scope comes from the existing contract, never from the observed captures.
export function requiredVisualCases(contract) {
  const result = [];
  assert(Array.isArray(contract?.targetProfiles) && Array.isArray(contract.implementationRefs),'INVALID_CONTRACT_SCOPE');
  const profiles = contract.targetProfiles.filter(p=>p.status==='in-scope' && web.has(p.id));
  for (const p of profiles) for (const viewportClass of p.viewportClasses)
    for (const ref of contract.implementationRefs) for (const stateId of ref.stateIds)
      { assert(result.length<2000,'EXCESSIVE_CASES'); result.push({pageId:ref.pageId,stateId,profile:p.id,viewportClass}); }
  const keys = result.map(key);
  assert(new Set(keys).size===keys.length && keys.length<=2000,'DUPLICATE_OR_EXCESSIVE_CASES');
  assert(!profiles.length || keys.length,'NO_WEB_CASES');
  return result;
}

function pngFacts(bytes) {
  assert(bytes.length>=45 && bytes.length<=32*1024*1024 && bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a' && bytes.readUInt32BE(8)===13 && bytes.toString('ascii',12,16)==='IHDR','INVALID_PNG');
  const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
  assert(width>0 && height>0 && width*height<=80_000_000 && bytes.subarray(-8,-4).toString('ascii')==='IEND','INVALID_PNG_SIZE');
  return {sha256:sha(bytes),width,height};
}
function safeFile(root, ref, max=4*1024*1024) {
  assert(text(ref) && !path.isAbsolute(ref) && !path.win32.isAbsolute(ref) && !/[\\\x00-\x1f]/.test(ref) && !ref.includes('://') && ref.split('/').every(s=>s && s!=='.' && s!=='..'),'INVALID_ARTIFACT_REF');
  root=fs.realpathSync(root);
  let file=root;
  for(const part of ref.split('/')) { file=path.join(file,part); assert(!fs.lstatSync(file).isSymbolicLink(),'ARTIFACT_SYMLINK'); }
  const fd=fs.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));
  try { const st=fs.fstatSync(fd); assert(st.isFile() && st.size>0 && st.size<=max,'ARTIFACT_SIZE'); return {file,bytes:fs.readFileSync(fd)}; }
  finally { fs.closeSync(fd); }
}
function jsonFile(root,ref) { const r=safeFile(root,ref); return {...r,value:JSON.parse(r.bytes.toString('utf8')),sha256:sha(r.bytes)}; }
function writeNew(file,bytes) { fs.writeFileSync(file,bytes,{flag:'wx',mode:0o600}); }
function loopback(value) {
  const u=new URL(value);
  return ['http:','https:'].includes(u.protocol) && ['127.0.0.1','localhost','[::1]'].includes(u.hostname) && !u.username && !u.password;
}
async function measure(page,anchors) {
  const regions=[];
  for(const a of anchors) {
    assert(ident(a.id) && ['fixed','flow'].includes(a.mode) && a.locator,'INVALID_ANCHOR');
    await a.locator.waitFor({state:'visible',timeout:5000});
    assert(await a.locator.count()===1,'ANCHOR_NOT_UNIQUE:'+a.id);
    const region=await a.locator.evaluate((el,fields)=>{
      const r=el.getBoundingClientRect(),s=getComputedStyle(el);
      return {rect:{x:r.x,y:r.y,width:r.width,height:r.height},style:Object.fromEntries(fields.map(k=>[k,s[k]]))};
    },styles);
    regions.push({id:a.id,mode:a.mode,...region});
  }
  assert(regions.length && new Set(regions.map(r=>r.id)).size===regions.length,'ANCHORS_REQUIRED');
  const metrics=await page.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,scrollX,scrollY,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth,document.body.scrollWidth-innerWidth),locale:navigator.language,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,colorScheme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}));
  return {metrics,regions};
}
function stable(a,b) {
  return same(a.metrics,b.metrics) && a.regions.every((r,i)=>r.id===b.regions[i]?.id && same(r.style,b.regions[i].style) && Object.keys(r.rect).every(k=>Math.abs(r.rect[k]-b.regions[i].rect[k])<=0.5));
}

// No browser install, navigation, login or fixture writes here. The calling
// project owns the approved synthetic replay and must assert the named state.
export async function captureVisualState(page,{outDir,case:scenario,anchors,observation,synthetic=false,inMemoryTest=false}) {
  const id=key(scenario),stem=sha(id).slice(0,24);
  const targetKind=inMemoryTest===true&&page.url()==='about:blank'?'in-memory-test':'loopback';
  const allowed=()=>targetKind==='in-memory-test'?page.url()==='about:blank':loopback(page.url());
  assert(synthetic===true && allowed() && text(observation),'SYNTHETIC_LOOPBACK_STATE_REQUIRED');
  assert(await page.locator('input[type=password]:visible').count()===0,'LOGIN_CAPTURE_FORBIDDEN');
  await page.evaluate(async()=>{ await document.fonts.ready; });
  const before=await measure(page,anchors);
  const browser=page.context().browser();
  assert(browser,'BROWSER_IDENTITY_REQUIRED');
  const environment={browser:browser.browserType().name(),version:browser.version(),platform:process.platform,arch:process.arch,targetKind};
  const viewport=await page.screenshot({animations:'disabled',scale:'css',fullPage:false,type:'png'});
  const full=await page.screenshot({animations:'disabled',scale:'css',fullPage:true,type:'png'});
  const after=await measure(page,anchors);
  assert(allowed() && await page.locator('input[type=password]:visible').count()===0,'CAPTURE_SCOPE_CHANGED');
  assert(stable(before,after),'UNSTABLE_LAYOUT:'+id);
  const images={viewport:{path:stem+'.viewport.png',...pngFacts(viewport)},full:{path:stem+'.full.png',...pngFacts(full)}};
  assert(images.viewport.width===before.metrics.width && images.viewport.height===before.metrics.height,'VIEWPORT_PNG_MISMATCH');
  fs.mkdirSync(outDir,{recursive:true,mode:0o700});
  assert(!fs.lstatSync(outDir).isSymbolicLink(),'OUTPUT_SYMLINK');
  writeNew(path.join(outDir,images.viewport.path),viewport); writeNew(path.join(outDir,images.full.path),full);
  return {pageId:scenario.pageId,stateId:scenario.stateId,profile:scenario.profile,viewportClass:scenario.viewportClass,observation,environment,...before,images};
}

export function writeVisualManifest(outDir,{phase,prototypeVersion,sourceRevision,fixtures,cases}) {
  assert(['prototype','implementation'].includes(phase) && text(prototypeVersion) && revision(sourceRevision) && text(fixtures?.seed) && text(fixtures?.contentProfile) && Array.isArray(cases) && cases.length,'INVALID_MANIFEST_INPUT');
  const ids=cases.map(key); assert(ids.length<=2000 && new Set(ids).size===ids.length,'DUPLICATE_CASE');
  const manifest={schemaVersion:version,phase,prototypeVersion,sourceRevision,fixtures:{seed:fixtures.seed,contentProfile:fixtures.contentProfile},cases};
  const bytes=Buffer.from(JSON.stringify(manifest,null,2)+'\n');
  writeNew(path.join(outDir,'manifest.json'),bytes);
  return {manifest,sha256:sha(bytes)};
}

function inspectManifest(root,ref,contract,phase,expectedRevision) {
  const doc=jsonFile(root,ref),m=doc.value;
  assert(m.schemaVersion===version && m.phase===phase && m.prototypeVersion===contract.prototypeVersion && revision(m.sourceRevision),'MANIFEST_IDENTITY');
  if(expectedRevision!==undefined) assert(m.sourceRevision===expectedRevision,'STALE_CANDIDATE');
  assert(m.fixtures?.seed===contract.fixtures.seed && m.fixtures?.contentProfile===contract.fixtures.contentProfile,'FIXTURE_MISMATCH');
  assert(Array.isArray(m.cases) && m.cases.length<=2000,'INVALID_CASES');
  const map=new Map(),files=new Set();
  for(const c of m.cases) {
    const id=key(c); assert(!map.has(id),'DUPLICATE_CASE:'+id); map.set(id,c);
    const n=c.metrics;
    assert(text(c.observation) && n && ['width','height','dpr','scrollX','scrollY','overflow'].every(k=>Number.isFinite(n[k])) && Number.isInteger(n.width) && Number.isInteger(n.height) && n.width>0 && n.height>0 && n.dpr>0 && n.overflow>=0 && ['locale','timezone','colorScheme'].every(k=>text(n[k])) && ['browser','version','platform','arch'].every(k=>text(c.environment?.[k])) && c.environment.targetKind==='loopback','INVALID_CAPTURE:'+id);
    assert(Array.isArray(c.regions) && c.regions.length && c.regions.length<=256,'REGIONS_REQUIRED:'+id);
    const names=new Set();
    for(const r of c.regions) { assert(ident(r.id) && !names.has(r.id) && ['fixed','flow'].includes(r.mode) && ['x','y','width','height'].every(k=>Number.isFinite(r.rect?.[k])) && r.rect.width>0 && r.rect.height>0 && styles.every(k=>typeof r.style?.[k]==='string'),'INVALID_REGION:'+id); names.add(r.id); }
    for(const name of ['viewport','full']) {
      const img=c.images?.[name]; assert(img && ident(img.path) && !files.has(img.path),'IMAGE_REFERENCE:'+id); files.add(img.path);
      const actual=pngFacts(safeFile(path.dirname(doc.file),img.path,32*1024*1024).bytes);
      assert(actual.sha256===img.sha256 && actual.width===img.width && actual.height===img.height,'IMAGE_DIGEST_MISMATCH:'+id);
      if(name==='viewport') assert(actual.width===n.width && actual.height===n.height,'IMAGE_VIEWPORT_MISMATCH:'+id);
      else assert(actual.width>=n.width && actual.height>=n.height,'FULL_PAGE_SIZE:'+id);
    }
  }
  return {...doc,map};
}

export function compareVisualCases(b,a) {
  const findings=[];
  const fail=(region,metric,expected,actual)=>findings.push({severity:'FAIL',region,metric,expected,actual});
  const review=(region,metric,expected,actual)=>findings.push({severity:'REVIEW',region,metric,expected,actual});
  for(const f of ['width','height','dpr','scrollX','scrollY','locale','timezone','colorScheme']) if(b.metrics[f]!==a.metrics[f]) fail('page',f,b.metrics[f],a.metrics[f]);
  for(const f of ['browser','version','platform','arch','targetKind']) if(b.environment[f]!==a.environment[f]) fail('environment',f,b.environment[f],a.environment[f]);
  if(b.metrics.overflow>tolerance.overflow || a.metrics.overflow>tolerance.overflow) fail('page','overflow',b.metrics.overflow,a.metrics.overflow);
  const actual=new Map(a.regions.map(r=>[r.id,r]));
  for(const r of b.regions) {
    const c=actual.get(r.id); if(!c){fail(r.id,'missing',true,false);continue;}
    actual.delete(r.id);
    if(c.mode!==r.mode) fail(r.id,'mode',r.mode,c.mode);
    for(const [metric,limit] of [['x',tolerance.position],['y',tolerance.position],['width',Math.max(tolerance.size,r.rect.width*tolerance.relativeWidth)],['height',tolerance.fixedHeight]]) {
      if(Math.abs(r.rect[metric]-c.rect[metric])>limit) (metric==='height'&&r.mode==='flow'?review:fail)(r.id,metric,r.rect[metric],c.rect[metric]);
    }
    for(const f of styles) if(r.style[f]!==c.style[f]) review(r.id,f,r.style[f],c.style[f]);
  }
  for(const r of actual.values()) review(r.id,'extra',false,true);
  return findings;
}

// The approved baseline explicitly pins the visual manifest bytes; the old
// design approval alone is not an approval of newly acquired screenshots.
export function validateVisualBaseline({root,bundle,contract,baseline}) {
  assert(baseline.prototypeVersion===contract.prototypeVersion && baseline.approval?.status==='APPROVED' && baseline.approval.approvedVersion===contract.prototypeVersion && text(baseline.approval.reviewer),'APPROVED_PROTOTYPE_REQUIRED');
  const required=requiredVisualCases(contract);
  assert(required.length,'NO_APPLICABLE_WEB_CASES');
  for(const c of required) assert(baseline.states?.some(s=>s.id===c.stateId && s.pageId===c.pageId),'STATE_PAGE_MISMATCH:'+key(c));
  const b=inspectManifest(root,bundle.baselineManifestRef,contract,'prototype');
  assert(baseline.approval.visualManifestSha256===b.sha256,'UNAPPROVED_VISUAL_MANIFEST');
  for(const c of required) {
    assert(b.map.has(key(c)),'MISSING_APPROVED_BASELINE:'+key(c));
    assert(b.map.get(key(c)).metrics.overflow<=tolerance.overflow,'BASELINE_OVERFLOW:'+key(c));
    if(Array.isArray(baseline.approval.approvedPageIds)) assert(baseline.approval.approvedPageIds.includes(c.pageId),'PAGE_NOT_APPROVED:'+c.pageId);
    if(Array.isArray(baseline.approval.approvedStateIds)) assert(baseline.approval.approvedStateIds.includes(c.stateId),'STATE_NOT_APPROVED:'+c.stateId);
  }
  return {required,baseline:b};
}

export function compareVisualLoop({root,bundle,contract,baseline,candidate}) {
  assert(revision(candidate),'CANDIDATE_SHA_REQUIRED');
  const {required,baseline:b}=validateVisualBaseline({root,bundle,contract,baseline});
  const a=inspectManifest(root,bundle.candidateManifestRef,contract,'implementation',candidate);
  const cases=required.map(c=>{
    const id=key(c),p=b.map.get(id),i=a.map.get(id);
    if(!p||!i) return {id,status:'BLOCKED',missing:!p&&!i?'both':!p?'prototype':'implementation'};
    const findings=compareVisualCases(p,i);
    return {id,status:findings.some(f=>f.severity==='FAIL')?'FAIL':'PASS',findings,prototype:p.images,implementation:i.images};
  });
  const report={schemaVersion:'aib.visual-comparison/v1',prototypeVersion:contract.prototypeVersion,candidate,contractSha256:digest(contract),baselineSha256:b.sha256,candidateSha256:a.sha256,tolerance,cases,status:cases.some(c=>c.status==='FAIL')?'FAIL':cases.some(c=>c.status==='BLOCKED')?'BLOCKED':'PASS',visualAcceptance:false};
  return {report,reportSha256:digest(report)};
}

export function validateVisualReview(result,review) {
  assert(result.report.status==='PASS','GEOMETRY_OR_COVERAGE_NOT_PASS');
  assert(review?.reportSha256===result.reportSha256 && text(review.reviewer) && ['human','agent'].includes(review.reviewerKind) && Array.isArray(review.cases),'VISUAL_REVIEW_REQUIRED');
  const ids=new Set();
  for(const c of review.cases) { assert(!ids.has(c.id) && c.status==='PASS' && text(c.observation),'VISUAL_REVIEW_NOT_PASS'); ids.add(c.id); }
  assert(ids.size===result.report.cases.length && result.report.cases.every(c=>ids.has(c.id)),'VISUAL_REVIEW_COVERAGE');
  return {...result,gateStatus:'PASS',reviewer:review.reviewer,reviewerKind:review.reviewerKind};
}

// The bundle is an artifact pointer, not another workflow/approval ledger.
export function verifyVisualLoopBundle({root,bundleRef,candidate,contract:expectedContract,baseline:expectedBaseline,featureLinks,phase='verify'}) {
  const bundle=jsonFile(root,bundleRef).value;
  assert(bundle.schemaVersion==='aib.visual-loop/v1','INVALID_BUNDLE_VERSION');
  const c=jsonFile(root,bundle.contractRef),b=jsonFile(root,bundle.prototypeBaselineRef);
  if(expectedContract) assert(same(c.value,expectedContract),'CONTRACT_MISMATCH');
  if(expectedBaseline) assert(same(b.value,expectedBaseline),'BASELINE_MISMATCH');
  assert(c.value.contractVersion==='ui-fidelity/v1','UI_FIDELITY_VERSION');
  if(featureLinks?.prototype) {
    const p=featureLinks.prototype;
    assert(c.value.prototypeVersion===p.version,'FEATURE_PROTOTYPE_MISMATCH');
    assert(featureLinks.sources?.find(s=>s.kind==='prototype')?.sha256===b.sha256,'FEATURE_BASELINE_DIGEST_MISMATCH');
    const design={}; for(const k of ['contractVersion','prototypeVersion','prototypeBaselineRef','targetProfiles','overlayCatalog','nativeDialogPolicy']) if(Object.hasOwn(c.value,k)) design[k]=c.value[k];
    assert(featureLinks.sources?.find(s=>s.kind==='uiFidelity')?.sha256===digest(design),'FEATURE_UI_DIGEST_MISMATCH');
    for(const profile of p.profiles.filter(p=>p.status==='in-scope' && web.has(p.id))) assert(c.value.targetProfiles.some(x=>x.id===profile.id&&x.status==='in-scope'),'FEATURE_PROFILE_OMITTED');
    for(const ref of p.refs) {
      if(ref.startsWith('PAGE-')) assert(c.value.implementationRefs.some(r=>r.pageId===ref),'FEATURE_PAGE_OMITTED:'+ref);
      if(ref.startsWith('STATE-')) assert(c.value.implementationRefs.some(r=>r.stateIds.includes(ref)),'FEATURE_STATE_OMITTED:'+ref);
    }
  }
  if(phase==='build') {
    const ready=validateVisualBaseline({root,bundle,contract:c.value,baseline:b.value});
    return {gateStatus:'PASS',phase:'build',baselineSha256:ready.baseline.sha256,baselineManifestRef:bundle.baselineManifestRef,cases:ready.required.map(x=>({id:key(x),images:ready.baseline.map.get(key(x)).images})),visualAcceptance:false};
  }
  assert(phase==='verify','INVALID_PHASE');
  const result=compareVisualLoop({root,bundle,contract:c.value,baseline:b.value,candidate});
  return validateVisualReview(result,jsonFile(root,bundle.reviewRef).value);
}

function escapeHtml(s) { return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
export function writeVisualReport({root,bundle,outDir,result}) {
  fs.mkdirSync(outDir,{recursive:false,mode:0o700});
  const {report}=result;
  const rows=[];
  for(const c of report.cases) {
    const prefix=sha(c.id).slice(0,24),pictures=[];
    if(c.prototype&&c.implementation) for(const [label,ref,images] of [['prototype',bundle.baselineManifestRef,c.prototype],['implementation',bundle.candidateManifestRef,c.implementation]]) {
      const manifest=jsonFile(root,ref);
      for(const name of ['viewport','full']) {
        const img=images[name],bytes=safeFile(path.dirname(manifest.file),img.path,32*1024*1024).bytes;
        assert(sha(bytes)===img.sha256,'IMAGE_CHANGED_DURING_REPORT');
        const dst=prefix+'.'+label+'.'+name+'.png'; writeNew(path.join(outDir,dst),bytes);
        pictures.push(`<figure><figcaption>${label} / ${name}</figcaption><a href="${dst}"><img src="${dst}" loading="lazy"></a></figure>`);
      }
    }
    // Viewport and full-page pairs in separate rows, no external resources.
    const paired=[pictures[0],pictures[2],pictures[1],pictures[3]].filter(Boolean).join('');
    rows.push(`<section><h2>${escapeHtml(c.id)} — ${c.status}</h2><div class="pair">${paired}</div><pre>${escapeHtml(JSON.stringify(c.findings??c.missing,null,2))}</pre></section>`);
  }
  writeNew(path.join(outDir,'report.json'),JSON.stringify(result,null,2)+'\n');
  writeNew(path.join(outDir,'index.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Prototype fidelity comparison</title><style>body{font:16px system-ui;margin:20px}section{border-top:1px solid #aaa;margin:24px 0}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}figure{margin:0}img{width:100%;height:auto}pre{white-space:pre-wrap}</style><h1>Prototype fidelity comparison — '+report.status+'</h1><p>Automatic comparison is not visual approval. Report SHA-256: '+result.reportSha256+'</p>'+rows.join('')+'</html>');
}

export function main(argv=process.argv.slice(2)) {
  try {
    const [mode,...args]=argv; assert(['build','compare','verify'].includes(mode)&&args.length%2===0,'USAGE: build|compare|verify --root <project> --bundle <ref> [--candidate <SHA>] [--out <new-dir>]');
    const opts={}; for(let i=0;i<args.length;i+=2){ assert(['--root','--bundle','--candidate','--out'].includes(args[i])&&!Object.hasOwn(opts,args[i])&&text(args[i+1]),'INVALID_ARGUMENTS'); opts[args[i]]=args[i+1]; }
    const root=opts['--root'],bundleRef=opts['--bundle'],candidate=opts['--candidate']; assert(text(root)&&text(bundleRef)&&(mode==='build'||revision(candidate)),'EXPLICIT_SCOPE_REQUIRED');
    if(mode!=='compare') { assert(!opts['--out'],'GATE_IS_READ_ONLY'); const result=verifyVisualLoopBundle({root,bundleRef,candidate,phase:mode}); console.log(JSON.stringify(result));return 0; }
    const bundle=jsonFile(root,bundleRef).value,contract=jsonFile(root,bundle.contractRef).value,baseline=jsonFile(root,bundle.prototypeBaselineRef).value;
    assert(bundle.schemaVersion==='aib.visual-loop/v1','INVALID_BUNDLE_VERSION');
    const result=compareVisualLoop({root,bundle,contract,baseline,candidate});
    assert(text(opts['--out']),'REPORT_OUTPUT_REQUIRED'); writeVisualReport({root,bundle,outDir:opts['--out'],result});console.log(JSON.stringify(result));return result.report.status==='PASS'?0:1;
  } catch(e) { console.log(JSON.stringify({gateStatus:'BLOCKED',error:e.message,visualAcceptance:false})); return 1; }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) process.exitCode=main();
