import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePrototype } from '../../plugins/lingmiao-ai-bridge/contracts/ui/validate-prototype.mjs';

const baseline = () => ({
  contractVersion: 'dev-prototype/v1',
  projectRef: { repository: 'example/project', revision: 'abc123' },
  prototypeVersion: 'prototype-2026-11-25.1',
  question: 'Which navigation structure keeps the primary task discoverable on mobile?',
  entryPoint: { target: '/orders?variant=b', runCommand: 'npm run dev' },
  pages: [{ id: 'PAGE-ORDERS', purpose: 'Review orders', route: '/orders', stateIds: ['STATE-ORDERS-EMPTY', 'STATE-ORDERS-READY'] }],
  states: [
    { id: 'STATE-ORDERS-EMPTY', pageId: 'PAGE-ORDERS', family: 'empty', actions: ['EVENT-ORDERS-RETRY'] },
    { id: 'STATE-ORDERS-READY', pageId: 'PAGE-ORDERS', family: 'populated', actions: ['EVENT-ORDERS-OPEN'] },
  ],
  events: [
    { id: 'EVENT-ORDERS-RETRY', pageId: 'PAGE-ORDERS', resultingState: 'STATE-ORDERS-READY', feedback: 'List loaded' },
    { id: 'EVENT-ORDERS-OPEN', pageId: 'PAGE-ORDERS', resultingState: 'STATE-ORDERS-READY', feedback: 'Details opened', reversible: true },
  ],
  responsive: {
    viewports: [
      { id: 'mobile', class: 'mobile' },
      { id: 'tablet', class: 'tablet' },
      { id: 'laptop', class: 'laptop' },
      { id: 'wide-desktop', class: 'wide desktop' },
    ],
  },
  visual: {
    hierarchy: 'Primary task first',
    tokens: {},
    components: [],
    interaction: {},
    content: {},
    accessibility: {},
  },
  evidence: [{ kind: 'screenshot', path: 'evidence/orders-mobile.png' }],
  approval: { status: 'PENDING', unresolvedQuestions: ['Choose final navigation variant'] },
  next: 'dev-blueprint',
  scope: 'surface',
});

test('prototype baseline validator accepts a complete pending baseline', () => {
  const result = validatePrototype(baseline());
  assert.equal(result.status, 'PASS');
  assert.equal(result.pageCount, 1);
  assert.equal(result.stateCount, 2);
  assert.equal(result.scope, 'surface');
  assert.deepEqual(result.viewportClasses.sort(), ['desktop', 'laptop', 'mobile', 'tablet']);
});

test('prototype baseline validator rejects broken references and incomplete responsive coverage', () => {
  const value = baseline();
  value.pages[0].stateIds = ['STATE-MISSING'];
  value.responsive.viewports = [{ id: 'mobile', class: 'mobile' }];
  const result = validatePrototype(value);
  assert.equal(result.status, 'FAIL');
  assert.match(result.errors.join('\n'), /unknown state STATE-MISSING/);
  assert.match(result.errors.join('\n'), /missing viewport classes/);
});

test('prototype baseline validator prevents approval drift', () => {
  const value = baseline();
  value.approval = { status: 'APPROVED', reviewer: 'owner', approvedVersion: 'prototype-old' };
  const result = validatePrototype(value);
  assert.equal(result.status, 'FAIL');
  assert.match(result.errors.join('\n'), /approvedVersion must equal prototypeVersion/);
});
