import { h } from '../../ui/dom.js';

/** The English sentence starters for a timed talk, one per ruled line. */
export function frameList(frame) {
  if (!Array.isArray(frame) || frame.length === 0) throw new TypeError('frameList(): frame must be a non-empty list');
  return h(
    'ul',
    { class: 'ruled-list frame-list' },
    frame.map((starter) => h('li', { class: 'frame-list__item en', lang: 'en' }, starter)),
  );
}
