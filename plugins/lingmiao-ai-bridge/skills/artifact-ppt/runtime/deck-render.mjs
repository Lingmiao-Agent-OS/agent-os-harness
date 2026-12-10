#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { renderDeck } from './deck-renderer.mjs';
import { runGates, validateDeckIR } from './deck-gates.mjs';

function validRateTree(value) {
  if (Number.isFinite(value)) return value > 0;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const values = Object.values(value);
  return values.length > 0 && values.every(validRateTree);
}

function validCalibration(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (!['PASS', 'BLOCKED', 'NOT_RUN'].includes(value.status)) return false;
  if (value.status === 'BLOCKED') return value.rates === null;
  return validRateTree(value.rates);
}
function usage(){console.error('Usage: node deck-render.mjs [--check] [--skip-gates] [--calibration file] input.json [output.html]');}
const args=process.argv.slice(2),check=args.includes('--check'),skip=args.includes('--skip-gates');for(const flag of ['--check','--skip-gates']){const i=args.indexOf(flag);if(i>=0)args.splice(i,1);}const calibrationIndex=args.indexOf('--calibration');let calibration=null;if(calibrationIndex>=0){const p=args.splice(calibrationIndex,2)[1];calibration=JSON.parse(fs.readFileSync(p,'utf8'));}const input=args.shift();const output=args.shift();
if(!input){usage();process.exitCode=2;}else{try{const deck=JSON.parse(fs.readFileSync(input,'utf8')),validation=validateDeckIR(deck);
if(calibration&&!validCalibration(calibration))throw Object.assign(new Error('calibration record is invalid'),{diagnostics:calibration});if(calibration&&calibration.status!=='PASS')throw Object.assign(new Error(calibration.status==='BLOCKED'?'browser calibration is BLOCKED':'calibration status must be PASS for publish'),{diagnostics:calibration});if(validation.errors.length)throw Object.assign(new Error('deck IR validation failed'),{diagnostics:validation});if(check){console.log(JSON.stringify({ok:true,validation},null,2));}else{if(!output)throw new Error('output path is required');const html=renderDeck(deck);const gates=skip?{ok:true,errors:[],warnings:[{code:'GATES_SKIPPED',message:'--skip-gates is diagnosis-only'}],skipped:[]}:runGates({deck,html,calibration});if(!gates.ok)throw Object.assign(new Error('P0 gates failed'),{diagnostics:gates});const absolute=path.resolve(output),temp=`${absolute}.tmp-${process.pid}-${Date.now()}`;fs.mkdirSync(path.dirname(absolute),{recursive:true});fs.writeFileSync(temp,html,'utf8');fs.renameSync(temp,absolute);console.log(JSON.stringify({ok:true,output:absolute,validation,gates},null,2));}}catch(error){console.error(JSON.stringify({ok:false,error:error.message,diagnostics:error.diagnostics||null},null,2));process.exitCode=1;}}
