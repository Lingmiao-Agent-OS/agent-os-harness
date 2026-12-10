#!/usr/bin/env node
// Repository convenience entry; the installed plugin owns the complete runtime.
import { main } from '../plugins/lingmiao-ai-bridge/scripts/doctor.mjs';
process.exitCode = await main();
