import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';

let nextQuestionId = 0;

/**
 * An action that needs a second, clearly labelled tap. The first tap swaps the button for the
 * question with a confirm and a cancel button; nothing happens until confirm is pressed.
 * `compact` shows the first button as an icon only. `onConfirm` may return a promise.
 */
export function confirmAction({
  label,
  question,
  confirmLabel,
  cancelLabel = 'রেখে দাও',
  onConfirm,
  danger = false,
  compact = false,
}) {
  if (typeof onConfirm !== 'function') {
    throw new TypeError('confirmAction(): onConfirm is required');
  }
  for (const [name, value] of Object.entries({ label, question, confirmLabel })) {
    if (typeof value !== 'string' || value === '') {
      throw new TypeError(`confirmAction(): ${name} is required`);
    }
  }

  nextQuestionId += 1;
  const questionId = `confirm-question-${nextQuestionId}`;

  const trigger = compact
    ? h(
        'button',
        { class: 'icon-btn', type: 'button' },
        icon('trash', { size: 20 }),
        h('span', { class: 'visually-hidden' }, label),
      )
    : h(
        'button',
        { class: danger ? 'btn btn--danger' : 'btn btn--quiet', type: 'button' },
        icon('trash', { size: 20 }),
        label,
      );
  const confirmButton = h('button', { class: 'btn btn--danger', type: 'button' }, confirmLabel);
  const cancelButton = h('button', { class: 'btn btn--quiet', type: 'button' }, cancelLabel);
  const panel = h(
    'div',
    { class: 'tool-confirm__panel', role: 'group', 'aria-labelledby': questionId, hidden: true },
    h('p', { id: questionId }, question),
    h('div', { class: 'row row--wrap' }, confirmButton, cancelButton),
  );
  const element = h('div', { class: compact ? 'tool-confirm tool-confirm--compact' : 'tool-confirm' }, trigger, panel);

  const setOpen = (open) => {
    trigger.hidden = open;
    panel.hidden = !open;
    element.classList.toggle('is-open', open);
    if (open) {
      // The panel's scroll margin keeps it clear of the fixed bottom navigation.
      cancelButton.focus({ preventScroll: true });
      panel.scrollIntoView({ block: 'nearest' });
    } else {
      trigger.focus();
    }
  };

  const setBusy = (busy) => {
    confirmButton.disabled = busy;
    cancelButton.disabled = busy;
  };

  trigger.addEventListener('click', () => setOpen(true));
  cancelButton.addEventListener('click', () => setOpen(false));
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });
  confirmButton.addEventListener('click', async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      if (element.isConnected) setBusy(false);
    }
  });

  return element;
}
