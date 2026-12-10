#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { validateReviewRecord } from '../review/validate-review.mjs';
import { validateSchema } from '../lib/schema-validation.mjs';
import { evidenceRecords, validateEvidenceIndex } from '../evidence/validate-evidence.mjs';
import { extractFeatureSpec, extractFeatureLinks, validateFeature, featureEvidenceRequirements, validateFeatureEvidenceLinks } from '../feature/validate-feature.mjs';
import { extractTaskDag, validateTaskDag, taskEvidenceErrors, taskPlanDigests } from '../task/validate-task-dag.mjs';
import { extractBugRecord, validateBugRecord } from '../bug/validate-bug-record.mjs';
import { projectGitEnvironment, resolveProjectRoot } from '../../scripts/lib/project-storage.mjs';
import { parseContractJSON } from '../../scripts/lib/contract-json.mjs';
import { contractDigest, hashBytes, reviewBindingErrors, reviewTupleGitErrors } from '../review/review-contract.mjs';
import { deliveryV2Errors, deliveryV2BindingErrors } from './delivery-contract.mjs';
import { docAuditErrors, docAuditEvidenceErrors } from '../documents/doc-contract.mjs';
import { candidateRegressionErrors, validateBugOrigin } from '../bug/debug-contract.mjs';
import { verifyVisualLoopBundle } from '../ui/visual-fidelity-loop.mjs';

const schema = JSON.parse(fs.readFileSync(new URL('./delivery-record.schema.json', import.meta.url), 'utf8'));
const revision = value => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(value);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;

// Structural validation is deliberately separate from the artifact-backed ship gate.
export function validateDeliveryRecord(record) {
  const errors = validateSchema(record, schema);
  if (errors.length) return errors;
  for (const key of ['shipRef', 'reviewRef', 'reviewId']) if (!nonempty(record[key])) errors.push(`${key}: required`);
  for (const key of ['taskRefs', 'evidenceRefs', 'acceptanceRefs']) {
    const refs = record[key] || [];
    if (refs.some(value => !nonempty(value)) || new Set(refs).size !== refs.length) errors.push(`${key}: unique nonempty references required`);
  }
  if ((record.featureRef == null) === (record.bugRef == null)) errors.push('featureRef or bugRef: exactly one authority is required');
  if (record.featureRef != null && !nonempty(record.featureRef)) errors.push('featureRef: empty');
  if (record.bugRef != null && !nonempty(record.bugRef)) errors.push('bugRef: empty');
  if (record.reviewResult === 'WAIVED' && record.approval !== 'granted') errors.push('WAIVED delivery requires granted approval');
  if (record.status === 'PASS') {
    if (!record.evidenceRefs.length) errors.push('PASS delivery requires evidenceRefs');
    if (['blocked', 'required'].includes(record.approval)) errors.push('PASS delivery cannot have unresolved approval');
    if (['release', 'deploy'].includes(record.target) && record.approval !== 'granted') errors.push('release/deploy requires granted approval');
  }
  if (record.status !== 'PASS' && !nonempty(record.notes)) errors.push(`${record.status} delivery requires notes`);
  return errors;
}

function retainedPath(root, ref, base = root) {
  if (!nonempty(ref) || /[\0\r\n\\]/.test(ref) || path.isAbsolute(ref) || path.win32.isAbsolute(ref)
    || ref.includes('://') || ref.split('/').some(part => part === '..' || part === '.aib-runtime' || part === '.lingmiao' || part === '.git')) throw new Error('delivery reference must be a retained project-relative file');
  const file = path.resolve(base, ref);
  if (!file.startsWith(root + path.sep)) throw new Error('delivery reference escapes this project');
  let current = root;
  for (const part of path.relative(root, file).split(path.sep)) {
    current = path.join(current, part);
    if (fs.lstatSync(current).isSymbolicLink()) throw new Error('delivery reference cannot traverse symlinks');
  }
  if (!fs.statSync(file).isFile()) throw new Error('delivery reference is not a file');
  return file;
}

