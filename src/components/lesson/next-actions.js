import { h } from '../../ui/dom.js';
import { entryPath } from '../../core/learn-today.js';
import { entryPlace, startLabel } from './learn-format.js';

/**
 * What to do after finishing something: open the next lesson (an entry from `findCourseEntry`,
 * or null when the course is done) or go back to the home screen.
 */
export function nextActions(ctx, { next }) {
  const resumeStep = next === null ? 0 : ctx.store.get().resume[next.id];
  return h(
    'div',
    { class: 'stack next-actions' },
    next !== null && h('p', { class: 'muted' }, `এরপর ${next.entry.title}, ${entryPlace(next)}।`),
    h(
      'div',
      { class: 'row row--wrap' },
      next !== null &&
        h('a', { class: 'btn btn--primary', href: `#${entryPath(next.id)}` }, startLabel(next, resumeStep)),
      h('a', { class: 'btn btn--quiet', href: '#/' }, 'শুরুর পাতায় যাও'),
    ),
  );
}
