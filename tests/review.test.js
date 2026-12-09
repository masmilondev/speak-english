import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../src/core/state.js';
import {
  INTERVALS,
  lessonCardIds,
  ishCardId,
  addCards,
  removeCard,
  gradeCard,
  dueCardIds,
  countDue,
} from '../src/core/review.js';

const TODAY = '2026-01-10';

function stateWithCard(card) {
  const draft = createInitialState();
  draft.cards['w01d1:c0'] = { ...card };
  return draft;
}

test('INTERVALS are 1, 2, 4, 8, 16 days and cannot change', () => {
  assert.deepEqual(INTERVALS, [1, 2, 4, 8, 16]);
  assert.equal(Object.isFrozen(INTERVALS), true);
});

test('lessonCardIds makes one id per chunk', () => {
  const lesson = { id: 'w01d1', chunks: [{}, {}, {}, {}, {}, {}] };
  assert.deepEqual(lessonCardIds(lesson), ['w01d1:c0', 'w01d1:c1', 'w01d1:c2', 'w01d1:c3', 'w01d1:c4', 'w01d1:c5']);
  assert.throws(() => lessonCardIds({ id: 'w01d1' }), TypeError);
  assert.throws(() => lessonCardIds({ chunks: [] }), TypeError);
});

test('ishCardId prefixes the entry id', () => {
  assert.equal(ishCardId('abc123'), 'ish:abc123');
  assert.throws(() => ishCardId(''), TypeError);
  assert.throws(() => ishCardId(5), TypeError);
});

test('addCards starts new cards in box 1, due tomorrow, and leaves existing cards alone', () => {
  const draft = stateWithCard({ box: 3, due: '2026-01-20', reviews: 4 });
  addCards(draft, ['w01d1:c0', 'w01d1:c1', 'ish:a'], '2026-12-31');
  assert.deepEqual(draft.cards, {
    'w01d1:c0': { box: 3, due: '2026-01-20', reviews: 4 },
    'w01d1:c1': { box: 1, due: '2027-01-01', reviews: 0 },
    'ish:a': { box: 1, due: '2027-01-01', reviews: 0 },
  });
});

test('addCards validates its inputs', () => {
  const draft = createInitialState();
  assert.throws(() => addCards(draft, 'w01d1:c0', TODAY), TypeError);
  assert.throws(() => addCards(draft, [''], TODAY), TypeError);
  assert.throws(() => addCards(draft, ['w01d1:c0'], 'soon'), RangeError);
  assert.deepEqual(draft.cards, {});
});

test('removeCard deletes a card and ignores one that is already gone', () => {
  const draft = stateWithCard({ box: 1, due: TODAY, reviews: 0 });
  removeCard(draft, 'w01d1:c0');
  removeCard(draft, 'w01d1:c0');
  assert.deepEqual(draft.cards, {});
});

test('gradeCard again sends the card to box 1, due tomorrow', () => {
  const draft = stateWithCard({ box: 4, due: TODAY, reviews: 2 });
  gradeCard(draft, 'w01d1:c0', 'again', TODAY);
  assert.deepEqual(draft.cards['w01d1:c0'], { box: 1, due: '2026-01-11', reviews: 3 });
});

test('gradeCard hard keeps the box and uses its interval', () => {
  const draft = stateWithCard({ box: 3, due: TODAY, reviews: 0 });
  gradeCard(draft, 'w01d1:c0', 'hard', TODAY);
  assert.deepEqual(draft.cards['w01d1:c0'], { box: 3, due: '2026-01-14', reviews: 1 });
});

test('gradeCard easy moves to the next box and uses the new interval', () => {
  const draft = stateWithCard({ box: 1, due: TODAY, reviews: 0 });
  gradeCard(draft, 'w01d1:c0', 'easy', TODAY);
  assert.deepEqual(draft.cards['w01d1:c0'], { box: 2, due: '2026-01-12', reviews: 1 });
});

test('gradeCard easy stays in box 5 at the ceiling', () => {
  const draft = stateWithCard({ box: 5, due: TODAY, reviews: 9 });
  gradeCard(draft, 'w01d1:c0', 'easy', TODAY);
  assert.deepEqual(draft.cards['w01d1:c0'], { box: 5, due: '2026-01-26', reviews: 10 });
  gradeCard(draft, 'w01d1:c0', 'hard', '2026-01-26');
  assert.deepEqual(draft.cards['w01d1:c0'], { box: 5, due: '2026-02-11', reviews: 11 });
});

test('gradeCard throws on an unknown grade or card and changes nothing', () => {
  const draft = stateWithCard({ box: 2, due: TODAY, reviews: 0 });
  assert.throws(() => gradeCard(draft, 'w01d1:c0', 'medium', TODAY), { code: 'UNKNOWN_GRADE' });
  assert.throws(() => gradeCard(draft, 'w09d9:c0', 'easy', TODAY), { code: 'CARD_NOT_FOUND' });
  assert.throws(() => gradeCard(draft, 'constructor', 'easy', TODAY), { code: 'CARD_NOT_FOUND' });
  assert.throws(() => gradeCard(draft, 'w01d1:c0', 'easy', 'later'), RangeError);
  assert.deepEqual(draft.cards['w01d1:c0'], { box: 2, due: TODAY, reviews: 0 });
});

test('dueCardIds returns cards due on or before today, oldest due first', () => {
  const state = createInitialState();
  state.cards = {
    'w01d1:c0': { box: 1, due: '2026-01-10', reviews: 0 },
    'w01d1:c1': { box: 1, due: '2026-01-11', reviews: 0 },
    'w01d1:c2': { box: 2, due: '2026-01-03', reviews: 1 },
    'ish:a': { box: 1, due: '2026-01-09', reviews: 0 },
    'w01d1:c3': { box: 1, due: '2026-01-09', reviews: 0 },
  };
  assert.deepEqual(dueCardIds(state, TODAY), ['w01d1:c2', 'ish:a', 'w01d1:c3', 'w01d1:c0']);
  assert.equal(countDue(state, TODAY), 4);
});

test('dueCardIds respects the limit, defaulting to 20', () => {
  const state = createInitialState();
  for (let index = 0; index < 25; index += 1) {
    state.cards[`card${index}`] = { box: 1, due: TODAY, reviews: 0 };
  }
  assert.equal(dueCardIds(state, TODAY).length, 20);
  assert.deepEqual(dueCardIds(state, TODAY, 2), ['card0', 'card1']);
  assert.deepEqual(dueCardIds(state, TODAY, 0), []);
  assert.equal(countDue(state, TODAY), 25);
  assert.throws(() => dueCardIds(state, TODAY, -1), RangeError);
  assert.throws(() => dueCardIds(state, TODAY, 1.5), RangeError);
});

test('dueCardIds and countDue are empty when nothing is due', () => {
  const state = stateWithCard({ box: 1, due: '2026-01-11', reviews: 0 });
  assert.deepEqual(dueCardIds(state, TODAY), []);
  assert.equal(countDue(state, TODAY), 0);
  assert.throws(() => countDue(state, 'today'), RangeError);
});