function readTextRecord(root, ref) {
  const file = retainedPath(root, ref);
  const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
  try {
    const info = fs.fstatSync(fd);
    if (!info.isFile() || info.size > 4 * 1024 * 1024) throw new Error('delivery record is not a bounded regular file');
    return { file, body: fs.readFileSync(fd, 'utf8') };
  } finally { fs.closeSync(fd); }
}

function readRecord(root, ref) {
  const { file, body } = readTextRecord(root, ref);
  try { return { file, value: parseContractJSON(body) }; }
  catch (error) { if (error instanceof SyntaxError) throw new Error('INVALID_JSON'); throw error; }
}

function git(root, args) {
  const result = spawnSync('git', ['-C', root, ...args], { env: projectGitEnvironment(), encoding: 'utf8', timeout: 5000,
    maxBuffer: 4 * 1024 * 1024, windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'ignore'] });
  if (result.error || result.status !== 0) throw new Error('candidate Git objects are unavailable');
  return result.stdout;
}

export function validateBugGitChain(root, bug, candidate) {
  const errors = [];
  for (const [older,newer] of [[bug.sourceCommit,bug.fixCommit],[bug.fixCommit,candidate]]) {
    if (!revision(older) || !revision(newer)) errors.push('Bug Git chain requires full SHA');
    else {
      try { if (git(root,['merge-base',older,newer]).trim() !== older) errors.push('Bug source/fix/candidate Git ancestry mismatch; re-establish evidence after rewrite'); }
      catch { errors.push('Bug Git ancestry unavailable'); }
    }
  }
  return errors;
}

export function reviewCandidateFiles(root, record) {
  if (!revision(record?.sourceRevision) || !['commit', 'range'].includes(record?.scope?.mode)) throw new Error('a committed Review candidate is required');
  const head = record.sourceRevision;
  git(root, ['rev-parse', '--verify', `${head}^{commit}`]);
  let args;
  if (record.scope.mode === 'range') {
    if (!revision(record.scope.base)) throw new Error('Review range base must be a full SHA');
    const base = git(root, ['merge-base', record.scope.base, head]).trim();
    if (record.reviewRelation?.kind === 'incremental' && base !== record.scope.base) throw new Error('incremental Review predecessor must be an ancestor of the candidate');
    args = ['diff', '--no-ext-diff', '--no-textconv', '--find-renames', '--name-only', '-z', base, head, '--'];
  } else {
    const parents = git(root, ['rev-list', '--parents', '-n', '1', head]).trim().split(' ').slice(1);
    args = parents.length ? ['diff', '--no-ext-diff', '--no-textconv', '--find-renames', '--name-only', '-z', parents[0], head, '--']
      : ['diff-tree', '--no-commit-id', '--root', '-r', '--no-ext-diff', '--no-textconv', '--find-renames', '--name-only', '-z', head, '--'];
  }
  return [...new Set(git(root, args).split('\0').filter(Boolean))];
}

function retainedArtifact(root, base, ref) {
  if (/^https:\/\//.test(ref)) {
    const url = new URL(ref);
    if (url.username || url.password || [...url.searchParams.keys()].some(key => /token|secret|password|credential|signature|api.?key/i.test(key))) throw new Error('artifact URL contains credentials or an expiring credential');
    return 'NOT_RUN';
  }
  retainedPath(root, ref, base);
  return 'PASS';
}

