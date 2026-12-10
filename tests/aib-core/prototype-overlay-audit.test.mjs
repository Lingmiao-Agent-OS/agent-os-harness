import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectDocumentSnapshot, classifyFindings } from '../../plugins/lingmiao-ai-bridge/skills/dev-prototype/scripts/prototype-audit.mjs';

test('prototype audit treats native browser dialogs as high-severity UI fidelity findings', () => {
  const findings = inspectDocumentSnapshot({
    nativeDialogCalls: ['alert'],
    horizontalOverflow: false,
    unsizedMedia: [],
    missingAlt: [],
    smallTargets: [],
    missingNames: [],
    focusFailures: 0,
    headingJump: false,
    hasViewportMeta: true,
    lang: 'zh-CN',
    consoleErrors: [],
    pageError: ''
  }, { id: 'mobile', width: 360, height: 800 });
  assert.ok(findings.some(item => item.id === 'native-dialog' && item.severity === 'high'));
  assert.equal(classifyFindings(findings), 'FAIL');
});
