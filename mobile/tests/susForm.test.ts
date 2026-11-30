import assert from 'node:assert/strict';
import test from 'node:test';
import { createEmptySusResponses, isSusSubmissionReady } from '../src/features/research/utils/susForm.ts';

test('creates ten empty SUS responses', () => {
  assert.deepEqual(createEmptySusResponses(), [null, null, null, null, null, null, null, null, null, null]);
});

test('requires a target, all ten answers and no prior submission', () => {
  const complete = [5, 1, 5, 1, 5, 1, 5, 1, 5, 1];

  assert.equal(isSusSubmissionReady({ responses: complete, questionCount: 10, alreadySubmitted: false, hasTarget: true }), true);
  assert.equal(isSusSubmissionReady({ responses: createEmptySusResponses(), questionCount: 10, alreadySubmitted: false, hasTarget: true }), false);
  assert.equal(isSusSubmissionReady({ responses: complete.slice(0, 9), questionCount: 10, alreadySubmitted: false, hasTarget: true }), false);
  assert.equal(isSusSubmissionReady({ responses: complete, questionCount: 9, alreadySubmitted: false, hasTarget: true }), false);
  assert.equal(isSusSubmissionReady({ responses: complete, questionCount: 10, alreadySubmitted: true, hasTarget: true }), false);
  assert.equal(isSusSubmissionReady({ responses: complete, questionCount: 10, alreadySubmitted: false, hasTarget: false }), false);
  assert.equal(isSusSubmissionReady({ responses: [0, ...complete.slice(1)], questionCount: 10, alreadySubmitted: false, hasTarget: true }), false);
});