export function validateDeliveryPackage(record, { root, candidate, previous = [], now = new Date() } = {}) {
  const errors = validateDeliveryRecord(record);
  let remoteArtifactStatus;
  errors.push(...deliveryV2Errors(record, { candidate }));
  if (errors.length) return { status: 'BLOCKED', errors };
  if (record.status !== 'PASS') errors.push('delivery is not complete: its recorded outcome is not PASS');
  if (!revision(candidate) || record.sourceCommit !== candidate) errors.push('delivery is stale for the candidate');
  if (errors.length) return { status: 'BLOCKED', recordStatus: record.status, errors };
  try {
    // An explicit --root is a selected review target, not a hint that another
    // project's inherited AIB_PROJECT_ROOT may replace.
    root = fs.realpathSync(root === undefined ? resolveProjectRoot()
      : resolveProjectRoot({ cwd: path.resolve(root), env: { ...process.env, AIB_PROJECT_ROOT: undefined } }));
    if (record.contractVersion === 'dev-ship/v2') errors.push(...docAuditErrors(record.docAudit,record.candidate,{root,primary:record.docsImpact}));
    let requiredAcceptance = [], tasks = [], bug, featureSpecDigest, featureAcceptance = [], taskDag, featureLinks;
    const expectedContracts = {};
    if (record.featureRef !== null) {
      const { body } = readTextRecord(root, record.featureSpecRef);
      const feature = extractFeatureSpec(body), featureValidation = validateFeature(feature, { body });
      featureLinks = extractFeatureLinks(body);
      errors.push(...featureValidation.errors.map(error => `Feature: ${error}`));
      if (feature.contractVersion !== 'dev-spec/v1' || feature.featureRef !== record.featureRef) errors.push('delivery requires its own authoritative dev-spec/v1 Feature');
      if (feature.docsImpact !== record.docsImpact) errors.push('delivery docsImpact does not match the Feature Spec');
      requiredAcceptance = featureValidation.acceptanceRefs;
      if (featureValidation.status==='PASS' && featureValidation.specDigest) { featureSpecDigest=featureValidation.specDigest; featureAcceptance=featureEvidenceRequirements(body); }
      expectedContracts.featureSpecDigest = featureSpecDigest || hashBytes(body);
      const dag = taskDag = extractTaskDag(readTextRecord(root, record.taskDagRef).body);
      errors.push(...validateTaskDag(dag, { feature, acceptanceRefs: requiredAcceptance, featureSpecDigest, featureAcceptance }).map(error => `Task DAG: ${error}`));
      tasks = Array.isArray(dag.tasks) ? dag.tasks : [];
      if (!errors.length) expectedContracts.taskPlanDigest = contractDigest(Object.fromEntries(taskPlanDigests(dag)));
      if (tasks.length !== record.taskRefs.length || tasks.some(task => !record.taskRefs.includes(task.taskRef))) errors.push('delivery taskRefs do not cover the authoritative Task DAG');
      if (record.status === 'PASS' && tasks.some(task => task.status !== 'PASS')) errors.push('delivery has incomplete execution tasks');
    } else {
      const bugBody = readTextRecord(root, record.bugRecordRef).body;
      bug = extractBugRecord(bugBody);
      expectedContracts.bugDigest = hashBytes(bugBody);
      const validation = validateBugRecord(bug);
      errors.push(...validation.errors.map(error => `Bug: ${error}`));
      if (bug.status !== 'PASS' || bug.bugRef !== record.bugRef || !validation.repairEvidenceComplete) errors.push('delivery requires its own verified Bug repair');
      if (record.contractVersion === 'dev-ship/v2' && bug.contractVersion !== 'dev-debug/v2') errors.push('new Bug delivery requires dev-debug/v2');
      if (bug.contractVersion === 'dev-debug/v2') {
        if (bug.candidateSha !== candidate) errors.push('delivery Bug candidate mismatch');
        errors.push(...validateBugGitChain(root,bug,candidate));
        if (bug.originObservationRef?.kind === 'verify-ci') errors.push(...validateBugOrigin(bug,readRecord(root,bug.originObservationRef.indexRef).value));
        for (const r of bug.architectureReviews || []) {
          const {body} = readTextRecord(root,r.evidenceRef);
          if (hashBytes(body) !== r.evidenceDigest) errors.push('architecture review evidence digest mismatch');
        }
      } else if (bug.fixCommit !== candidate) errors.push('delivery requires its own candidate-bound verified Bug repair');
      if (record.taskDagRef) errors.push('Bug-only delivery cannot claim a Feature Task DAG');
    }
    const review = readRecord(root, record.reviewRef).value;
    if (featureSpecDigest && review.featureSpecDigest!==featureSpecDigest) errors.push('Review is not bound to the current Feature Spec content');
    const previousRecords = previous.map(ref => readRecord(root, ref).value);
    const result = validateReviewRecord(review, { candidate, previousRecords, candidateFiles: reviewCandidateFiles(root, review), now });
    errors.push(...result.errors.map(error => `Review: ${error}`));
    if (review.reviewId !== record.reviewId || review.result !== record.reviewResult) errors.push('delivery and retained Review identity/result disagree');
    for (const historical of previousRecords) {
      const prior = validateReviewRecord(historical, { previousRecords: previousRecords.filter(item => item !== historical), candidateFiles: reviewCandidateFiles(root, historical), now, historical: true });
      errors.push(...prior.errors.map(error => `Review history: ${error}`));
      errors.push(...reviewTupleGitErrors(historical,root));
    }
    const records = [], indexes = [], visualBundles = new Set();
    for (const ref of record.evidenceRefs) {
      const { file, value } = readRecord(root, ref);
      indexes.push(value);
      errors.push(...validateEvidenceIndex(value, { candidate, now }).map(error => `Evidence: ${error}`));
      for (const evidence of evidenceRecords(value)) {
        if (!evidence || typeof evidence !== 'object') continue;
        records.push(evidence);
        if (evidence.kind === 'visual-fidelity' && evidence.status === 'PASS' && evidence.required !== false) {
          const refs = (evidence.artifacts || []).filter(ref => path.posix.basename(ref) === 'visual-loop.json');
          if (refs.length !== 1) errors.push('visual-fidelity PASS requires exactly one retained visual-loop.json');
          else {
            const bundleFile = retainedPath(root, refs[0], path.dirname(file));
            visualBundles.add(path.relative(root, bundleFile).split(path.sep).join('/'));
          }
        }
        for (const artifact of evidence.artifacts || []) {
          if (retainedArtifact(root, path.dirname(file), artifact) === 'NOT_RUN') remoteArtifactStatus = 'NOT_RUN';
        }
      }
    }
    const requiresVisualLoop = featureLinks?.prototype?.profiles?.some(p => p.status === 'in-scope' && ['pc','mobile-web'].includes(p.id));
    if (requiresVisualLoop && !visualBundles.size) errors.push('in-scope Web prototype requires retained visual-fidelity PASS evidence');
    for (const bundleRef of visualBundles) {
      try { verifyVisualLoopBundle({root,bundleRef,candidate,featureLinks:requiresVisualLoop?featureLinks:undefined}); }
      catch (error) { errors.push('Visual fidelity: ' + error.message); }
    }
    const handoffs = indexes.filter(index => index?.verificationHandoff !== undefined);
    if (record.contractVersion === 'dev-ship/v2') {
      errors.push(...deliveryV2BindingErrors(record, { handoff: handoffs.length === 1 ? handoffs[0] : undefined, review }));
    }
    if (bug?.contractVersion === 'dev-debug/v2') {
      if (handoffs.length !== 1 || !review.reviewTuple) errors.push('v2 Bug delivery requires retained Verify and Review tuple');
      else errors.push(...candidateRegressionErrors(bug,handoffs[0],candidate));
    }
    if (review.reviewTuple || handoffs.length) {
      if (handoffs.length !== 1) errors.push('delivery requires exactly one retained Verify handoff');
      else {
        errors.push(...reviewBindingErrors(review,handoffs[0],{root,candidate,expectedContracts}));
        for (const index of indexes.filter(value => value !== handoffs[0])) {
          if (evidenceRecords(index).some(e => e?.kind !== 'smoke' || e?.taskRef || e?.acceptanceRefs?.length)) errors.push('delivery evidence outside the reviewed Verify handoff must be ship-only smoke');
        }
      }
    }
    if (new Set(records.map(item => item.evidenceId)).size !== records.length) errors.push('duplicate evidenceId across retained evidence files');
    if (remoteArtifactStatus) errors.push('remote artifact accessibility is NOT_RUN; retain a local sanitized observation and keep the URL as a pointer');
    if (record.status === 'PASS') {
      errors.push(...validateFeatureEvidenceLinks(records,{specDigest:featureSpecDigest,acceptance:featureAcceptance}));
      if (taskDag?.planning && !errors.length) errors.push(...taskEvidenceErrors(taskDag,records,{candidate,requireProfiles:true,now}));
      if (!nonempty(record.result)) errors.push('PASS delivery requires an observed target result or link');
      if (!records.some(item => item.required !== false && item.status === 'PASS')) errors.push('PASS delivery requires applicable passing evidence');
      if (records.some(item => item.required !== false && item.status !== 'PASS')) errors.push('required verification evidence is not PASS');
      for (const acceptance of new Set([...requiredAcceptance, ...(record.acceptanceRefs || [])])) {
        if (record.featureRef !== null && !requiredAcceptance.includes(acceptance)) errors.push('delivery contains acceptance outside the authoritative Feature Spec');
        if (!records.some(item => item.status === 'PASS' && item.acceptanceRefs?.includes(acceptance))) errors.push(`acceptance has no passing evidence: ${acceptance}`);
      }
      const knownEvidence = new Set([...record.evidenceRefs, ...records.map(item => item.evidenceId)]);
      if(record.contractVersion==='dev-ship/v2') errors.push(...docAuditEvidenceErrors(record.docAudit,records,candidate));
      for (const task of tasks) if ((task.evidenceRef || []).some(ref => !knownEvidence.has(ref))) errors.push('Task evidence is absent from the retained verification package');
      for (const regression of bug?.contractVersion === 'dev-debug/v2' ? [] : (bug?.regressionEvidence || [])) if (!records.some(item => item.evidenceId === regression.evidenceId
        && item.sourceRevision === regression.sourceRevision && item.commandOrUrl === regression.commandOrUrl && item.status === 'PASS')) errors.push('Bug regression evidence is absent from the retained verification package');
      if (['release', 'deploy'].includes(record.target) && !records.some(item => item.kind === 'smoke' && item.status === 'PASS')) errors.push('release/deploy requires passing target smoke evidence');
      if (record.approval === 'granted') {
        const approval = record.approvalRecord;
        const timestamp = Date.parse(approval?.approvedAt);
        if (!approval || !nonempty(approval.approvedBy) || !nonempty(approval.scope) || approval.candidate !== candidate
          || approval.target !== record.target || !nonempty(record.targetRef) || approval.targetRef !== record.targetRef
          || !Number.isFinite(timestamp) || timestamp > now.getTime()) errors.push('granted approval must identify actor, time, scope, candidate, target and targetRef');
        if (approval?.expiresAt !== undefined) {
          const expiry = Date.parse(approval.expiresAt);
          if (!Number.isFinite(expiry) || expiry <= now.getTime() || expiry < timestamp) errors.push('delivery approval is expired or has an invalid expiry');
        }
      }
    }
  } catch (error) { errors.push(error.code ? `delivery artifact unavailable (${error.code})` : error.message); }
  return { status: errors.length ? 'BLOCKED' : 'PASS', recordStatus: record.status, validationScope: 'retained-contract-and-evidence', formalTrackerVerification: 'NOT_RUN', hostVerification: 'NOT_RUN', errors, shipRef: record.shipRef, candidate, ...(remoteArtifactStatus ? { remoteArtifactStatus } : {}) };
}

