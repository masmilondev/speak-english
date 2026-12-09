import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATE_VERSION, createInitialState, migrate } from '../src/core/state.js';

const INITIAL = {
  version: 1,
  startedOn: null,
  settings: { name: '', dailyMinutes: 30, voiceURI: null, rate: 0.9 },
  lessons: {},
  resume: {},
  activity: {},
  cards: {},
  ish: [],
  meetings: [],
};

test('createInitialState matches the contract shape', () => {
  assert.equal(STATE_VERSION, 1);
  assert.deepEqual(createInitialState(), INITIAL);
});

test('createInitialState returns a fresh object every time', () => {
  const first = createInitialState();
  first.settings.name = 'Karim';
  first.ish.push({ id: 'x' });
  assert.deepEqual(createInitialState(), INITIAL);
});

test('migrate returns the initial state for anything that is not an object', () => {
  for (const raw of [undefined, null, 0, 42, '', 'state', true, [], [1, 2], () => {}]) {
    assert.deepEqual(migrate(raw), INITIAL, `input ${String(raw)}`);
  }
});

test('migrate keeps a complete valid state unchanged', () => {
  const valid = {
    version: 1,
    startedOn: '2026-01-02',
    settings: { name: 'Karim', dailyMinutes: 15, voiceURI: 'Google US English', rate: 1 },
    lessons: { w01d1: { completedOn: '2026-01-02' }, w01cp: { completedOn: '2026-01-09' } },
    resume: { w01d2: 3 },
    activity: { '2026-01-02': 4, '2026-01-03': 1 },
    cards: { 'w01d1:c0': { box: 2, due: '2026-01-05', reviews: 1 }, 'ish:a1': { box: 1, due: '2026-01-04', reviews: 0 } },
    ish: [{ id: 'a1', createdOn: '2026-01-03', situation: 'মিটিংয়ে', bn: 'আমি একমত', en: 'I agree.' }],
    meetings: [{ id: 'm1', createdOn: '2026-01-03', title: 'Kickoff', points: ['Scope'], questions: ['Budget?'] }],
  };
  assert.deepEqual(migrate(valid), valid);
});

test('migrate does not share references with its input', () => {
  const raw = { settings: { name: 'Karim' }, ish: [{ id: 'a', createdOn: '2026-01-01', en: 'Hi', bn: 'হাই' }] };
  const result = migrate(raw);
  raw.settings.name = 'Changed';
  raw.ish[0].en = 'Changed';
  assert.equal(result.settings.name, 'Karim');
  assert.equal(result.ish[0].en, 'Hi');
});

test('migrate fills missing fields of a partial state', () => {
  const result = migrate({ settings: { name: 'Karim' }, lessons: { w01d1: { completedOn: '2026-02-01' } } });
  assert.deepEqual(result, {
    ...INITIAL,
    settings: { ...INITIAL.settings, name: 'Karim' },
    lessons: { w01d1: { completedOn: '2026-02-01' } },
  });
});

test('migrate upgrades an old or unknown version field by field', () => {
  const result = migrate({ version: 0, startedOn: '2026-01-01', extra: 'ignored' });
  assert.equal(result.version, STATE_VERSION);
  assert.equal(result.startedOn, '2026-01-01');
  assert.equal('extra' in result, false);
});

test('migrate repairs garbage settings', () => {
  const result = migrate({ settings: { name: 7, dailyMinutes: 45, voiceURI: 3, rate: 'fast' } });
  assert.deepEqual(result.settings, INITIAL.settings);
  assert.deepEqual(migrate({ settings: 'x' }).settings, INITIAL.settings);
});

test('migrate clamps the speech rate to 0.6..1.1', () => {
  assert.equal(migrate({ settings: { rate: 3 } }).settings.rate, 1.1);
  assert.equal(migrate({ settings: { rate: 0.1 } }).settings.rate, 0.6);
  assert.equal(migrate({ settings: { rate: Number.NaN } }).settings.rate, 0.9);
});

test('migrate drops invalid dates and entries', () => {
  const result = migrate({
    startedOn: '2026-02-30',
    lessons: { w01d1: { completedOn: 'yesterday' }, w01d2: 'done', w01d3: { completedOn: '2026-01-03' } },
    resume: { w01d1: -1, w01d2: 2.5, w01d3: 'x', w01d4: 0, w01d5: 4 },
    activity: { '2026-01-01': 0, '2026-01-02': -3, bad: 2, '2026-01-03': 2, '2026-01-04': 1.5 },
    ish: 'not a list',
    meetings: { id: 'm1' },
  });
  assert.equal(result.startedOn, null);
  assert.deepEqual(result.lessons, { w01d3: { completedOn: '2026-01-03' } });
  assert.deepEqual(result.resume, { w01d4: 0, w01d5: 4 });
  assert.deepEqual(result.activity, { '2026-01-03': 2 });
  assert.deepEqual(result.ish, []);
  assert.deepEqual(result.meetings, []);
});

test('migrate repairs cards field by field and drops cards without a due date', () => {
  const result = migrate({
    cards: {
      'w01d1:c0': { box: 9, due: '2026-01-05', reviews: -2 },
      'w01d1:c1': { box: 0, due: '2026-01-05', reviews: 3 },
      'w01d1:c2': { box: 2.5, due: '2026-01-05' },
      'w01d1:c3': { box: 2, due: 'soon', reviews: 1 },
      'w01d1:c4': null,
    },
  });
  assert.deepEqual(result.cards, {
    'w01d1:c0': { box: 5, due: '2026-01-05', reviews: 0 },
    'w01d1:c1': { box: 1, due: '2026-01-05', reviews: 3 },
    'w01d1:c2': { box: 1, due: '2026-01-05', reviews: 0 },
  });
});

test('migrate repairs ish entries and drops ones without an id or date', () => {
  const result = migrate({
    ish: [
      { id: 'a', createdOn: '2026-01-01', en: 'I see.' },
      { id: '', createdOn: '2026-01-01', en: 'x', bn: 'y' },
      { id: 'b', createdOn: 'today', en: 'x', bn: 'y' },
      { id: 'a', createdOn: '2026-01-02', en: 'duplicate', bn: 'y' },
      'text',
    ],
  });
  assert.deepEqual(result.ish, [{ id: 'a', createdOn: '2026-01-01', situation: '', bn: '', en: 'I see.' }]);
});

test('migrate repairs meetings and keeps only string points and questions', () => {
  const result = migrate({
    meetings: [
      { id: 'm1', createdOn: '2026-01-01', title: 5, points: ['a', 2, 'b'], questions: 'q' },
      { id: 'm2', createdOn: 'never' },
    ],
  });
  assert.deepEqual(result.meetings, [{ id: 'm1', createdOn: '2026-01-01', title: '', points: ['a', 'b'], questions: [] }]);
});

test('migrate never lets a __proto__ key change the prototype', () => {
  const raw = JSON.parse('{"lessons":{"__proto__":{"completedOn":"2026-01-01"}},"resume":{"__proto__":2}}');
  const result = migrate(raw);
  assert.equal(Object.getPrototypeOf(result.lessons), Object.prototype);
  assert.equal(Object.getPrototypeOf(result.resume), Object.prototype);
  assert.equal({}.completedOn, undefined);
});
