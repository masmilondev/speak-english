import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../src/core/state.js';
import {
  listLessonIds,
  isLessonComplete,
  markLessonComplete,
  recordActivity,
  nextLessonId,
  currentStreak,
  longestStreak,
  courseStats,
  weekStats,
} from '../src/core/progress.js';

function makeWeek(week) {
  const prefix = `w${String(week).padStart(2, '0')}`;
  return {
    week,
    lessons: [1, 2, 3, 4, 5, 6].map((day) => ({ id: `${prefix}d${day}`, title: 't', titleEn: 't' })),
    checkpoint: { id: `${prefix}cp`, title: 't' },
  };
}

const COURSE = { weeks: [makeWeek(1), makeWeek(2)] };

function stateWithCompleted(ids) {
  const state = createInitialState();
  for (const id of ids) state.lessons[id] = { completedOn: '2026-01-01' };
  return state;
}

test('listLessonIds lists lessons then the checkpoint, week by week', () => {
  const ids = listLessonIds(COURSE);
  assert.equal(ids.length, 14);
  assert.deepEqual(ids.slice(0, 8), ['w01d1', 'w01d2', 'w01d3', 'w01d4', 'w01d5', 'w01d6', 'w01cp', 'w02d1']);
  assert.equal(ids.at(-1), 'w02cp');
  assert.throws(() => listLessonIds({}), TypeError);
});

test('isLessonComplete reads completedOn', () => {
  const state = stateWithCompleted(['w01d1']);
  assert.equal(isLessonComplete(state, 'w01d1'), true);
  assert.equal(isLessonComplete(state, 'w01d2'), false);
  assert.equal(isLessonComplete(state, 'constructor'), false);
});

test('markLessonComplete sets completedOn and startedOn once and records activity each time', () => {
  const draft = createInitialState();
  markLessonComplete(draft, 'w01d1', '2026-01-01');
  markLessonComplete(draft, 'w01d2', '2026-01-02');
  markLessonComplete(draft, 'w01d1', '2026-01-03');
  assert.equal(draft.startedOn, '2026-01-01');
  assert.deepEqual(draft.lessons.w01d1, { completedOn: '2026-01-01' });
  assert.deepEqual(draft.lessons.w01d2, { completedOn: '2026-01-02' });
  assert.deepEqual(draft.activity, { '2026-01-01': 1, '2026-01-02': 1, '2026-01-03': 1 });
});

test('markLessonComplete validates its inputs', () => {
  const draft = createInitialState();
  assert.throws(() => markLessonComplete(draft, '', '2026-01-01'), TypeError);
  assert.throws(() => markLessonComplete(draft, 'w01d1', 'today'), RangeError);
  assert.deepEqual(draft, createInitialState());
});

test('recordActivity counts actions per day', () => {
  const draft = createInitialState();
  recordActivity(draft, '2026-01-01');
  recordActivity(draft, '2026-01-01');
  recordActivity(draft, '2026-01-02');
  assert.deepEqual(draft.activity, { '2026-01-01': 2, '2026-01-02': 1 });
  assert.throws(() => recordActivity(draft, '2026-02-30'), RangeError);
});

test('nextLessonId returns the first incomplete id, or null when all are done', () => {
  assert.equal(nextLessonId(createInitialState(), COURSE), 'w01d1');
  assert.equal(nextLessonId(stateWithCompleted(['w01d1', 'w01d3']), COURSE), 'w01d2');
  const allDone = stateWithCompleted(listLessonIds(COURSE));
  assert.equal(nextLessonId(allDone, COURSE), null);
});

test('currentStreak counts consecutive days ending today', () => {
  const activity = { '2026-01-08': 1, '2026-01-09': 2, '2026-01-10': 1 };
  assert.equal(currentStreak(activity, '2026-01-10'), 3);
});

test('currentStreak still counts when today has no activity yet', () => {
  const activity = { '2026-01-08': 1, '2026-01-09': 2 };
  assert.equal(currentStreak(activity, '2026-01-10'), 2);
});

test('currentStreak is zero after a missed day', () => {
  assert.equal(currentStreak({ '2026-01-07': 1, '2026-01-08': 1 }, '2026-01-10'), 0);
  assert.equal(currentStreak({}, '2026-01-10'), 0);
});

test('currentStreak stops at a gap', () => {
  const activity = { '2026-01-05': 1, '2026-01-06': 1, '2026-01-08': 1, '2026-01-09': 1, '2026-01-10': 1 };
  assert.equal(currentStreak(activity, '2026-01-10'), 3);
});

test('currentStreak crosses month and year boundaries', () => {
  const activity = { '2026-12-30': 1, '2026-12-31': 1, '2027-01-01': 1 };
  assert.equal(currentStreak(activity, '2027-01-01'), 3);
  assert.equal(currentStreak({ '2026-02-28': 1, '2026-03-01': 1 }, '2026-03-02'), 2);
});

test('currentStreak ignores days with a zero count', () => {
  assert.equal(currentStreak({ '2026-01-09': 0, '2026-01-10': 1 }, '2026-01-10'), 1);
});

test('longestStreak finds the longest run anywhere', () => {
  const activity = {
    '2026-12-30': 1,
    '2026-12-31': 1,
    '2027-01-01': 1,
    '2027-01-02': 1,
    '2027-01-05': 1,
    '2027-01-06': 1,
    '2026-11-01': 1,
  };
  assert.equal(longestStreak(activity), 4);
  assert.equal(longestStreak({}), 0);
  assert.equal(longestStreak({ '2026-01-01': 1 }), 1);
  assert.equal(longestStreak({ '2026-01-01': 0 }), 0);
});

test('courseStats counts lessons and checkpoints', () => {
  assert.deepEqual(courseStats(createInitialState(), COURSE), { done: 0, total: 14, percent: 0 });
  assert.deepEqual(courseStats(stateWithCompleted(['w01d1', 'w01cp', 'w03d1']), COURSE), {
    done: 2,
    total: 14,
    percent: 14,
  });
  assert.deepEqual(courseStats(createInitialState(), { weeks: [] }), { done: 0, total: 0, percent: 0 });
});

test('weekStats counts the six lessons and the checkpoint of one week', () => {
  const state = stateWithCompleted(['w01d1', 'w01d2', 'w01cp', 'w02d1']);
  assert.deepEqual(weekStats(state, COURSE.weeks[0]), { done: 3, total: 7 });
  assert.deepEqual(weekStats(state, COURSE.weeks[1]), { done: 1, total: 7 });
});
