#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { renderArchitecture, validateArchitecture } from './architecture-renderer.mjs';

function usage() { console.error('Usage: node archify-render.mjs [--check] input.json [output.html]'); }
const args = process.argv.slice(2);
const check = args[0] === '--check';
if (check) args.shift();
const inputPath = args.shift();
if (!inputPath) { usage(); process.exitCode = 2; }
else {
  try {
    const diagram = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
    const validation = validateArchitecture(diagram);
    if (validation.errors.length) {
      console.error(JSON.stringify({ ok: false, source: 'artifact-diag/archify-adapter', diagnostics: validation }, null, 2));
      process.exitCode = 1;
    } else if (!check) {
      const outputPath = args.shift() || diagram.meta?.output;
      if (!outputPath) throw new Error('output path is required (or set meta.output)');
      const html = renderArchitecture(diagram);
      const absolute = path.resolve(outputPath);
      fs.mkdirSync(path.dirname(absolute), { recursive: true });
      const temp = `${absolute}.tmp-${process.pid}-${Date.now()}`;
      fs.writeFileSync(temp, html, 'utf8');
      fs.renameSync(temp, absolute);
      console.log(JSON.stringify({ ok: true, output: absolute, diagnostics: validation }, null, 2));
    } else console.log(JSON.stringify({ ok: true, diagnostics: validation }, null, 2));
  } catch (error) {
    console.error(JSON.stringify({ ok: false, source: 'artifact-diag/archify-adapter', error: error.message, diagnostics: error.diagnostics || null }, null, 2));
    process.exitCode = 1;
  }
}
