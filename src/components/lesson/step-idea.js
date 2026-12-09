import { h } from '../../ui/dom.js';

/** Step 1, ধারণা: the lesson's goal and the one idea of the day. */
export function ideaStep(_ctx, { lesson, onComplete }) {
  const element = h(
    'section',
    { class: 'stack' },
    h('p', { class: 'note lesson-goal' }, lesson.goal),
    h('h3', {}, lesson.idea.title),
    lesson.idea.body.map((paragraph) => h('p', {}, paragraph)),
  );
  onComplete();
  return { element, destroy() {} };
}
