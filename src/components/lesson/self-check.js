import { h } from '../../ui/dom.js';

/** The checkpoint's "I can now" statements as checkboxes. Ticks are for the learner only and are not saved. */
export function selfCheck(statements) {
  if (!Array.isArray(statements) || statements.length === 0) {
    throw new TypeError('selfCheck(): statements must be a non-empty list');
  }
  return h(
    'ul',
    { class: 'ruled-list self-check' },
    statements.map((statement) =>
      h(
        'li',
        {},
        h(
          'label',
          { class: 'ruled-list__row self-check__row' },
          h('input', { class: 'self-check__box', type: 'checkbox' }),
          h('span', {}, statement),
        ),
      ),
    ),
  );
}
