import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../src/core/state.js';
import {
  addIshEntry,
  addMeeting,
  newestFirst,
  removeIshEntry,
  removeMeeting,
  updateIshEntry,
} from '../src/core/tools-notebook.js';

const TODAY = '2026-12-09';
const ENTRY = { id: 'a1', situation: 'ক্লায়েন্ট কল', bn: 'আমি শুক্রবারের মধ্যে পাঠাব।', en: "I'll send it by Friday." };

test('addIshEntry stores the entry, adds a card due tomorrow and records activity', () => {
  const draft = createInitialState();
  addIshEntry(draft, ENTRY, TODAY);
  assert.deepEqual(draft.ish, [{ ...ENTRY, createdOn: TODAY }]);
  assert.deepEqual(draft.cards['ish:a1'], { box: 1, due: '2026-12-10', reviews: 0 });
  assert.equal(draft.activity[TODAY], 1);
});

test('addIshEntry rejects a duplicate id, a missing field and a bad date', () => {
  const draft = createInitialState();
  addIshEntry(draft, ENTRY, TODAY);
  assert.throws(() => addIshEntry(draft, ENTRY, TODAY), RangeError);
  assert.throws(() => addIshEntry(draft, { ...ENTRY, id: 'b', en: undefined }, TODAY), TypeError);
  assert.throws(() => addIshEntry(draft, { ...ENTRY, id: '' }, TODAY), TypeError);
  assert.throws(() => addIshEntry(draft, { ...ENTRY, id: 'c' }, '9 Dec'), RangeError);
  assert.equal(draft.ish.length, 1);
});

test('updateIshEntry changes the text and keeps the review card', () => {
  const draft = createInitialState();
  addIshEntry(draft, ENTRY, TODAY);
  draft.cards['ish:a1'].box = 3;
  updateIshEntry(draft, 'a1', { situation: '', bn: 'নতুন', en: 'New line.' });
  assert.deepEqual(draft.ish[0], { id: 'a1', createdOn: TODAY, situation: '', bn: 'নতুন', en: 'New line.' });
  assert.equal(draft.cards['ish:a1'].box, 3);
});

test('updateIshEntry and removeIshEntry throw for an unknown id', () => {
  const draft = createInitialState();
  assert.throws(() => updateIshEntry(draft, 'nope', { situation: '', bn: 'x', en: 'y' }), RangeError);
  assert.throws(() => removeIshEntry(draft, 'nope'), RangeError);
});

test('removeIshEntry removes the entry and its card', () => {
  const draft = createInitialState();
  addIshEntry(draft, ENTRY, TODAY);
  addIshEntry(draft, { ...ENTRY, id: 'b2' }, TODAY);
  removeIshEntry(draft, 'a1');
  assert.deepEqual(
    draft.ish.map((entry) => entry.id),
    ['b2'],
  );
  assert.equal(Object.hasOwn(draft.cards, 'ish:a1'), false);
  assert.equal(Object.hasOwn(draft.cards, 'ish:b2'), true);
});

test('addMeeting copies the lists and removeMeeting deletes by id', () => {
  const draft = createInitialState();
  const points = ['Price', 'Timeline'];
  addMeeting(draft, { id: 'm1', title: 'Call with Sarah', points, questions: ['When?'] }, TODAY);
  points.push('changed later');
  assert.deepEqual(draft.meetings, [
    { id: 'm1', createdOn: TODAY, title: 'Call with Sarah', points: ['Price', 'Timeline'], questions: ['When?'] },
  ]);
  assert.throws(() => addMeeting(draft, { id: 'm1', title: 'x', points: [], questions: [] }, TODAY), RangeError);
  assert.throws(() => addMeeting(draft, { id: 'm2', title: 'x', points: [1], questions: [] }, TODAY), TypeError);
  removeMeeting(draft, 'm1');
  assert.deepEqual(draft.meetings, []);
  assert.throws(() => removeMeeting(draft, 'm1'), RangeError);
});

test('newestFirst returns a reversed copy', () => {
  const list = Object.freeze([{ id: 1 }, { id: 2 }]);
  assert.deepEqual(newestFirst(list), [{ id: 2 }, { id: 1 }]);
});
