import { test } from 'node:test';
import assert from 'node:assert/strict';
import { remainingSeconds, elapsedShare } from '../src/core/learn-countdown.js';

const START = 1_000_000;

test('remainingSeconds shows the full length until a whole second has passed', () => {
  assert.equal(remainingSeconds(90, START, START), 90);
  assert.equal(remainingSeconds(90, START, START + 999), 90);
  assert.equal(remainingSeconds(90, START, START + 1000), 89);
  assert.equal(remainingSeconds(90, START, START + 89_001), 1);
});

test('remainingSeconds reaches 0 at the end and never goes below it', () => {
  assert.equal(remainingSeconds(90, START, START + 90_000), 0);
  assert.equal(remainingSeconds(90, START, START + 500_000), 0);
});

test('remainingSeconds ignores a clock that moved backwards', () => {
  assert.equal(remainingSeconds(60, START, START - 5000), 60);
});

test('elapsedShare goes from 0 to 1', () => {
  assert.equal(elapsedShare(60, START, START), 0);
  assert.equal(elapsedShare(60, START, START + 30_000), 0.5);
  assert.equal(elapsedShare(60, START, START + 60_000), 1);
  assert.equal(elapsedShare(60, START, START + 90_000), 1);
  assert.equal(elapsedShare(60, START, START - 1000), 0);
});

test('countdown functions reject bad lengths and times', () => {
  for (const total of [0, -5, 1.5, NaN, '60']) {
    assert.throws(() => remainingSeconds(total, START, START), RangeError);
    assert.throws(() => elapsedShare(total, START, START), RangeError);
  }
  assert.throws(() => remainingSeconds(60, NaN, START), TypeError);
  assert.throws(() => elapsedShare(60, START, undefined), TypeError);
});
