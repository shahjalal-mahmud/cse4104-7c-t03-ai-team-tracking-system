import test from 'node:test';
import assert from 'node:assert/strict';
import { parseOutput, resolveOutput } from '../src/services/aiOutput.js';

const context = {
  refToSha: { c1: 'sha1', c2: 'sha2' },
  labelMap: { 'Member A': 'u1', 'Unassigned Author 1': null },
};
const flag = (extra = {}) => ({
  flagType: 'off_topic_commits',
  severity: 'low',
  memberLabel: 'Member A',
  title: 'Title',
  description: 'Description',
  evidenceRefs: ['c1'],
  ...extra,
});
const answer = (flags = [], extra = {}) =>
  JSON.stringify({ summary: 'Summary', memberSummaries: [], flags, ...extra });
const invalid = { code: 'AI_INVALID_OUTPUT' };

test('rejects bad JSON and unknown keys', () => {
  assert.throws(() => parseOutput('not json'), invalid);
  assert.throws(() => parseOutput(answer([], { score: 10 })), invalid);
});

test('drops flags with an unknown ref or label and counts them', () => {
  const flags = [
    flag({ evidenceRefs: ['c1', 'c2', 'c1'] }),
    flag({ evidenceRefs: ['c1', 'c9'] }),
    flag({ memberLabel: 'Member Z' }),
    flag({ memberLabel: 'constructor' }),
    flag({ memberLabel: null }),
  ];
  const { result, flags: kept } = resolveOutput(parseOutput(answer(flags)), context);
  assert.equal(result.droppedFlagCount, 3);
  assert.deepEqual(kept[0].evidenceShas, ['sha1', 'sha2']);
  assert.equal(kept[0].memberUserId, 'u1');
  assert.equal(kept[1].memberUserId, null);
});

test('ignores summaries for unknown labels', () => {
  const memberSummaries = [
    { label: 'Member A', summary: 'ok' },
    { label: 'Member Q', summary: 'no' },
  ];
  const { result } = resolveOutput(parseOutput(answer([], { memberSummaries })), context);
  assert.deepEqual(result.memberSummaries, [{ label: 'Member A', summary: 'ok' }]);
});