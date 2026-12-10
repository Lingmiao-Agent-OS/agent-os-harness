#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { extractFeatureSpec, validateFeature, featureEvidenceRequirements } from '../feature/validate-feature.mjs';
import { createHash } from 'node:crypto';
import { evidenceRecords, validateEvidenceRecord } from '../evidence/validate-evidence.mjs';
import { resolveProjectRoot } from '../../scripts/lib/project-storage.mjs';
import { parseContractJSON } from '../../scripts/lib/contract-json.mjs';

const schema = JSON.parse(fs.readFileSync(new URL('./task-dag.schema.json', import.meta.url), 'utf8'));

const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const parseJSON = text => { try { return parseContractJSON(text); } catch { throw new Error('TASK_DAG_JSON_INVALID'); } };
export function extractTaskDag(text) {
  if (typeof text !== 'string') throw new Error('TASK_DAG_INPUT_NOT_TEXT');
  if (text.trimStart().startsWith('{')) return parseJSON(text);
  const starts = [...text.matchAll(/<!--\s*AIB_TASK_DAG_START\s*-->/gi)];
  const ends = [...text.matchAll(/<!--\s*AIB_TASK_DAG_END\s*-->/gi)];
  if (!starts.length && !ends.length) throw new Error('TASK_DAG_JSON_BLOCK_MISSING');
  if (starts.length !== 1 || ends.length !== 1 || starts[0].index >= ends[0].index) throw new Error('TASK_DAG_JSON_BLOCK_AMBIGUOUS');
  const block = text.slice(starts[0].index + starts[0][0].length, ends[0].index).trim();
  const match = block.match(/^```json\s*\n([\s\S]*?)\n```$/i);
  if (!match || /```/.test(match[1])) throw new Error('TASK_DAG_JSON_BLOCK_AMBIGUOUS');
  const dag = parseJSON(match[1]);
  if (dag?.planning) checkFrontmatter(text, dag);
  return dag;
}

function validateSchema(value, rule = schema, location = '$') {
  const errors = [];
  if (rule.const !== undefined && JSON.stringify(value) !== JSON.stringify(rule.const)) errors.push(`${location}: expected ${JSON.stringify(rule.const)}`);
  if (rule.enum && !rule.enum.includes(value)) errors.push(`${location}: unsupported value`);
  if (rule.type === 'object' && (value === null || typeof value !== 'object' || Array.isArray(value))) return [`${location}: expected object`];
  if (rule.type === 'array' && !Array.isArray(value)) return [`${location}: expected array`];
  if (rule.type === 'string' && typeof value !== 'string') return [`${location}: expected string`];
  if (rule.required && value && typeof value === 'object') for (const key of rule.required) if (!Object.hasOwn(value, key)) errors.push(`${location}.${key}: required`);
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(rule.properties || {})) if (Object.hasOwn(value, key)) errors.push(...validateSchema(value[key], child, `${location}.${key}`));
    if (rule.additionalProperties === false) for (const key of Object.keys(value)) if (!Object.hasOwn(rule.properties || {}, key)) errors.push(`${location}.${key}: unknown field`);
  }
  if (Array.isArray(value)) {
    if (rule.minItems !== undefined && value.length < rule.minItems) errors.push(`${location}: requires at least ${rule.minItems} items`);
    if (rule.uniqueItems && new Set(value.map(item => JSON.stringify(item))).size !== value.length) errors.push(`${location}: duplicate items`);
    if (rule.items) value.forEach((item, index) => errors.push(...validateSchema(item, rule.items, `${location}[${index}]`)));
  }
  if (typeof value === 'string' && rule.minLength !== undefined && value.trim().length < rule.minLength) errors.push(`${location}: empty value`);
  return errors;
}

function graphErrors(tasks) {
  const errors = [];
  const byId = new Map();
  for (const task of tasks) {
    if (byId.has(task.taskRef)) errors.push(`duplicate taskRef: ${task.taskRef}`);
    byId.set(task.taskRef, task);
  }
  for (const task of tasks) {
    for (const dep of task.dependsOn) {
      if (!byId.has(dep)) errors.push(`${task.taskRef}: unknown dependency ${dep}`);
      if (dep === task.taskRef) errors.push(`${task.taskRef}: self dependency`);
    }
    if (task.status === 'PASS' && (!Array.isArray(task.evidenceRef) || task.evidenceRef.length === 0)) errors.push(`${task.taskRef}: PASS requires evidenceRef`);
    if (task.status === 'PASS' && (!Array.isArray(task.verification) || task.verification.length === 0)) errors.push(`${task.taskRef}: PASS requires verification commands`);
    if (task.status === 'PASS') for (const dep of task.dependsOn) {
      if (byId.has(dep) && byId.get(dep).status !== 'PASS') errors.push(`${task.taskRef}: PASS requires completed dependency ${dep}`);
    }
    if (['BLOCKED', 'FAIL', 'SKIPPED'].includes(task.status) && !nonempty(task.notes)) errors.push(`${task.taskRef}: ${task.status} requires notes`);
    if (task.risk === 'high' && task.executionMode !== 'human-gated' && !nonempty(task.notes) && !task.plan?.riskRationale) errors.push(`${task.taskRef}: high risk requires human-gated mode or notes`);
  }
  const visiting = new Set(), visited = new Set();
  const visit = id => {
    if (visiting.has(id)) { errors.push(`cycle detected at ${id}`); return; }
    if (visited.has(id) || !byId.has(id)) return;
    visiting.add(id);
    for (const dep of byId.get(id).dependsOn) visit(dep);
    visiting.delete(id); visited.add(id);
  };
  for (const id of byId.keys()) visit(id);
  const roots = tasks.filter(task => task.dependsOn.length === 0);
  if (!roots.length) errors.push('DAG requires at least one root task');
  const reachable = new Set();
  const walk = id => { if (reachable.has(id) || !byId.has(id)) return; reachable.add(id); for (const task of tasks) if (task.dependsOn.includes(id)) walk(task.taskRef); };
  for (const root of roots) walk(root.taskRef);
  for (const task of tasks) if (!reachable.has(task.taskRef)) errors.push(`${task.taskRef}: unreachable from any root`);
  const acceptance = new Set(tasks.flatMap(task => task.acceptanceRef));
  if (acceptance.size === 0) errors.push('DAG requires acceptance references');
  return errors;
}


const sha256 = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const revision = value => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
const timestamp = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])])) : value;
const hash = value => createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
const specBinding = dag => dag.sourceRefs.find(ref => ref.startsWith('feature-spec-sha256:'))?.slice('feature-spec-sha256:'.length);

// Enhanced Markdown mirrors only six frontmatter fields as JSON-compatible
// YAML values. Do not add a YAML interpreter or treat prose as a second DAG.
function checkFrontmatter(text, dag) {
  const header = text.trimStart().match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
  if (!header) throw new Error('TASK_DAG_FRONTMATTER_MISSING');
  const fields = ['tasksRef','featureRef','contractVersion','sourceRefs','statusAuthority','createdAt'];
  const seen = new Set();
  for (const line of header.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const match = line.match(/^([A-Za-z][A-Za-z0-9]*):\s*(.+)$/);
    if (!match || !fields.includes(match[1]) || seen.has(match[1])) throw new Error('TASK_DAG_FRONTMATTER_INVALID');
    seen.add(match[1]);
    let value;
    try { value = parseContractJSON(match[2]); } catch { throw new Error('TASK_DAG_FRONTMATTER_INVALID'); }
    if (JSON.stringify(value) !== JSON.stringify(dag[match[1]])) throw new Error('TASK_DAG_FRONTMATTER_MISMATCH');
  }
  if (seen.size !== fields.length) throw new Error('TASK_DAG_FRONTMATTER_MISSING');
}

// Plan hash excludes evidence, tracker snapshot, approval and narrative notes.
// The current Spec digest and transitive prerequisite plans are load-bearing.
export function taskPlanDigests(dag) {
  const byId = new Map(dag.tasks.map(task => [task.taskRef, task])), result = new Map(), visiting = new Set();
  function digest(id) {
    if (result.has(id)) return result.get(id);
    if (visiting.has(id) || !byId.has(id)) throw new Error('TASK_DAG_INVALID_PLAN_GRAPH');
    visiting.add(id);
    const {status, evidenceRef, notes, planeRef, approval, ...plan} = byId.get(id);
    const value = hash({featureRef:dag.featureRef,tasksRef:dag.tasksRef,specDigest:specBinding(dag),plan,prerequisites:plan.dependsOn.map(digest)});
    visiting.delete(id); result.set(id,value); return value;
  }
  for (const id of byId.keys()) digest(id);
  return result;
}

const safePath = value => typeof value === 'string' && !/[\x00-\x1f\\:*?"<>|]/.test(value) && !path.posix.isAbsolute(value)
  && value.replace(/\/$/, '').split('/').every(part => part && part !== '.' && part !== '..' && !/[. ]$/.test(part) && !['.git','.aib-runtime','.lingmiao'].includes(part.toLowerCase()));
const overlap = (a,b) => {
  a=a.toLowerCase(); b=b.toLowerCase();
  const x=a.replace(/\/$/,''), y=b.replace(/\/$/,'');
  return x===y || (a.endsWith('/') && b.startsWith(a)) || (b.endsWith('/') && a.startsWith(b));
};
const pairOverlap = (a=[],b=[]) => a.some(x => b.some(y => overlap(x,y)));
const declared = task => ['writePaths','readPaths','protectedPaths','resources','consumes','produces'].every(key => Array.isArray(task.plan?.[key]));

function approvalErrors(task, dag, digest, now = new Date()) {
  if (!task.approval) return task.status==='PASS' && task.plan.gate ? ['PASS requires scoped approval'] : [];
  const a=task.approval;
  if (!task.plan.gate || a.scope!==task.plan.gate.scope || a.featureSpecDigest!==specBinding(dag) || a.taskPlanDigest!==digest || !revision(a.candidate)
    || !timestamp(a.approvedAt) || Date.parse(a.approvedAt)>now.getTime()
    || (a.expiresAt!==undefined && (!timestamp(a.expiresAt) || Date.parse(a.expiresAt)<=Date.parse(a.approvedAt)))) return ['approval does not bind the current task, Spec, scope or valid timestamp'];
  return [];
}

function enhancedErrors(dag, {feature, featureSpecDigest, featureAcceptance, previousDag, now = new Date()} = {}) {
  const errors=[];
  if (previousDag !== undefined) {
    if (validateTaskDag(previousDag,{now}).length || previousDag.tasksRef!==dag.tasksRef || previousDag.featureRef!==dag.featureRef || previousDag.createdAt!==dag.createdAt) errors.push('previous DAG must be valid and have the same stable identity');
    else if (previousDag.planning && !dag.planning) errors.push('enhanced Task DAG cannot be downgraded');
  }
  if (!dag.planning) {
    if (dag.tasks.some(t=>t.plan || t.approval)) errors.push('task plan/approval requires the enhanced planning contract');
    return errors;
  }
  if (!sha256(specBinding(dag))) errors.push('enhanced planning requires the Feature Spec content binding');
  if (feature && (!featureSpecDigest || !Array.isArray(featureAcceptance))) errors.push('enhanced planning requires linked Feature acceptance context');
  if (dag.tasks.some(t=>!t.plan)) return [...errors,'every active task requires enhanced plan metadata'];
  const active=new Set(dag.tasks.map(t=>t.taskRef)), retired=new Map(), byId=new Map(dag.tasks.map(t=>[t.taskRef,t]));
  for (const entry of dag.planning.retired) {
    if (active.has(entry.taskRef) || retired.has(entry.taskRef)) errors.push('retired task ID is active or repeated');
    retired.set(entry.taskRef,entry);
  }
  for (const entry of retired.values()) for (const target of entry.replacedBy) if (target===entry.taskRef || (!active.has(target) && !retired.has(target))) errors.push('retired task has invalid replacement');
  const retiredVisited=new Set(), retiredVisiting=new Set();
  function visitRetired(id) {
    if (retiredVisiting.has(id)) { errors.push('retired task lineage contains a cycle'); return; }
    if (!retired.has(id) || retiredVisited.has(id)) return;
    retiredVisiting.add(id); retired.get(id).replacedBy.forEach(visitRetired); retiredVisiting.delete(id); retiredVisited.add(id);
  }
  retired.forEach((_,id)=>visitRetired(id));
  if (previousDag && !validateSchema(previousDag).length) {
    for (const old of previousDag.tasks) if (!active.has(old.taskRef) && !retired.has(old.taskRef)) errors.push('historical task ID was lost: '+old.taskRef);
    for (const old of previousDag.planning?.retired || []) if (!retired.has(old.taskRef) || hash(retired.get(old.taskRef))!==hash(old)) errors.push('retired task history was lost, changed or reused: '+old.taskRef);
  }
  const expected = Array.isArray(featureAcceptance) ? new Map(featureAcceptance.map(x=>[x.id,new Set(x.profiles)])) : null;
  const covered=new Set(), producers=new Map(), digests=taskPlanDigests(dag);
  const hasAncestor=(id,ancestor,seen=new Set())=>{
    if (seen.has(id)) return false; seen.add(id);
    return byId.get(id).dependsOn.some(dep=>dep===ancestor || hasAncestor(dep,ancestor,seen));
  };
  for (const task of dag.tasks) {
    const p=task.plan;
    if (task.status!=='BLOCKED' && !task.verification?.length) errors.push(task.taskRef+': verification plan is required');
    if (['parallel','delegated'].includes(task.executionMode) && !declared(task)) errors.push(task.taskRef+': parallel/delegated scope declarations required');
    if (task.risk==='high' && (!p.riskRationale || !p.reviewGate)) errors.push(task.taskRef+': high risk requires rationale and review gate');
    if (task.executionMode==='human-gated' && !p.gate) errors.push(task.taskRef+': human gate requires scope and reason');
    for (const message of approvalErrors(task,dag,digests.get(task.taskRef),now)) errors.push(task.taskRef+': '+message);
    for (const field of ['writePaths','readPaths','protectedPaths']) if ((p[field]||[]).some(value=>!safePath(value))) errors.push(task.taskRef+': unsafe '+field);
    if (pairOverlap(p.writePaths,p.protectedPaths)) errors.push(task.taskRef+': writes overlap protected scope');
    for (const claim of p.profileCoverage) {
      if (!task.acceptanceRef.includes(claim.acceptanceRef) || (expected && !expected.get(claim.acceptanceRef)?.has(claim.targetProfile))) errors.push(task.taskRef+': unknown AC/profile coverage');
      covered.add(claim.acceptanceRef+'@'+claim.targetProfile);
    }
    for (const name of p.produces||[]) {
      if (producers.has(name)) errors.push('interface has multiple producers: '+name);
      producers.set(name,task.taskRef);
    }
  }
  if (expected) for (const [id,profiles] of expected) for (const profile of profiles) if (!covered.has(id+'@'+profile)) errors.push('uncovered Feature acceptance profile: '+id+'@'+profile);
  for (const task of dag.tasks) for (const name of task.plan.consumes||[]) {
    const producer=producers.get(name);
    if (!producer || !hasAncestor(task.taskRef,producer)) errors.push(task.taskRef+': internal interface lacks producer dependency: '+name);
  }
  return errors;
}

// Local task completion is not final Feature acceptance. Validate retained
// evidence IDs against the current task/Spec, without re-labelling old proof.
export function taskEvidenceErrors(dag, records, {candidate, requireProfiles = false, now = new Date()} = {}) {
  if (!dag.planning) return [];
  if (!Array.isArray(records)) return ['task evidence records must be an array'];
  const errors=[], byId=new Map(), digests=taskPlanDigests(dag);
  for (const record of records) {
    if (byId.has(record?.evidenceId)) errors.push('duplicate task evidence ID');
    byId.set(record?.evidenceId,record);
  }
  for (const task of dag.tasks.filter(t=>t.status==='PASS')) {
    const covered=new Set(), coveredProfiles=new Set();
    for (const ref of task.evidenceRef||[]) {
      const evidence=byId.get(ref);
      if (!evidence || evidence.status!=='PASS' || evidence.taskRef!==task.taskRef || evidence.taskPlanDigest!==digests.get(task.taskRef) || evidence.featureSpecDigest!==specBinding(dag)
        || validateEvidenceRecord(evidence,{candidate,now}).length) {
        errors.push(task.taskRef+': missing, invalid or stale task evidence '+ref); continue;
      }
      for (const ac of evidence.acceptanceRefs||[]) {
        if (!task.acceptanceRef.includes(ac)) errors.push(task.taskRef+': task evidence refers to unrelated acceptance '+ac);
        else { covered.add(ac); if (evidence.targetProfile) coveredProfiles.add(ac+'@'+evidence.targetProfile); }
      }
    }
    for (const ac of task.acceptanceRef) if (!covered.has(ac)) errors.push(task.taskRef+': no current task evidence for '+ac);
    if (requireProfiles) for (const claim of task.plan.profileCoverage) if (!coveredProfiles.has(claim.acceptanceRef+'@'+claim.targetProfile)) errors.push(task.taskRef+': no current task evidence for '+claim.acceptanceRef+'@'+claim.targetProfile);
  }
  return errors;
}

function parallelInfo(dag, ready) {
  const byId=new Map(dag.tasks.map(t=>[t.taskRef,t])), pairs=[], conflicts=[];
  for (let i=0;i<ready.length;i++) for (let j=i+1;j<ready.length;j++) {
    const a=byId.get(ready[i]),b=byId.get(ready[j]), p=a.plan,q=b.plan,reasons=[];
    if (!declared(a)||!declared(b)) reasons.push('undeclared scope');
    if (a.executionMode!=='parallel'||b.executionMode!=='parallel') reasons.push('not planned for parallel execution');
    if (pairOverlap(p.writePaths,q.writePaths)||pairOverlap(p.writePaths,q.readPaths)||pairOverlap(q.writePaths,p.readPaths)||pairOverlap(p.writePaths,q.protectedPaths)||pairOverlap(q.writePaths,p.protectedPaths)) reasons.push('declared path conflict');
    if ((p.resources||[]).some(r=>(q.resources||[]).some(s=>r.toLowerCase()===s.toLowerCase()))) reasons.push('shared exclusive resource');
    if (reasons.length) conflicts.push({tasks:[a.taskRef,b.taskRef],reasons});
    else pairs.push([a.taskRef,b.taskRef]);
  }
  const chains=new Map();
  function chain(id) {
    if (!chains.has(id)) {
      const prior=byId.get(id).dependsOn.map(chain).sort((a,b)=>b.length-a.length)[0]||[];
      chains.set(id,[...prior,id]);
    }
    return chains.get(id);
  }
  const longestDependencyChain=dag.tasks.map(t=>chain(t.taskRef)).sort((a,b)=>b.length-a.length)[0]||[];
  return {parallelCandidatePairs:pairs,parallelConflicts:conflicts,longestDependencyChain,parallelSafety:'CANDIDATES_ONLY'};
}

export function validateTaskDag(value, options = {}) {
  const {feature, acceptanceRefs: suppliedRefs, featureSpecDigest, records, candidate, now} = options;
  let acceptanceRefs = suppliedRefs;
  const errors = validateSchema(value);
  if (errors.length) return errors;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value.createdAt) || !Number.isFinite(Date.parse(value.createdAt))) errors.push('createdAt: expected an ISO-8601 timestamp with timezone');
  errors.push(...graphErrors(value.tasks));
  const bindings=value.sourceRefs.filter(ref=>ref.startsWith('feature-spec-sha256:'));
  if (bindings.length>1 || bindings.some(ref=>!/^feature-spec-sha256:[a-f0-9]{64}$/.test(ref))) errors.push('invalid or repeated Feature Spec content binding');
  if (featureSpecDigest !== undefined && (bindings.length!==1 || bindings[0]!=='feature-spec-sha256:'+featureSpecDigest)) errors.push('Task DAG is not bound to the current Feature Spec content');
  if (feature && bindings.length && featureSpecDigest===undefined) errors.push('enhanced Feature binding cannot be downgraded to an unlinked Spec');
  if (feature) {
    if (feature.featureRef !== value.featureRef) errors.push('featureRef: Task DAG does not belong to the supplied Feature Spec');
    if (!Array.isArray(feature.acceptance) || !feature.acceptance.length) errors.push('Feature Spec requires acceptance items');
    if (!acceptanceRefs && Array.isArray(feature.acceptance)) {
      acceptanceRefs = feature.acceptance.map(item => typeof item === 'string' ? item.match(/^\s*(AC-[A-Za-z0-9._-]+)(?=\s|:|：|$)/)?.[1] : undefined);
      if (acceptanceRefs.some(ref => !ref)) errors.push('Feature Spec acceptance items need stable AC-* IDs before machine coverage verification');
    }
  }
  if (acceptanceRefs) {
    if (!Array.isArray(acceptanceRefs) || !acceptanceRefs.length || acceptanceRefs.some(ref => !nonempty(ref))) errors.push('acceptanceRefs: expected nonempty stable Feature Spec references');
    else {
      const expected = new Set(acceptanceRefs), actual = new Set(value.tasks.flatMap(task => task.acceptanceRef));
      if (expected.size !== acceptanceRefs.length) errors.push('Feature Spec contains duplicate acceptance IDs');
      for (const ref of expected) if (!actual.has(ref)) errors.push(`uncovered Feature Spec acceptance: ${ref}`);
      for (const ref of actual) if (!expected.has(ref)) errors.push(`unknown Feature Spec acceptance: ${ref}`);
    }
  }
  if (!errors.length) errors.push(...enhancedErrors(value, options));
  if (!errors.length && value.planning && records !== undefined) errors.push(...taskEvidenceErrors(value,records,{candidate,now}));
  return errors;
}

// Recompute from the one authoritative DAG on every call; this creates no ledger,
// never clears a blocker, and does not claim to have queried Plane / Agent-OS.
export function taskFrontier(value, options = {}) {
  const errors = validateTaskDag(value, options);
  if (errors.length) return { status: 'BLOCKED', errors, ready: [], readOnly: true };
  if (value.planning && (!options.featureSpecDigest || !Array.isArray(options.featureAcceptance) || (value.tasks.some(t=>t.status==='PASS') && options.records===undefined))) return {status:'BLOCKED',readinessStatus:'BLOCKED',ready:[],readOnly:true,trackerVerification:'NOT_RUN',errors:['Enhanced frontier requires current Feature context and retained evidence for every completed task']};
  const byId = new Map(value.tasks.map(task => [task.taskRef, task]));
  const result = { status: 'PASS', validationScope: 'machine-contract', statusAuthority: value.statusAuthority, trackerVerification: 'NOT_RUN', readOnly: true, ready: [], gated: [], blocked: [], failed: [], completed: [], skipped: [] };
  for (const task of value.tasks) {
    if (task.status === 'PASS') { result.completed.push(task.taskRef); continue; }
    if (task.status === 'FAIL') { result.failed.push(task.taskRef); continue; }
    if (task.status === 'SKIPPED') { result.skipped.push(task.taskRef); continue; }
    const dependencies = task.dependsOn.filter(ref => byId.get(ref).status !== 'PASS');
    if (task.status === 'BLOCKED' || dependencies.length) {
      result.blocked.push({ taskRef: task.taskRef, dependencies, reason: task.status === 'BLOCKED' ? task.notes : 'dependencies are not PASS' });
    } else if (task.executionMode === 'human-gated' || task.plan?.gate) result.gated.push(task.taskRef);
    else result.ready.push(task.taskRef);
  }
  if (value.planning) {
    const digests=taskPlanDigests(value), now=options.now||new Date();
    Object.assign(result,parallelInfo(value,result.ready),{taskPlanDigests:Object.fromEntries(digests),approvalCandidates:result.gated.filter(id=>{
      const approval=byId.get(id).approval;
      return approval && revision(options.candidate) && approval.candidate===options.candidate && (!approval.expiresAt || Date.parse(approval.expiresAt)>now.getTime());
    }),approvalVerification:'NOT_RUN',taskEvidenceStatus:options.records===undefined?'NOT_RUN':'PASS'});
  }
  result.nextRoute = result.completed.length === value.tasks.length ? 'dev-verify' : 'dev-build';
  result.readinessStatus = result.ready.length || result.nextRoute === 'dev-verify' ? 'PASS' : 'BLOCKED';
  return result;
}

// Pure presentation of declared prerequisites, not a readiness or scheduling
// decision. Synthetic node IDs and an allowlisted label prevent Mermaid syntax
// or directives from being injected through task text.
function dependencyMermaid(dag) {
  const ids = new Map(dag.tasks.map((task, index) => [task.taskRef, 'T' + (index + 1)]));
  const label = (value, max) => Array.from(value.replace(/[^\p{L}\p{N}\p{M} ._()+:/-]/gu, ' ').replace(/ +/g, ' ').trim()).slice(0, max).join('');
  const lines = ['flowchart TD'];
  for (const task of dag.tasks) {
    const id = ids.get(task.taskRef);
    lines.push('  ' + id + '["' + (label(task.taskRef, 64) || id) + ': ' + (label(task.result, 80) || 'Task') + '"]');
  }
  for (const task of dag.tasks) for (const dep of task.dependsOn) lines.push('  ' + ids.get(dep) + ' --> ' + ids.get(task.taskRef));
  return lines.join('\n');
}

// A derived view is advisory. Report stale or missing presentation separately
// from the canonical contract and never mutate the file during validation.
function dependencyDiagramStatus(source, dag, diagram) {
  if (source.trimStart().startsWith('{')) return 'NOT_APPLICABLE';
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const start = '<!-- AIB_TASK_DEPENDENCIES_START -->';
  const end = '<!-- AIB_TASK_DEPENDENCIES_END -->';
  const starts = [], ends = [];
  lines.forEach((line,i)=>{
    if (line.trim()===start) starts.push(i);
    if (line.trim()===end) ends.push(i);
  });
  if (!starts.length && !ends.length) return dag.tasks.some(task=>task.dependsOn.length) ? 'MISSING' : 'NOT_APPLICABLE';
  if (starts.length!==1 || ends.length!==1 || ends[0]<=starts[0]) return 'STALE';
  const expected = [String.fromCharCode(96).repeat(3)+'mermaid',diagram,String.fromCharCode(96).repeat(3)].join('\n');
  return lines.slice(starts[0]+1,ends[0]).join('\n').trim()===expected ? 'MATCH' : 'STALE';
}

function main() {
  const args = process.argv.slice(2);
  const options = {};
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--frontier' && !options.frontier) options.frontier = true;
    else if (arg === '--diagram' && !options.diagram) options.diagram = true;
    else if (arg==='--evidence' && args[index+1] && !args[index+1].startsWith('--')) (options.evidence ||= []).push(args[++index]);
    else if (['--file', '--feature-spec','--previous-dag','--candidate'].includes(arg) && !options[arg] && args[index + 1] && !args[index + 1].startsWith('--')) options[arg] = args[++index];
    else throw new Error('Use --file <tasks.md|tasks.json> [--feature-spec <feature-spec.md|json>] [--previous-dag <file>] [--evidence <file>] [--candidate <SHA>] [--frontier] [--diagram]');
  }
  if (!options['--file']) throw new Error('Use --file <tasks.md|tasks.json> [--feature-spec <feature-spec.md|json>] [--frontier] [--diagram]');
  const file = path.resolve(options['--file']);
  if (options['--candidate'] && !revision(options['--candidate'])) throw new Error('TASK_DAG_INVALID_CANDIDATE');
  if (options.frontier || options.diagram || options.evidence || options['--previous-dag']) {
    const root = fs.realpathSync(resolveProjectRoot());
    for (const source of [options['--file'],options['--feature-spec'],options['--previous-dag'],...(options.evidence||[])].filter(Boolean)) {
      const resolved = fs.realpathSync(path.resolve(source));
      const relative = path.relative(root, resolved);
      if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error('TASK_DAG_SOURCE_OUTSIDE_PROJECT');
    }
  }
  const taskSource = fs.readFileSync(file, 'utf8');
  const value = extractTaskDag(taskSource);
  const context = {}, errors = [];
  if (options['--previous-dag']) context.previousDag=extractTaskDag(fs.readFileSync(path.resolve(options['--previous-dag']),'utf8'));
  if (options.evidence) context.records=options.evidence.flatMap(file=>evidenceRecords(parseContractJSON(fs.readFileSync(path.resolve(file),'utf8'))));
  if (options['--candidate']) context.candidate=options['--candidate'];
  if (options['--feature-spec']) {
    const text = fs.readFileSync(path.resolve(options['--feature-spec']), 'utf8');
    context.feature = extractFeatureSpec(text);
    const result = validateFeature(context.feature, { body: text });
    errors.push(...result.errors.map(error => `Feature Spec: ${error}`));
    if (context.feature.contractVersion !== 'dev-spec/v1') errors.push('Feature Spec: dev-tasks requires a dev-spec/v1 handoff, not an unfinished refinement');
    context.acceptanceRefs = result.acceptanceRefs;
    context.featureSpecDigest = result.specDigest;
    context.featureAcceptance = featureEvidenceRequirements(text);
  }
  errors.push(...validateTaskDag(value, context));
  const frontier = options.frontier ? errors.length ? {status:'BLOCKED',ready:[],errors:[...errors],readOnly:true} : taskFrontier(value,context) : undefined;
  const structurallyValid = errors.length===0;
  if (structurallyValid && frontier?.status==='BLOCKED') errors.push(...frontier.errors);
  const taskChanges = structurallyValid && context.previousDag && value.planning ? (() => {
    const prior=taskPlanDigests(context.previousDag), current=taskPlanDigests(value);
    return {added:[...current.keys()].filter(id=>!prior.has(id)),retired:[...prior.keys()].filter(id=>!current.has(id)),revalidationRequired:[...current.keys()].filter(id=>prior.has(id)&&prior.get(id)!==current.get(id)),unchanged:[...current.keys()].filter(id=>prior.has(id)&&prior.get(id)===current.get(id))};
  })() : undefined;
  const diagram = options.diagram && structurallyValid ? dependencyMermaid(value) : undefined;
  console.log(JSON.stringify({ status: errors.length ? 'BLOCKED' : 'PASS', validationScope: 'machine-contract', acceptanceCoverage: options['--feature-spec'] ? errors.length ? 'BLOCKED' : 'PASS' : 'NOT_RUN', planningCoverage: value.planning && context.featureSpecDigest ? errors.length?'BLOCKED':'PASS':'NOT_RUN', historyStatus: context.previousDag ? errors.length?'BLOCKED':'PASS':'NOT_RUN', taskEvidenceStatus: value.planning && context.records!==undefined ? errors.length?'BLOCKED':'PASS':'NOT_RUN', file, errors, tasks: value.tasks?.length || 0, ...(taskChanges ? {taskChanges} : {}), ...(diagram !== undefined ? {dependencyMermaid: diagram, diagramStatus: dependencyDiagramStatus(taskSource,value,diagram)} : {}), ...(frontier ? {frontier} : {}) }));
  process.exitCode = errors.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { main(); } catch (error) { console.log(JSON.stringify({ status: 'BLOCKED', errors: [error.code || (/^TASK_DAG_|^Use --file/.test(error.message) ? error.message : 'TASK_DAG_READ_FAILED')] })); process.exitCode = 1; }
}
