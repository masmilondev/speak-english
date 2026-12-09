import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { sentenceSheet } from '../sentence-sheet.js';

function actionButton({ label, primary = false, onClick }) {
  return h('button', { class: primary ? 'btn btn--primary' : 'btn btn--quiet', type: 'button', onClick }, label);
}

/**
 * Bangla first; the learner says the English aloud, then reveals it on the sheet and answers with
 * one of `actions` (`[{ label, primary, onClick }]`). `focus()` moves keyboard focus to the prompt.
 */
export function revealCard(ctx, { bn, en, note, actions }) {
  if (typeof bn !== 'string' || typeof en !== 'string') throw new TypeError('revealCard(): bn and en are required');
  if (!Array.isArray(actions) || actions.length === 0) throw new TypeError('revealCard(): actions are required');

  const prompt = h('div', { class: 'card reveal__prompt', tabIndex: -1 }, h('p', { class: 'reveal__bn' }, bn));
  const answer = h('div', { class: 'stack reveal__answer', tabIndex: -1 });
  const revealButton = h(
    'button',
    { class: 'btn btn--primary btn--block', type: 'button' },
    icon('eye', { size: 20 }),
    'মিলিয়ে দেখো',
  );
  const element = h('div', { class: 'stack reveal' }, prompt, revealButton, answer);

  revealButton.addEventListener('click', () => {
    revealButton.remove();
    answer.replaceChildren(
      sentenceSheet(ctx, { en, note }),
      h('div', { class: 'reveal__actions' }, actions.map(actionButton)),
    );
    answer.focus();
  });

  return { element, focus: () => prompt.focus() };
}
