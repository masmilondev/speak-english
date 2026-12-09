import { h } from '../../ui/dom.js';

/**
 * Back and next controls under a lesson step. Next turns primary once the step's work is done,
 * but it never blocks: the learner may always move on.
 */
export function stepFooter({ onBack, onNext }) {
  if (typeof onBack !== 'function' || typeof onNext !== 'function') {
    throw new TypeError('stepFooter(): onBack and onNext are required');
  }
  const back = h('button', { class: 'btn btn--quiet', type: 'button', onClick: onBack }, 'আগের ধাপ');
  const next = h('button', { class: 'btn btn--quiet', type: 'button', onClick: onNext }, 'পরের ধাপ');
  const element = h('nav', { class: 'lesson-footer', 'aria-label': 'ধাপ বদলাও' }, back, next);

  return {
    element,
    update({ isFirst, isLast }) {
      back.hidden = isFirst;
      next.hidden = isLast;
      next.className = 'btn btn--quiet';
    },
    markStepDone() {
      next.className = 'btn btn--primary';
    },
  };
}
