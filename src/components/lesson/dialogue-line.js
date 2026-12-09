import { h } from '../../ui/dom.js';
import { personalize } from '../../core/content.js';
import { sayButton } from '../say-button.js';

/** Who says a dialogue line, as shown to the learner. */
export function speakerName(line, otherName) {
  return line.who === 'you' ? 'তুমি' : otherName;
}

/** One dialogue line: who says it, the English with a listen button, and its Bangla meaning. */
export function dialogueLine(ctx, { line, otherName }) {
  const { settings } = ctx.store.get();
  return h(
    'li',
    { class: line.who === 'you' ? 'dlg-line dlg-line--you' : 'dlg-line dlg-line--other' },
    h(
      'div',
      { class: 'dlg-line__text' },
      h('p', { class: 'dlg-line__who' }, speakerName(line, otherName)),
      h('p', { class: 'dlg-line__en', lang: 'en' }, personalize(line.en, settings)),
      h('p', { class: 'dlg-line__bn' }, personalize(line.bn, settings)),
    ),
    sayButton(ctx, { text: line.en }),
  );
}
