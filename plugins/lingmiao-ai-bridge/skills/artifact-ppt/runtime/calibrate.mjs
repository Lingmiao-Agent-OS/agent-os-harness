#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
const args=process.argv.slice(2),fallback=args.includes('--fallback');
for(const flag of ['--fallback']){const i=args.indexOf(flag);if(i>=0)args.splice(i,1);}
const input=args.shift(),output=args.shift();
if(!input||!output){console.error('Usage: node calibrate.mjs deck.json calibration.json [--fallback]');process.exitCode=2;}
else{try{JSON.parse(fs.readFileSync(input,'utf8'));const record=fallback?{status:'NOT_RUN',source:'artifact-ppt deterministic fallback',rates:{title:1.5,subtitle:3.4,body:3.4,caption:7.1,kpi:1.4},note:'Use only for local diagnosis; real browser calibration must be recorded by the configured Playwright boundary.'}:{status:'BLOCKED',source:'artifact-ppt Playwright boundary',rates:null,reason:'No in-skill browser download or measurement is attempted. Run the configured Playwright calibration adapter and pass its JSON to deck-render.mjs.'};fs.mkdirSync(path.dirname(path.resolve(output)),{recursive:true});fs.writeFileSync(output,JSON.stringify(record,null,2));console.log(JSON.stringify(record,null,2));if(!fallback)process.exitCode=3;}catch(error){console.error(JSON.stringify({status:'FAIL',error:error.message}));process.exitCode=1;}}
