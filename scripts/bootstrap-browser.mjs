#!/usr/bin/env node
import { main } from '../plugins/lingmiao-ai-bridge/scripts/bootstrap-browser.mjs';
process.exitCode = await main();
