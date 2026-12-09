import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  shuffle,
  createPracticeQueue,
  currentItem,
  advanceQueue,
  isQueueDone,
  isRepeatPass,
  repeatCount,
  queueProgress,
} from '../src/core/learn-queue.js';

function sequence(values) {
  let index = 0;
  return () => values[index++ % values.length];
}

test('shuffle returns a new array with the same items and leaves the input alone', () => {
  const items = [0, 1, 2, 3, 4, 5];
  const result = shuffle(items, sequence([0.9, 0.1, 0.5, 0.3, 0.7]));
  assert.notEqual(result, items);
  assert.deepEqual(items, [0, 1, 2, 3, 4, 5]);
  assert.deepEqual([...result].sort(), items);
});

test('shuffle follows the random source (Fisher-Yates)', () => {
  // A source that always returns 0 swaps each position with the first one.
  assert.deepEqual(shuffle([1, 2, 3, 4], () => 0), [2, 3, 4, 1]);
  // A source just below 1 swaps each position with itself.
  assert.deepEqual(shuffle([1, 2, 3, 4], () => 0.999), [1, 2, 3, 4]);
});

test('shuffle handles empty and single-item lists', () => {
  assert.deepEqual(shuffle([]), []);
  assert.deepEqual(shuffle(['a']), ['a']);
});

test('shuffle rejects bad input', () => {
  assert.throws(() => shuffle('abc'), TypeError);
  assert.throws(() => shuffle([1, 2], 'random'), TypeError);
  assert.throws(() => shuffle([1, 2], () => 1), RangeError);
  assert.throws(() => shuffle([1, 2], () => -0.1), RangeError);
});

test('a queue with nothing marked again shows every item once', () => {
  let queue = createPracticeQueue(['a', 'b', 'c']);
  const seen = [];
  while (!isQueueDone(queue)) {
    seen.push(currentItem(queue));
    queue = advanceQueue(queue);
  }
  assert.deepEqual(seen, ['a', 'b', 'c']);
  assert.equal(repeatCount(queue), 0);
  assert.equal(currentItem(queue), null);
});

test('items marked again come back once, in order, after the first pass', () => {
  let queue = createPracticeQueue(['a', 'b', 'c', 'd']);
  queue = advanceQueue(queue, { again: true }); // a
  queue = advanceQueue(queue); // b
  queue = advanceQueue(queue, { again: true }); // c
  queue = advanceQueue(queue); // d
  assert.equal(isRepeatPass(queue), true);
  assert.equal(currentItem(queue), 'a');
  queue = advanceQueue(queue, { again: true }); // a again: does not come back a third time
  assert.equal(currentItem(queue), 'c');
  queue = advanceQueue(queue);
  assert.equal(isQueueDone(queue), true);
  assert.equal(repeatCount(queue), 2);
});

test('queueProgress counts inside each pass', () => {
  let queue = createPracticeQueue(['a', 'b', 'c']);
  assert.deepEqual(queueProgress(queue), { repeat: false, position: 1, total: 3 });
  queue = advanceQueue(queue, { again: true });
  queue = advanceQueue(queue, { again: true });
  assert.deepEqual(queueProgress(queue), { repeat: false, position: 3, total: 3 });
  queue = advanceQueue(queue);
  assert.deepEqual(queueProgress(queue), { repeat: true, position: 1, total: 2 });
  queue = advanceQueue(queue);
  assert.deepEqual(queueProgress(queue), { repeat: true, position: 2, total: 2 });
});

test('queues are immutable and refuse to move past the end', () => {
  const queue = createPracticeQueue(['a']);
  assert.ok(Object.isFrozen(queue) && Object.isFrozen(queue.items));
  const done = advanceQueue(queue);
  assert.equal(queue.index, 0);
  assert.throws(() => advanceQueue(done), RangeError);
  assert.throws(() => queueProgress(done), RangeError);
});

test('an empty queue is done at once', () => {
  const queue = createPracticeQueue([]);
  assert.equal(isQueueDone(queue), true);
  assert.equal(currentItem(queue), null);
});

test('createPracticeQueue rejects a non-array', () => {
  assert.throws(() => createPracticeQueue(null), TypeError);
});
