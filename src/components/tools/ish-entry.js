import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { sentenceSheet } from '../sentence-sheet.js';
import { confirmAction } from './confirm-action.js';

/**
 * One ইশ্ খাতা entry on the ruled sheet, with buttons to change or delete it.
 * Returns `{ element, focus() }`; `focus()` puts keyboard focus on the change button.
 */
export function ishEntry(ctx, entry, { onEdit, onDelete }) {
  const editButton = h(
    'button',
    { class: 'btn btn--quiet', type: 'button', onClick: () => onEdit(entry) },
    icon('pencil', { size: 20 }),
    'বদলাও',
  );
  const manage = h(
    'div',
    { class: 'tool-manage' },
    editButton,
    confirmAction({
      label: 'মুছে ফেলো',
      question: 'লেখাটা মুছে ফেলবে? রিভিউ থেকেও এটা সরে যাবে।',
      confirmLabel: 'হ্যাঁ, মুছে ফেলো',
      onConfirm: () => onDelete(entry),
    }),
  );

  // A backup from elsewhere may hold an entry without its English line; it cannot go on a sheet.
  const element =
    entry.en.trim() === ''
      ? h(
          'article',
          { class: 'card stack stack--tight' },
          h('p', {}, entry.bn),
          h('p', { class: 'small muted' }, 'English লাইনটা এখনো লেখা হয়নি। "বদলাও" চেপে লিখে নাও।'),
          manage,
        )
      : sentenceSheet(ctx, { en: entry.en, bn: entry.bn, note: entry.situation || null, extraActions: [manage] });

  return { element, focus: () => editButton.focus() };
}
