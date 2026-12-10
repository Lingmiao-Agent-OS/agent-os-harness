#!/usr/bin/env node
// Read-only replay-plan adapter. It does not launch a browser or claim host evidence.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { requiredVisualCases } from './visual-fidelity-loop.mjs';

const MAX_FILE_BYTES = 4 * 1024 * 1024;
function read(file) {
  const resolved = path.resolve(file);
  let fd;
  try {
    fd = fs.openSync(resolved, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0));
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > MAX_FILE_BYTES) throw new Error('invalid file');
    return JSON.parse(fs.readFileSync(fd, 'utf8'));
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}
export function buildReplayPlan(contract, targets = {}) {
  const profiles = (contract.targetProfiles || []).filter(item => item.status === 'in-scope').map(item => item.id);
  const flows = Array.isArray(contract.replay?.flows) ? contract.replay.flows : [];
  const missingProfiles = profiles.filter(profile => !flows.some(flow => flow.profile === profile));
  const missingTargets = ['prototype', 'implementation'].filter(key => typeof targets[key] !== 'string' || !targets[key].trim());
  return {
    status: missingProfiles.length || missingTargets.length ? 'BLOCKED' : 'READY',
    validationScope: 'ui-fidelity-replay-plan',
    hostVerification: 'NOT_RUN',
    profiles,
    flowIds: flows.map(flow => flow.id),
    visualCases: requiredVisualCases(contract),
    visualGate: 'NOT_RUN',
    captureHelper: 'contracts/ui/visual-fidelity-loop.mjs',
    missingProfiles,
    missingTargets,
    next: 'dev-verify must run Playwright against both targets with identical fixtures, viewports, flows and evidence artifacts.'
  };
}
export function buildReplayPlanFile(file, targets = {}) { return buildReplayPlan(read(file), targets); }
export function main(argv = process.argv.slice(2)) {
  const options = { targets: {} };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    const equal = arg.indexOf('=');
    const name = arg.slice(2, equal < 0 ? undefined : equal);
    let value = equal < 0 ? undefined : arg.slice(equal + 1);
    if (value === undefined && argv[index + 1] && !argv[index + 1].startsWith('--')) value = argv[++index];
    if (name === 'input') options.input = value;
    else if (name === 'prototype-url') options.targets.prototype = value;
    else if (name === 'implementation-url') options.targets.implementation = value;
    else if (name === 'help') { console.log('Usage: prototype-replay.mjs --input <ui-fidelity.json> --prototype-url <url> --implementation-url <url>'); return 0; }
    else throw new Error('INVALID_ARGUMENTS');
  }
  let result;
  try {
    if (!options.input) throw new Error('INPUT_REQUIRED');
    result = buildReplayPlanFile(options.input, options.targets);
  } catch (error) {
    result = { status: 'FAIL', validationScope: 'ui-fidelity-replay-plan', hostVerification: 'NOT_RUN', errors: [error.message] };
  }
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  if (result.status === 'FAIL') process.exitCode = 1;
  return result.status === 'FAIL' ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
