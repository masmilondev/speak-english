import { h } from '../ui/dom.js';

const DEFAULT_DURATION_MS = 4000;

/**
 * Returns `toast(message, options)`. A toast with an action stays until it is used or dismissed;
 * one without disappears after `duration` ms. The returned function dismisses that toast.
 */
export function createToaster(container) {
  if (!(container instanceof HTMLElement)) {
    throw new TypeError('createToaster(): container must be an element');
  }

  return function toast(message, { actionLabel, onAction, duration = DEFAULT_DURATION_MS } = {}) {
    let timer = null;
    const node = h('div', { class: 'toast', role: 'status' }, h('span', { class: 'grow' }, message));

    const dismiss = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      node.remove();
    };

    if (actionLabel && typeof onAction === 'function') {
      node.append(
        h(
          'button',
          {
            class: 'toast__action',
            type: 'button',
            onClick: () => {
              dismiss();
              onAction();
            },
          },
          actionLabel,
        ),
      );
    } else {
      timer = setTimeout(dismiss, duration);
    }

    container.append(node);
    return dismiss;
  };
}
