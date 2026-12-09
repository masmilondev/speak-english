import { h, bnNumber } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isLessonComplete, weekStats } from '../../core/progress.js';
import { entryPath } from '../../core/learn-today.js';

function entryRow(state, { id, title, dayLabel }, nextId) {
  const done = isLessonComplete(state, id);
  const isNext = id === nextId;
  let mark = h('span', { class: 'map-row__go' }, icon('chevron', { size: 18 }));
  if (done) {
    mark = h('span', { class: 'map-row__done' }, icon('check', { size: 18 }), h('span', { class: 'visually-hidden' }, 'শেষ'));
  } else if (isNext) {
    mark = h('span', { class: 'chip chip--due' }, 'পরেরটা');
  }
  return h(
    'li',
    {},
    h(
      'a',
      { class: 'ruled-list__row map-row', href: `#${entryPath(id)}`, 'aria-current': isNext ? 'step' : null },
      h('span', { class: 'map-row__day' }, dayLabel),
      h('span', { class: 'grow' }, title),
      mark,
    ),
  );
}

/** One week of the course map: a collapsible list of its six lessons and its checkpoint. Nothing is locked. */
export function courseWeek(state, { week, nextId, open }) {
  const { done, total } = weekStats(state, week);
  const entries = [
    ...week.lessons.map((lesson, index) => ({ id: lesson.id, title: lesson.title, dayLabel: `দিন ${bnNumber(index + 1)}` })),
    { id: week.checkpoint.id, title: week.checkpoint.title, dayLabel: '' },
  ];
  return h(
    'details',
    { class: 'map-week', open },
    h(
      'summary',
      { class: 'map-week__summary' },
      h('span', { class: 'grow map-week__title' }, `সপ্তাহ ${bnNumber(week.week)}: ${week.title}`),
      h(
        'span',
        { class: done === total ? 'chip chip--done' : 'chip' },
        `${bnNumber(done)}/${bnNumber(total)}`,
        h('span', { class: 'visually-hidden' }, ' শেষ'),
      ),
      h('span', { class: 'map-week__chevron' }, icon('chevron', { size: 18 })),
    ),
    h(
      'div',
      { class: 'stack stack--tight map-week__body' },
      h('p', { class: 'muted' }, week.summary),
      h('ol', { class: 'ruled-list' }, entries.map((entry) => entryRow(state, entry, nextId))),
    ),
  );
}
