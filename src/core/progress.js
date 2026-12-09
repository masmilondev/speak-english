import { addDays, assertDateKey, daysBetween } from './dates.js';

function requireLessonId(lessonId) {
  if (typeof lessonId !== 'string' || lessonId === '') {
    throw new TypeError(`Expected a lesson id, got ${JSON.stringify(lessonId)}`);
  }
}

function weekLessonIds(week) {
  if (!Array.isArray(week?.lessons) || typeof week.checkpoint?.id !== 'string') {
    throw new TypeError('Expected a course week with lessons and a checkpoint');
  }
  return [...week.lessons.map((lesson) => lesson.id), week.checkpoint.id];
}

function countCompleted(state, ids) {
  return ids.filter((id) => isLessonComplete(state, id)).length;
}

function hasActivity(activity, dateKey) {
  return Object.hasOwn(activity, dateKey) && activity[dateKey] > 0;
}

export function listLessonIds(course) {
  if (!Array.isArray(course?.weeks)) {
    throw new TypeError('Expected a course with a weeks list');
  }
  return course.weeks.flatMap(weekLessonIds);
}

export function isLessonComplete(state, lessonId) {
  return Object.hasOwn(state.lessons, lessonId) && Boolean(state.lessons[lessonId]?.completedOn);
}

export function recordActivity(draft, today) {
  assertDateKey(today);
  draft.activity[today] = (Object.hasOwn(draft.activity, today) ? draft.activity[today] : 0) + 1;
}

export function markLessonComplete(draft, lessonId, today) {
  requireLessonId(lessonId);
  assertDateKey(today);
  if (!isLessonComplete(draft, lessonId)) {
    draft.lessons[lessonId] = { completedOn: today };
  }
  if (draft.startedOn === null) {
    draft.startedOn = today;
  }
  recordActivity(draft, today);
}

export function nextLessonId(state, course) {
  return listLessonIds(course).find((id) => !isLessonComplete(state, id)) ?? null;
}

export function currentStreak(activity, today) {
  assertDateKey(today);
  let day = hasActivity(activity, today) ? today : addDays(today, -1);
  let streak = 0;
  while (hasActivity(activity, day)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

export function longestStreak(activity) {
  const activeDays = Object.keys(activity)
    .filter((dateKey) => hasActivity(activity, dateKey))
    .sort();
  let longest = 0;
  let run = 0;
  let previous = null;
  for (const day of activeDays) {
    run = previous !== null && daysBetween(previous, day) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }
  return longest;
}

export function courseStats(state, course) {
  const ids = listLessonIds(course);
  const done = countCompleted(state, ids);
  const total = ids.length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export function weekStats(state, week) {
  const ids = weekLessonIds(week);
  return { done: countCompleted(state, ids), total: ids.length };
}
