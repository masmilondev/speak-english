import { h } from '../ui/dom.js';
import { personalize } from '../core/content.js';
import { sayButton } from './say-button.js';

/**
 * The ruled sheet: one English line to say, its Bangla meaning, an optional note, and listen buttons.
 * `extraActions` are appended after the listen buttons (for example a "check my speech" button).
 */
export function sentenceSheet(ctx, { en, bn, note, extraActions = [] }) {
  if (typeof en !== 'string' || en.trim() === '') {
    throw new TypeError('sentenceSheet(): en is required');
  }
  const { settings } = ctx.store.get();

  return h(
    'article',
    { class: 'sheet' },
    h('p', { class: 'sheet__en', lang: 'en' }, personalize(en, settings)),
    h(
      'div',
      { class: 'sheet__body' },
      bn && h('p', { class: 'sheet__bn' }, bn),
      note && h('p', { class: 'sheet__note' }, note),
      h(
        'div',
        { class: 'sheet__actions' },
        sayButton(ctx, { text: en }),
        sayButton(ctx, { text: en, slow: true }),
        extraActions,
      ),
    ),
  );
}
