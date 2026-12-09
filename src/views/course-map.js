import { h, bnNumber } from '../ui/dom.js';
import { pageHeader } from '../components/page-header.js';
import { courseStats, nextLessonId } from '../core/progress.js';
import { parseLessonId } from '../core/content.js';
import { courseWeek } from '../components/lesson/course-week.js';
import { courseMeter } from '../components/lesson/course-meter.js';

/** `#/course`: phases, then weeks. The week with the next lesson is open; nothing is locked. */
export async function mount(root, ctx) {
  const course = await ctx.content.loadCourse();
  const state = ctx.store.get();
  const stats = courseStats(state, course);
  const nextId = nextLessonId(state, course);
  const currentWeek = nextId === null ? null : parseLessonId(nextId)?.week;

  const header = pageHeader({ title: 'পুরো কোর্স', subtitle: `${bnNumber(stats.done)}/${bnNumber(stats.total)} শেষ` });
  header.append(courseMeter(stats.percent));

  const phases = course.phases.map((phase) => {
    const weeks = course.weeks.filter((week) => week.phase === phase.id);
    return h(
      'section',
      { class: 'stack map-phase' },
      h('h2', {}, `পর্ব ${bnNumber(phase.id)}: ${phase.title}`),
      h('p', { class: 'muted' }, phase.summary),
      h('div', { class: 'map-weeks' }, weeks.map((week) => courseWeek(state, { week, nextId, open: week.week === currentWeek }))),
    );
  });

  root.replaceChildren(header, h('div', { class: 'stack stack--loose' }, phases));
  return undefined;
}
