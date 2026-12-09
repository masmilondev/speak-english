import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';

/** A `<details>` block with a chevron that turns when it opens. `className` is added to the details element. */
export function disclosure({ summary, className = '', open = false }, ...children) {
  if (typeof summary !== 'string' || summary === '') {
    throw new TypeError('disclosure(): summary is required');
  }
  return h(
    'details',
    { class: `tool-details ${className}`.trim(), open },
    h('summary', {}, icon('chevron', { size: 18 }), summary),
    h('div', { class: 'tool-details__body' }, children),
  );
}
