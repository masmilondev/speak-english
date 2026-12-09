import { h } from '../../ui/dom.js';

/**
 * A labelled text input (or textarea) with an optional hint and an inline error line.
 * Returns `{ element, input, setError(message) }`; `setError(null)` clears the error.
 * Typing in the field clears its error.
 */
export function textField({ id, label, hint, value = '', multiline = false, rows = 3, inputProps = {} }) {
  if (typeof id !== 'string' || id === '') {
    throw new TypeError('textField(): id is required');
  }
  if (typeof label !== 'string' || label === '') {
    throw new TypeError('textField(): label is required');
  }

  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const input = multiline
    ? h('textarea', { class: 'field__input', id, name: id, rows, ...inputProps })
    : h('input', { class: 'field__input', id, name: id, type: 'text', ...inputProps });
  input.value = value;

  const error = h('p', { class: 'tool-error', id: errorId, hidden: true });

  const describe = () => {
    const ids = [hint ? hintId : null, error.hidden ? null : errorId].filter(Boolean);
    if (ids.length > 0) {
      input.setAttribute('aria-describedby', ids.join(' '));
    } else {
      input.removeAttribute('aria-describedby');
    }
  };

  const setError = (message) => {
    const hasError = typeof message === 'string' && message !== '';
    error.textContent = hasError ? message : '';
    error.hidden = !hasError;
    if (hasError) {
      input.setAttribute('aria-invalid', 'true');
    } else {
      input.removeAttribute('aria-invalid');
    }
    describe();
  };

  input.addEventListener('input', () => setError(null));
  describe();

  const element = h(
    'div',
    { class: 'field' },
    h('label', { class: 'field__label', for: id }, label),
    hint && h('p', { class: 'field__hint', id: hintId }, hint),
    input,
    error,
  );

  return { element, input, setError };
}
