import { h } from '../ui/dom.js';

/**
 * Shown when a screen has nothing yet. Says what belongs here and offers one way forward:
 * either a link (`href`) or a button (`onAction`).
 */
export function emptyState({ title, body, actionLabel, href, onAction }) {
  if (typeof title !== 'string' || title === '') {
    throw new TypeError('emptyState(): title is required');
  }

  let action = null;
  if (actionLabel && href) {
    action = h('a', { class: 'btn btn--primary', href }, actionLabel);
  } else if (actionLabel && typeof onAction === 'function') {
    action = h('button', { class: 'btn btn--primary', type: 'button', onClick: onAction }, actionLabel);
  }

  return h('section', { class: 'empty' }, h('h2', {}, title), body && h('p', { class: 'muted' }, body), action);
}
