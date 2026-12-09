import { h } from '../../ui/dom.js';

/** The shared `.meter` bar. Decorative: always pair it with the same numbers in text. */
export function courseMeter(percent) {
  if (!Number.isFinite(percent)) throw new TypeError('courseMeter(): percent must be a number');
  const width = Math.min(100, Math.max(0, percent));
  return h('div', { class: 'meter', 'aria-hidden': 'true' }, h('div', { class: 'meter__fill', style: `width: ${width}%` }));
}
