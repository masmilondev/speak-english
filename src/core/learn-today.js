import { parseLessonId } from './content.js';
import { courseStats, currentStreak, nextLessonId } from './progress.js';
import { countDue } from './review.js';

/**
 * Finds a lesson or checkpoint in the course spine.
 * Returns `{ id, week, entry, day, isCheckpoint }` (`week` is the `course.weeks[]` item) or `null`.
 */
export function findCourseEntry(course, lessonId) {
  const parsed = parseLessonId(lessonId);
  if (parsed === null || !Array.isArray(course?.weeks)) return null;
  const week = course.weeks.find((item) => item.week === parsed.week);
  if (week === undefined) return null;
  const entry = parsed.isCheckpoint ? week.checkpoint : week.lessons?.find((lesson) => lesson.id === lessonId);
  if (entry?.id !== lessonId) return null;
  return { id: lessonId, week, entry, day: parsed.day, isCheckpoint: parsed.isCheckpoint };
}

/** The router path of a lesson or checkpoint, without the leading '#'. */
export function entryPath(lessonId) {
  const parsed = parseLessonId(lessonId);
  if (parsed === null) throw new RangeError(`entryPath(): not a lesson id: ${JSON.stringify(lessonId)}`);
  return parsed.isCheckpoint ? `/checkpoint/${lessonId}` : `/lesson/${lessonId}`;
}

/** True when any lesson or checkpoint was completed on `dateKey`. */
export function completedOnDay(state, dateKey) {
  return Object.values(state.lessons).some((record) => record?.completedOn === dateKey);
}

/** Everything the home screen needs to answer "what do I do right now". */
export function todayPlan(state, course, today) {
  const stats = courseStats(state, course);
  const nextId = nextLessonId(state, course);
  return {
    firstRun: stats.done === 0,
    courseComplete: nextId === null,
    doneToday: completedOnDay(state, today),
    dueCount: countDue(state, today),
    streak: currentStreak(state.activity, today),
    stats,
    next: nextId === null ? null : findCourseEntry(course, nextId),
  };
}
