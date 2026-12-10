#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseContractJSON } from '../../../scripts/lib/contract-json.mjs';
import { resolveProjectRoot } from '../../../scripts/lib/project-storage.mjs';
import { candidateDocInventory, candidateDocDigest, docAuditErrors, docAuditEvidenceErrors, readDocEvidenceFile } from '../../../contracts/documents/doc-contract.mjs';
import { validateEvidenceIndex, evidenceRecords } from '../../../contracts/evidence/validate-evidence.mjs';
try {
  const [mode,...args]=process.argv.slice(2), opts={};
  for(let i=0;i<args.length;i+=2) {
    const k=args[i],v=args[i+1];
    if(!['--root','--file','--path'].includes(k)||!v||Object.hasOwn(opts,k)) throw new Error('INVALID_ARGUMENT');
    opts[k]=v;
  }
  if(!opts['--file']||!['inventory','digest','check'].includes(mode)) throw new Error('INVALID_ARGUMENT');
  const root=opts['--root']?resolveProjectRoot({cwd:path.resolve(opts['--root']),env:{...process.env,AIB_PROJECT_ROOT:undefined}}):resolveProjectRoot();
  const file=opts['--file'];
  if(fs.lstatSync(file).isSymbolicLink()||fs.statSync(file).size>4*1024*1024) throw new Error('INVALID_INPUT');
  const record=parseContractJSON(fs.readFileSync(file,'utf8'));
  const candidate=record.candidate||record;
  if(mode==='inventory') console.log(JSON.stringify(candidateDocInventory(root,candidate)));
  else if(mode==='digest') console.log(JSON.stringify({path:opts['--path'],digest:candidateDocDigest(root,candidate,opts['--path'])}));
  else {
    const errors=docAuditErrors(record.docAudit,candidate,{root,primary:record.docsImpact});
    if (!errors.length && record.docAudit.impacts.some(row=>row.disposition==='required')) {
      const records=[];
      if(!Array.isArray(record.evidenceRefs)||!record.evidenceRefs.length) errors.push('retained documentation evidence is required before target');
      else for (const ref of record.evidenceRefs) {
        const index=parseContractJSON(readDocEvidenceFile(root,ref));
        errors.push(...validateEvidenceIndex(index,{candidate:candidate.candidateSha}));records.push(...evidenceRecords(index));
      }
      if(new Set(records.map(e=>e?.evidenceId)).size!==records.length) errors.push('duplicate retained evidence identity');
      errors.push(...docAuditEvidenceErrors(record.docAudit,records,candidate.candidateSha));
    }
    console.log(JSON.stringify({status:errors.length?'BLOCKED':'PASS',scope:'candidate-identity-inventory-and-source-bytes',hostVerification:'NOT_RUN',errors}));
    if(errors.length) process.exitCode=1;
  }
} catch {console.log(JSON.stringify({status:'BLOCKED',reason:'DOC_INPUT_OR_GIT_UNAVAILABLE'}));process.exitCode=1;}
