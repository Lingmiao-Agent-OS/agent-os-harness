import test from 'node:test';
import assert from 'node:assert/strict';
import { interactiveBrowserRecord } from '../../plugins/lingmiao-ai-bridge/providers/browser/interactive-browser-runtime.mjs';
const input = { executable: '/cache/chromium-abc/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', browserVersion: '145.0.0.0', platform: 'darwin', architecture: 'arm64', binaryArchitectures: ['arm64'] };
test('record reports an existing full native executable, not a cache convention', () => {
  const data = interactiveBrowserRecord(input);
  assert.equal(data.browserPath, input.executable);
  assert.equal(data.arch, 'aarch64');
  assert.equal(data.schemaVersion, 1);
  assert.equal(data.kind, 'full-chromium');
});
test('rejects headless shell, daily Chrome, foreign architecture and non-mac platform', () => {
  for (const change of [
    {executable: '/cache/headless/Chromium.app/Contents/MacOS/Chromium'},
    {executable: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'},
    {binaryArchitectures:['x86_64']}, {platform:'linux'}, {browserVersion:'unknown'}
  ]) assert.throws(() => interactiveBrowserRecord({...input, ...change}));
});
