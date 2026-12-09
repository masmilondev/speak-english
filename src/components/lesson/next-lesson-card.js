import { h, bnNumber } from '../../ui/dom.js';
import { entryPath } from '../../core/learn-today.js';
import { entryPlace, startLabel } from './learn-format.js';

/**
 * The next lesson or checkpoint on the home screen: title, place in the course, length, and one
 * button to open it. `primary: false` shows it as an extra for a day that is already done.
 */
export function nextLessonCard(ctx, { next, primary = true }) {
  const { settings, resume } = ctx.store.get();
  const titleEn = next.isCheckpoint ? null : next.entry.titleEn;
  return h(
    'div',
    { class: 'card stack home-next' },
    h('h2', { class: 'home-next__title' }, next.entry.title),
    titleEn && h('p', { class: 'muted home-next__en', lang: 'en' }, titleEn),
    h('p', {}, `${entryPlace(next)}। সময় লাগবে প্রায় ${bnNumber(settings.dailyMinutes)} মিনিট।`),
    h(
      'a',
      { class: primary ? 'btn btn--primary btn--block' : 'btn btn--quiet btn--block', href: `#${entryPath(next.id)}` },
      startLabel(next, resume[next.id]),
    ),
  );
}
