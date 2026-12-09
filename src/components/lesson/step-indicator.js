import { h, bnNumber } from '../../ui/dom.js';
import { LESSON_STEPS } from '../../core/learn-steps.js';

/**
 * "ধাপ n/৬" with six segments and the step title. `update(index)` moves it;
 * `focus()` moves keyboard focus to the step title after a step change.
 */
export function stepIndicator() {
  const segments = LESSON_STEPS.map(() => h('li', { class: 'lesson-steps__segment' }));
  const count = h('p', { class: 'lesson-steps__count muted small' });
  const title = h('h2', { class: 'lesson-steps__title', tabIndex: -1 });
  const element = h(
    'div',
    { class: 'lesson-steps' },
    h('ol', { class: 'lesson-steps__bar', 'aria-hidden': 'true' }, segments),
    h('div', { class: 'lesson-steps__head' }, title, count),
  );

  function update(index) {
    const step = LESSON_STEPS[index];
    if (step === undefined) throw new RangeError(`stepIndicator: no step ${index}`);
    segments.forEach((segment, segmentIndex) => {
      segment.classList.toggle('is-done', segmentIndex < index);
      segment.classList.toggle('is-current', segmentIndex === index);
    });
    count.textContent = `ধাপ ${bnNumber(index + 1)}/${bnNumber(LESSON_STEPS.length)}`;
    title.textContent = step.title;
  }

  return { element, update, focus: () => title.focus({ preventScroll: true }) };
}
