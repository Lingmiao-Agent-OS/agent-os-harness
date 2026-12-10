import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gitBytes, gitText, paths, projectIdentity, worktreeChanges } from '../../scripts/lib/project-git.mjs';
export { gitBytes, projectIdentity, worktreeChanges } from '../../scripts/lib/project-git.mjs';
import { candidateDigest } from '../delivery/delivery-contract.mjs';
import { contractDigest } from '../../scripts/lib/contract-digest.mjs';
import { validateSchema } from '../lib/schema-validation.mjs';
const contextSchema=JSON.parse(fs.readFileSync(new URL('./project-context.schema.json',import.meta.url),'utf8'));
const auditSchema=JSON.parse(fs.readFileSync(new URL('./doc-audit.schema.json',import.meta.url),'utf8'));

const MAX = 4 * 1024 * 1024;
const sha = x => typeof x === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(x);
const digest = x => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x);
const text = x => typeof x === 'string' && x.trim().length > 0;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sorted = xs => [...new Set(xs)].sort();
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
export const docCategories = ['readme','changelog','adr','api','ops','security'];
const statuses = ['PASS','FAIL','SKIPPED','NOT_RUN','BLOCKED'];
const risks = ['quick','standard','deep'];

// These are project-relative source pointers, not arbitrary filesystem reads.
export function safeDocPath(p) {
  return text(p) && !/[\0\r\n\\:]/.test(p) && !path.isAbsolute(p) && !path.win32.isAbsolute(p)
    && p.split('/').every(x => x && !['.','..','.git','.aib-runtime','.lingmiao','node_modules'].includes(x)
      && !/^(?:\.env(?:\.|$)|\.octop-memory\.json$|id_(?:rsa|ed25519)$)/i.test(x))
    && !/\.(?:pem|key|p12|pfx)$/i.test(p);
}
function readSource(root,relative) {
  if (!safeDocPath(relative)) throw new Error('UNSAFE_SOURCE_REF');
  let file = root;
  for (const piece of relative.split('/')) {
    file = path.join(file,piece);
    if (fs.lstatSync(file).isSymbolicLink()) throw new Error('UNSAFE_SOURCE_REF');
  }
  const fd = fs.openSync(file,fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const st = fs.fstatSync(fd);
    if (!st.isFile() || st.size > MAX) throw new Error('UNBOUNDED_SOURCE_REF');
    return fs.readFileSync(fd);
  } finally { fs.closeSync(fd); }
}
function scopedInventory(root,prefix) {
  if (!safeDocPath(prefix)) throw new Error('UNSAFE_SCOPE');
  // Git pathspecs are literal, and no source bodies are read.
  const files = paths(gitBytes(root,['--literal-pathspecs','ls-files','--cached','--others','--exclude-standard','-z','--',prefix]));
  const deleted = new Set(paths(gitBytes(root,['--literal-pathspecs','ls-files','--deleted','-z','--',prefix])));
  return contractDigest(sorted(files.filter(x => !deleted.has(x) && safeDocPath(x))));
}
const inScope = (file,prefix) => file === prefix || file.startsWith(prefix + '/');
function contextErrors(pack) {
  if (!object(pack) || pack.contractVersion !== 'dev-doc/v2') return ['CONTEXT_VERSION_UNSUPPORTED'];
  const errors = validateSchema(pack,contextSchema);
  if (!text(pack.contextRef) || !sha(pack.sourceCommit) || !digest(pack.worktreeId)
      || !safeDocPath(pack.contextPath) || !['greenfield','brownfield','hybrid'].includes(pack.implementationState)
      || !['known','partial','unknown'].includes(pack.knowledgeState)) errors.push('CONTEXT_IDENTITY_INVALID');
  if (!Array.isArray(pack.sourceRefs) || !pack.sourceRefs.length || pack.sourceRefs.length > 512
      || pack.sourceRefs.some(s => !object(s) || !safeDocPath(s.path) || !digest(s.digest)
      || !['core','module'].includes(s.kind) || !text(s.scope))
      || new Set(pack.sourceRefs.map(s=>s?.path)).size !== pack.sourceRefs.length
      || !pack.sourceRefs.some(s=>s.path === pack.contextPath && s.kind === 'core')) errors.push('CONTEXT_SOURCE_REFS_INVALID');
  if (!Array.isArray(pack.watchScopes) || pack.watchScopes.length > 64
      || pack.watchScopes.some(s=>!object(s) || !safeDocPath(s.path) || !digest(s.digest) || !text(s.scope))
      || new Set(pack.watchScopes.map(s=>s?.path)).size !== pack.watchScopes.length) errors.push('CONTEXT_WATCH_SCOPES_INVALID');
  if (!Array.isArray(pack.dirtyRefs) || pack.dirtyRefs.length > 512
      || pack.dirtyRefs.some(s=>!object(s)||!safeDocPath(s.path)||!(s.digest===null||digest(s.digest))||!digest(s.indexDigest))
      || new Set(pack.dirtyRefs.map(s=>s?.path)).size!==pack.dirtyRefs.length) errors.push('CONTEXT_DIRTY_REFS_INVALID');
  if (!Number.isFinite(Date.parse(pack.lastVerifiedAt))) errors.push('CONTEXT_TIME_INVALID');
  return errors;
}
function dirtyFingerprints(root, refs, scopes) {
  const result = [];
  for (const file of worktreeChanges(root)) {
    if (!refs.some(s=>s.path===file) && !scopes.some(s=>inScope(file,s.path))) continue;
    if (!safeDocPath(file)) throw new Error('UNSAFE_CHANGED_SOURCE');
    let value;
    try { value = hash(readSource(root,file)); } catch(e) { if(e.code!=='ENOENT') throw e; value=null; }
    const indexDigest=hash(gitBytes(root,['--literal-pathspecs','ls-files','--stage','-z','--',file]));
    result.push({path:file,digest:value,indexDigest});
    if (result.length>512) throw new Error('CONTEXT_SCOPE_TOO_LARGE');
  }
  return result;
}
// The Agent selects/reads the semantic sources; this binds their actual bytes.
// No formal file or runtime index is written by these read-only functions.
export function snapshotContext(root, request, now = new Date()) {
  if (!object(request) || !Array.isArray(request.sourceRefs) || !Array.isArray(request.watchScopes)
      || request.sourceRefs.length>512 || request.watchScopes.length>64) throw new Error('CONTEXT_REQUEST_INVALID');
  const id=projectIdentity(root);
  const sourceRefs=request.sourceRefs.map(s=>({path:s.path,kind:s.kind,scope:s.scope,digest:hash(readSource(id.root,s.path))}));
  const watchScopes=request.watchScopes.map(s=>({path:s.path,scope:s.scope,digest:scopedInventory(id.root,s.path)}));
  const pack={contractVersion:'dev-doc/v2',contextRef:request.contextRef,contextPath:request.contextPath,
    implementationState:request.implementationState,knowledgeState:request.knowledgeState,sourceCommit:id.head,worktreeId:id.worktreeId,
    lastVerifiedAt:now.toISOString(),sourceRefs,watchScopes,dirtyRefs:dirtyFingerprints(id.root,sourceRefs,watchScopes)};
  const errors=contextErrors(pack);
  if (errors.length) throw new Error(errors.join(','));
  if (projectIdentity(id.root).head!==id.head || !sourceRefs.every(s=>hash(readSource(id.root,s.path))===s.digest)
      || !watchScopes.every(s=>scopedInventory(id.root,s.path)===s.digest)
      || !same(dirtyFingerprints(id.root,sourceRefs,watchScopes),pack.dirtyRefs)) throw new Error('CONTEXT_SNAPSHOT_DRIFT');
  return pack;
}
export function inspectContext(root,pack,{scopes=[]}={}) {
  if (pack==null) return {status:'missing',selectedRefs:[],refreshScopes:[]};
  if (pack.contractVersion==='dev-doc/v1' || pack.contractVersion===undefined) return {status:'unknown',reason:'LEGACY_CONTEXT_RECHECK',selectedRefs:[]};
  const errors=contextErrors(pack);
  if (errors.length) return {status:'unknown',errors,selectedRefs:[]};
  try {
    const id=projectIdentity(root);
    if (id.worktreeId!==pack.worktreeId) return {status:'stale',reason:'WORKTREE_MISMATCH',selectedRefs:[],refreshScopes:['*']};
    if (gitText(id.root,['merge-base',pack.sourceCommit,id.head]).trim()!==pack.sourceCommit)
      return {status:'stale',reason:'BASELINE_REWRITTEN',selectedRefs:[],refreshScopes:['*']};
    const changed=new Set(), invalid=new Set(), refresh=new Set();
    let core=false;
    for (const ref of pack.sourceRefs) {
      try { if (hash(readSource(id.root,ref.path))===ref.digest) continue; } catch {}
      changed.add(ref.path); invalid.add(ref.path); refresh.add(ref.scope); core ||= ref.kind==='core';
    }
    const names=paths(gitBytes(id.root,['diff','--no-ext-diff','--no-textconv','--no-renames','--relative','--name-only','-z',pack.sourceCommit,id.head,'--','.']));
    const before=new Map(pack.dirtyRefs.map(s=>[s.path,contractDigest(s)]));
    const after=new Map(dirtyFingerprints(id.root,pack.sourceRefs,pack.watchScopes).map(s=>[s.path,contractDigest(s)]));
    // Changed staged/unstaged/new files are included, even with unchanged HEAD.
    for (const file of new Set([...before.keys(),...after.keys()])) if (before.has(file)!==after.has(file)||before.get(file)!==after.get(file)) names.push(file);
    for (const ref of pack.sourceRefs) if (names.includes(ref.path)) { changed.add(ref.path); invalid.add(ref.path); refresh.add(ref.scope); core ||= ref.kind==='core'; }
    for (const watch of pack.watchScopes) {
      if (scopedInventory(id.root,watch.path)!==watch.digest || names.some(n=>inScope(n,watch.path))) {
        refresh.add(watch.scope);
        core ||= pack.sourceRefs.some(s=>s.kind==='core' && s.scope===watch.scope);
        for (const n of names.filter(n=>inScope(n,watch.path))) changed.add(n);
      }
    }
    if (projectIdentity(id.root).head!==id.head || !same(dirtyFingerprints(id.root,pack.sourceRefs,pack.watchScopes).map(s=>[s.path,contractDigest(s)]),[...after.entries()])) throw new Error('CONTEXT_SNAPSHOT_DRIFT');
    const status=core?'stale':refresh.size?'partial_stale':'current';
    const selectedRefs=core?[]:pack.sourceRefs.filter(s=>!invalid.has(s.path)&&!refresh.has(s.scope)
      && (s.kind==='core'||scopes.includes(s.scope))).map(s=>s.path);
    return {status,sourceCommit:pack.sourceCommit,observedHead:id.head,contextRef:pack.contextRef,changedPaths:sorted([...changed]),
      refreshScopes:sorted([...refresh]),selectedRefs};
  } catch { return {status:'unknown',reason:'SOURCE_OR_GIT_UNAVAILABLE',selectedRefs:[],refreshScopes:['*']}; }
}

