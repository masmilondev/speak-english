import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../src/core/state.js';
import { findCourseEntry, entryPath, completedOnDay, todayPlan } from '../src/core/learn-today.js';

function makeWeek(week) {
  const prefix = `w${String(week).padStart(2, '0')}`;
  return {
    week,
    title: `week ${week}`,
    lessons: [1, 2, 3, 4, 5, 6].map((day) => ({ id: `${prefix}d${day}`, title: `t${day}`, titleEn: 't' })),
    checkpoint: { id: `${prefix}cp`, title: 'cp' },
  };
}

const COURSE = { weeks: [makeWeek(1), makeWeek(2)] };
const TODAY = '2026-12-09';

function stateWith(completed = {}) {
  const state = createInitialState();
  for (const [id, completedOn] of Object.entries(completed)) state.lessons[id] = { completedOn };
  return state;
}

test('findCourseEntry finds lessons and checkpoints with their week', () => {
  const lesson = findCourseEntry(COURSE, 'w02d3');
  assert.equal(lesson.id, 'w02d3');
  assert.equal(lesson.week.week, 2);
  assert.equal(lesson.entry.title, 't3');
  assert.equal(lesson.day, 3);
  assert.equal(lesson.isCheckpoint, false);

  const checkpoint = findCourseEntry(COURSE, 'w01cp');
  assert.equal(checkpoint.entry.title, 'cp');
  assert.equal(checkpoint.day, null);
  assert.equal(checkpoint.isCheckpoint, true);
});

test('findCourseEntry returns null for unknown or malformed ids and a broken course', () => {
  assert.equal(findCourseEntry(COURSE, 'w03d1'), null);
  assert.equal(findCourseEntry(COURSE, 'nonsense'), null);
  assert.equal(findCourseEntry(COURSE, undefined), null);
  assert.equal(findCourseEntry(null, 'w01d1'), null);
  assert.equal(findCourseEntry({ weeks: [{ week: 1, lessons: [] }] }, 'w01cp'), null);
});

test('entryPath points lessons and checkpoints at their routes', () => {
  assert.equal(entryPath('w04d1'), '/lesson/w04d1');
  assert.equal(entryPath('w04cp'), '/checkpoint/w04cp');
  assert.throws(() => entryPath('w4d1'), RangeError);
});

test('completedOnDay looks at every completed lesson and checkpoint', () => {
  const state = stateWith({ w01d1: '2026-12-08', w01cp: TODAY });
  assert.equal(completedOnDay(state, TODAY), true);
  assert.equal(completedOnDay(state, '2026-12-07'), false);
});

test('todayPlan on the first run points at the first lesson', () => {
  const plan = todayPlan(createInitialState(), COURSE, TODAY);
  assert.equal(plan.firstRun, true);
  assert.equal(plan.courseComplete, false);
  assert.equal(plan.doneToday, false);
  assert.equal(plan.dueCount, 0);
  assert.equal(plan.streak, 0);
  assert.deepEqual(plan.stats, { done: 0, total: 14, percent: 0 });
  assert.equal(plan.next.id, 'w01d1');
});

test('todayPlan for a returning learner counts due cards, streak and today', () => {
  const state = stateWith({ w01d1: '2026-12-08', w01d2: TODAY });
  state.activity = { '2026-12-08': 1, [TODAY]: 2 };
  state.cards = {
    'w01d1:c0': { box: 1, due: TODAY, reviews: 0 },
    'w01d1:c1': { box: 1, due: '2026-12-01', reviews: 0 },
    'w01d2:c0': { box: 1, due: '2026-12-10', reviews: 0 },
  };
  const plan = todayPlan(state, COURSE, TODAY);
  assert.equal(plan.firstRun, false);
  assert.equal(plan.doneToday, true);
  assert.equal(plan.dueCount, 2);
  assert.equal(plan.streak, 2);
  assert.equal(plan.stats.done, 2);
  assert.equal(plan.next.id, 'w01d3');
});

test('todayPlan reports a finished course with no next entry', () => {
  const completed = {};
  for (const week of COURSE.weeks) {
    for (const lesson of week.lessons) completed[lesson.id] = '2026-11-01';
    completed[week.checkpoint.id] = '2026-11-01';
  }
  const plan = todayPlan(stateWith(completed), COURSE, TODAY);
  assert.equal(plan.courseComplete, true);
  assert.equal(plan.next, null);
  assert.equal(plan.stats.percent, 100);
});
