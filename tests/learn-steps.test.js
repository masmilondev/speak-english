import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSON_STEPS, LAST_STEP_INDEX, clampStepIndex } from '../src/core/learn-steps.js';

test('the lesson has the six steps from the contract, in order', () => {
  assert.deepEqual(
    LESSON_STEPS.map((step) => step.title),
    ['ধারণা', 'শোনো ও বলো', 'মনে করে বলো', 'কথোপকথন', 'নিজে বলো', 'আজকের মিশন'],
  );
  assert.equal(new Set(LESSON_STEPS.map((step) => step.key)).size, 6);
  assert.equal(LAST_STEP_INDEX, 5);
  assert.ok(Object.isFrozen(LESSON_STEPS) && Object.isFrozen(LESSON_STEPS[0]));
});

test('clampStepIndex keeps valid indexes', () => {
  for (let index = 0; index <= LAST_STEP_INDEX; index += 1) {
    assert.equal(clampStepIndex(index), index);
  }
});

test('clampStepIndex caps a saved step past the end at the last step', () => {
  assert.equal(clampStepIndex(6), LAST_STEP_INDEX);
  assert.equal(clampStepIndex(99), LAST_STEP_INDEX);
});

test('clampStepIndex starts at the first step for missing or broken values', () => {
  for (const value of [undefined, null, -1, 1.5, '2', NaN, Infinity]) {
    assert.equal(clampStepIndex(value), 0);
  }
});
