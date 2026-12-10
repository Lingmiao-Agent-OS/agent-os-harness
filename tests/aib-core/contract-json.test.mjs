import test from 'node:test';
import assert from 'node:assert/strict';
import { parseContractJSON } from '../../plugins/lingmiao-ai-bridge/scripts/lib/contract-json.mjs';

test('contract JSON accepts nested ordinary data and escaped strings without execution', () => {
  const value = { name: 'a\\b"c\n', list: [null, false, true, -1.5e20, { unicode: '中文', key: 'value' }] };
  assert.deepEqual(parseContractJSON(JSON.stringify(value)), value);
  for (const value of [null, true, 1, [], {}, 'plain']) assert.deepEqual(parseContractJSON(JSON.stringify(value)), value);
});

test('contract JSON rejects duplicate and Unicode-equivalent keys at every depth', () => {
  for (const input of ['{"status":"FAIL","status":"PASS"}', '{"t\\u0069tle":"a","title":"b"}', '{"nested":[{"head":"a","head":"b"}]}']) {
    assert.throws(() => parseContractJSON(input), /^Error: INVALID_CONTRACT_JSON$/);
  }
});

test('contract JSON bounds size and nesting and never includes input in diagnostics', () => {
  for (const input of ['[1,]', '{"secret":"sensitive-value",bad}', '{"a":1} trailing', '"bad\nstring"', '['.repeat(66) + '0' + ']'.repeat(66), ' '.repeat(4 * 1024 * 1024 + 1)]) {
    assert.throws(() => parseContractJSON(input), /^Error: INVALID_CONTRACT_JSON$/);
  }
});
