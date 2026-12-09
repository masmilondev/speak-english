import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';

/**
 * Copies `text` to the clipboard and confirms with a toast. `getText` may be used instead of
 * `text` when the text is built at click time (for example from form fields).
 */
export function copyButton(ctx, { text, getText, label = 'কপি করো', copiedMessage = 'কপি হয়েছে।' }) {
  if (typeof text !== 'string' && typeof getText !== 'function') {
    throw new TypeError('copyButton(): text or getText is required');
  }

  return h(
    'button',
    {
      class: 'btn btn--quiet',
      type: 'button',
      onClick: async () => {
        const value = typeof getText === 'function' ? getText() : text;
        if (typeof value !== 'string' || value.trim() === '') {
          ctx.toast('কপি করার মতো কিছু নেই।');
          return;
        }
        try {
          await navigator.clipboard.writeText(value);
          ctx.toast(copiedMessage);
        } catch (error) {
          console.error('Clipboard write failed', error);
          ctx.toast('কপি করা গেল না। লেখাটা চেপে ধরে নিজে কপি করো।');
        }
      },
    },
    icon('copy', { size: 20 }),
    label,
  );
}