export function candidateDocInventory(root,candidate) {
  if (projectIdentity(root).root!==projectIdentity(root).top) throw new Error('DOC_REPOSITORY_ROOT_REQUIRED');
  if (!sha(candidate?.mergeBaseSha)||!sha(candidate?.baseSha)||!sha(candidate?.candidateSha)) throw new Error('DOC_CANDIDATE_INVALID');
  if (gitText(root,['merge-base',candidate.baseSha,candidate.candidateSha]).trim()!==candidate.mergeBaseSha) throw new Error('DOC_MERGE_BASE_MISMATCH');
  const files=sorted(paths(gitBytes(root,['diff','--no-ext-diff','--no-textconv','--no-renames','--name-only','-z',candidate.mergeBaseSha,candidate.candidateSha,'--'])));
  return {changedPaths:files,inventoryDigest:contractDigest(files)};
}
export function candidateDocDigest(root,candidate,relative) {
  if (projectIdentity(root).root!==projectIdentity(root).top) throw new Error('DOC_REPOSITORY_ROOT_REQUIRED');
  if (!safeDocPath(relative)||!sha(candidate?.candidateSha)) throw new Error('UNSAFE_DOC_REF');
  const tree=gitText(root,['--literal-pathspecs','ls-tree','-z',candidate.candidateSha,'--',relative]);
  if (!/^100(?:644|755) blob [a-f0-9]+\t/.test(tree)||!tree.endsWith('\t'+relative+'\0')) throw new Error('DOC_SOURCE_NOT_REGULAR');
  return hash(gitBytes(root,['show',candidate.candidateSha+':'+relative]));
}
// Structural gate plus committed source verification. Semantic judgement and
// independently executed checks remain Agent/Verify/Review evidence.
export function docAuditErrors(audit,candidate,{root,primary}={}) {
  if (!object(audit)||audit.contractVersion!=='dev-doc/v2') return ['candidate-bound docAudit is required'];
  const errors=validateSchema(audit,auditSchema);
  if (!candidate||!digest(candidate.candidateId)||candidateDigest(candidate)!==candidate.candidateId
      || audit.candidateId!==candidate.candidateId||audit.baseSha!==candidate.baseSha||audit.candidateSha!==candidate.candidateSha
      || audit.diffDigest!==candidate.diffDigest) errors.push('docAudit candidate identity mismatch');
  if (!risks.includes(audit.depth)||!text(audit.contextRef)||!text(audit.reason)||!statuses.includes(audit.status)) errors.push('docAudit scope/status invalid');
  if (!Array.isArray(audit.changedPaths)||audit.changedPaths.some(x=>!text(x))||!same(audit.changedPaths,sorted(audit.changedPaths))
      || audit.inventoryDigest!==contractDigest(audit.changedPaths)) errors.push('docAudit changed inventory invalid');
  const reviewed=Array.isArray(audit.reviewed)?audit.reviewed:[];
  if (!Array.isArray(audit.reviewed)||reviewed.length>512||reviewed.some(x=>!object(x)||!safeDocPath(x.path)||!digest(x.digest))
      || new Set(reviewed.map(x=>x?.path)).size!==reviewed.length) errors.push('docAudit reviewed refs invalid');
  const rows=Array.isArray(audit.impacts)?audit.impacts:[];
  if (rows.length!==docCategories.length||new Set(rows.map(x=>x?.category)).size!==docCategories.length
      || rows.some(x=>!object(x)||!docCategories.includes(x.category)||!['required','none','deferred'].includes(x.disposition)
        ||!text(x.reason)||!text(x.owner)||!statuses.includes(x.status)||!Array.isArray(x.paths)
        || x.paths.some(p=>!safeDocPath(p))||!Array.isArray(x.evidenceRefs)||x.evidenceRefs.some(e=>!text(e)))) errors.push('docAudit must account for all documentation categories');
  for (const row of rows) {
    if (!object(row)||!Array.isArray(row.paths)||!Array.isArray(row.evidenceRefs)) continue;
    if (row.disposition==='required' && (row.status!=='PASS'||!row.paths?.length||!row.evidenceRefs?.length
      ||!row.paths.every(p=>reviewed.some(r=>r?.path===p)))) errors.push('required documentation is not verified: '+row.category);
    if (row.disposition==='none' && row.status!=='SKIPPED') errors.push('non-impact must be explicitly skipped');
    if (row.disposition==='deferred' && (['security','api','ops','adr'].includes(row.category)||!row.evidenceRefs?.length||row.status!=='SKIPPED')) errors.push('unsafe or untracked documentation deferral');
  }
  if (docCategories.includes(primary)&&!rows.some(x=>x?.category===primary&&x.disposition==='required')) errors.push('primary docsImpact is missing from the audit');
  if (rows.some(x=>['security','adr','ops'].includes(x?.category)&&x.disposition==='required')&&audit.depth!=='deep') errors.push('critical documentation requires deep review');
  if (!Array.isArray(audit.findings)||audit.findings.some(x=>!object(x)||!['blocking','advisory'].includes(x.severity)||!text(x.reason)||!text(x.owner)||!['resolved','open'].includes(x.state))) errors.push('docAudit findings invalid');
  if (audit.findings?.some?.(x=>x?.severity==='blocking'&&x.state!=='resolved')) errors.push('unresolved blocking documentation drift');
  if (audit.status!=='PASS') errors.push('documentation audit did not pass');
  if (root && !errors.length) {
    try {
      const actual=candidateDocInventory(root,candidate);
      if (!same(actual.changedPaths,audit.changedPaths)||actual.inventoryDigest!==audit.inventoryDigest) errors.push('docAudit does not cover actual candidate Git changes');
      for (const ref of reviewed) if (candidateDocDigest(root,candidate,ref.path)!==ref.digest) errors.push('docAudit retained source digest mismatch');
    } catch { errors.push('candidate documentation source verification unavailable'); }
  }
  return errors;
}

export function readDocEvidenceFile(root,relative) {
  return readSource(fs.realpathSync(root),relative).toString('utf8');
}
// The package and pre-target audit share exactly the same evidence binding.
export function docAuditEvidenceErrors(audit,records,candidate) {
  const errors=[];
  for(const row of audit?.impacts||[]) {
    if(row.disposition!=='required') continue;
    const covered=new Set();
    for(const ref of row.evidenceRefs||[]) {
      const evidence=records.find(e=>e?.evidenceId===ref);
      const coverage=evidence?.docCoverage;
      if(!evidence||evidence.sourceRevision!==candidate||evidence.status!=='PASS'
        ||!Array.isArray(coverage?.categories)||!coverage.categories.includes(row.category)
        ||!Array.isArray(coverage?.paths)||coverage.paths.some(p=>!safeDocPath(p))) {
        errors.push('required documentation evidence is missing, stale or unrelated: '+row.category);continue;
      }
      for(const p of coverage.paths) covered.add(p);
    }
    if(row.paths?.some(p=>!covered.has(p))) errors.push('required documentation path has no bound passing evidence: '+row.category);
  }
  return errors;
}
