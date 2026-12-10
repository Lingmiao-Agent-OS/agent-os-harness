#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseContractJSON } from '../../scripts/lib/contract-json.mjs';
import { validateCoreScenarioMatrix } from './core-scenarios.mjs';

function main() {
  const args = process.argv.slice(2);
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const key = args[index];
    if (key === '--require-pass') {
      if (options.requirePass) throw new Error('CORE_SCENARIOS_INVALID_OPTIONS');
      options.requirePass = true;
      continue;
    }
    if (key !== '--file' && key !== '--candidate') throw new Error('CORE_SCENARIOS_INVALID_OPTIONS');
    const value = args[++index];
    if (!value || value.startsWith('--') || options[key]) throw new Error('CORE_SCENARIOS_INVALID_OPTIONS');
    options[key] = value;
  }
  if (!options['--file'] || !options['--candidate']) throw new Error('CORE_SCENARIOS_FILE_AND_CANDIDATE_REQUIRED');
  const value = parseContractJSON(fs.readFileSync(path.resolve(options['--file']), 'utf8'));
  const report = validateCoreScenarioMatrix(value, {
    candidate: options['--candidate'],
    requirePass: options.requirePass === true
  });
  console.log(JSON.stringify(report));
  process.exitCode = report.status === 'PASS' ? 0 : 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.log(JSON.stringify({status: 'BLOCKED', validationScope: 'd13.4-core', hostVerification: 'NOT_RUN', errors: [error.code || error.message]}));
    process.exitCode = 1;
  }
}
