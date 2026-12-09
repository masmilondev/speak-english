/** Returns a shuffled copy (Fisher-Yates). `random` returns a number in [0, 1), like Math.random. */
export function shuffle(items, random = Math.random) {
  if (!Array.isArray(items)) throw new TypeError('shuffle(): items must be an array');
  if (typeof random !== 'function') throw new TypeError('shuffle(): random must be a function');
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const draw = random();
    if (typeof draw !== 'number' || !(draw >= 0 && draw < 1)) {
      throw new RangeError(`shuffle(): random() must return a number in [0, 1), got ${draw}`);
    }
    const other = Math.floor(draw * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function freezeQueue(items, firstPassLength, index) {
  return Object.freeze({ items: Object.freeze([...items]), firstPassLength, index });
}

/**
 * A practice queue: every item once, then the items marked "again" in that first pass once more
 * at the end. The queue is immutable; `advanceQueue` returns the next queue.
 */
export function createPracticeQueue(items) {
  if (!Array.isArray(items)) throw new TypeError('createPracticeQueue(): items must be an array');
  return freezeQueue(items, items.length, 0);
}

export function isQueueDone(queue) {
  return queue.index >= queue.items.length;
}

export function isRepeatPass(queue) {
  return queue.index >= queue.firstPassLength;
}

/** The item to practise now, or `null` when the queue is done. */
export function currentItem(queue) {
  return isQueueDone(queue) ? null : queue.items[queue.index];
}

/** Moves past the current item. `again` in the first pass brings the item back once at the end. */
export function advanceQueue(queue, { again = false } = {}) {
  if (isQueueDone(queue)) throw new RangeError('advanceQueue(): the queue is already done');
  const comesBack = again === true && !isRepeatPass(queue);
  const items = comesBack ? [...queue.items, currentItem(queue)] : queue.items;
  return freezeQueue(items, queue.firstPassLength, queue.index + 1);
}

/** How many items were marked "again" in the first pass. */
export function repeatCount(queue) {
  return queue.items.length - queue.firstPassLength;
}

/** 1-based position inside the current pass, for "n of m" labels. */
export function queueProgress(queue) {
  if (isQueueDone(queue)) throw new RangeError('queueProgress(): the queue is already done');
  if (!isRepeatPass(queue)) {
    return { repeat: false, position: queue.index + 1, total: queue.firstPassLength };
  }
  return { repeat: true, position: queue.index - queue.firstPassLength + 1, total: repeatCount(queue) };
}
