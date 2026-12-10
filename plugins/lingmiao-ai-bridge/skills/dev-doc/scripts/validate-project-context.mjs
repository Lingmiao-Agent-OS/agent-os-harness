#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseContractJSON } from '../../../scripts/lib/contract-json.mjs';
import { resolveProjectRoot, runtimePath } from '../../../scripts/lib/project-storage.mjs';
import { snapshotContext, inspectContext } from '../../../contracts/documents/doc-contract.mjs';
try {
  const args=process.argv.slice(2), opts={scopes:[]};
  const mode=args.shift();
  if (!['snapshot','inspect'].includes(mode)) throw new Error('INVALID_MODE');
  while(args.length) {
    const key=args.shift(), value=args.shift();
    if (!value||value.startsWith('--')||!['--root','--file','--scope'].includes(key)) throw new Error('INVALID_ARGUMENT');
    if(key==='--scope') opts.scopes.push(value);
    else if(Object.hasOwn(opts,key)) throw new Error('DUPLICATE_ARGUMENT');
    else opts[key]=value;
  }
  const root=opts['--root']?resolveProjectRoot({cwd:path.resolve(opts['--root']),env:{...process.env,AIB_PROJECT_ROOT:undefined}}):resolveProjectRoot();
  const file=opts['--file']||runtimePath(root,'project-context.json');
  let input=null;
  if(fs.existsSync(file)) {
    if(fs.lstatSync(file).isSymbolicLink()||fs.statSync(file).size>4*1024*1024) throw new Error('INVALID_CONTEXT_FILE');
    input=parseContractJSON(fs.readFileSync(file,'utf8'));
  }
  if(mode==='snapshot'&&!input) throw new Error('CONTEXT_REQUEST_REQUIRED');
  const report=mode==='snapshot'?snapshotContext(root,input):inspectContext(root,input,{scopes:opts.scopes});
  console.log(JSON.stringify(report));
  if(mode==='inspect'&&report.status!=='current') process.exitCode=1;
} catch { console.log(JSON.stringify({status:'unknown',reason:'CONTEXT_INPUT_OR_SOURCE_UNAVAILABLE'}));process.exitCode=1; }
