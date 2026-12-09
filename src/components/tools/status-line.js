import { h } from '../../ui/dom.js';

/** A polite live line for the result of an action; `set(message, { error })` updates it. */
export function statusLine() {
  const element = h('p', { class: 'tool-status', role: 'status' });
  const set = (message, { error = false } = {}) => {
    element.textContent = message ?? '';
    element.classList.toggle('tool-status--error', error);
  };
  return { element, set };
}