function main() {
  const args = process.argv.slice(2), options = { previous: [] };
  for (let i = 0; i < args.length; i++) {
    const key = args[i].startsWith('--') ? args[i].slice(2) : '', value = args[++i];
    if (!['file', 'root', 'candidate', 'previous'].includes(key) || !value || value.startsWith('--') || (key !== 'previous' && Object.hasOwn(options, key))) throw new Error('Use --file <delivery.json> --candidate <SHA> [--root <project>] [--previous <retained-review.json>]');
    if (key === 'previous') options.previous.push(value); else options[key] = value;
  }
  if (!options.file || !revision(options.candidate)) throw new Error('--file and --candidate are required');
  const text = fs.readFileSync(path.resolve(options.file), 'utf8');
  const blocks = options.file.endsWith('.md') ? [...text.matchAll(/^```json\r?\n([\s\S]*?)^```\s*$/gm)] : [];
  if (options.file.endsWith('.md') && blocks.length !== 1) throw new Error('delivery Markdown requires exactly one canonical JSON block');
  const record = parseContractJSON(blocks.length ? blocks[0][1] : text);
  const report = validateDeliveryPackage(record, options);
  console.log(JSON.stringify(report));
  process.exitCode = report.status === 'PASS' ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try { main(); } catch (error) { console.log(JSON.stringify({ status: 'BLOCKED', errors: [error instanceof SyntaxError ? 'INVALID_JSON' : error.code || error.message] })); process.exitCode = 1; }
}
