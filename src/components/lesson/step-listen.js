import { h, bnNumber } from '../../ui/dom.js';
import { isRecognitionSupported } from '../../core/recognizer.js';
import { stopSpeaking } from '../../core/speech.js';
import { sentenceSheet } from '../sentence-sheet.js';
import { speechCheck } from './speech-check.js';

/** Step 2, শোনো ও বলো: one chunk at a time on the sheet; listen, then say it aloud three times. */
export function listenStep(ctx, { lesson, onComplete }) {
  const { chunks } = lesson;
  const canCheck = isRecognitionSupported();
  let index = 0;
  let check = null;

  const count = h('p', { class: 'muted' });
  const slot = h('div', { class: 'stack', tabIndex: -1 });
  const previous = h('button', { class: 'btn btn--quiet', type: 'button' }, 'আগের লাইন');
  const next = h('button', { class: 'btn btn--primary', type: 'button' }, 'পরের লাইন');
  const element = h(
    'section',
    { class: 'stack' },
    h('p', {}, 'আগে শোনো, তারপর লাইনটা জোরে জোরে তিনবার বলো। মুখ যেন অভ্যস্ত হয়ে যায়।'),
    count,
    slot,
    h('div', { class: 'row row--wrap lesson-pager' }, previous, next),
  );

  function render() {
    check?.destroy();
    check = null;
    stopSpeaking();
    const chunk = chunks[index];
    check = canCheck ? speechCheck(ctx, { text: chunk.en }) : null;
    count.textContent = `লাইন ${bnNumber(index + 1)}/${bnNumber(chunks.length)}`;
    slot.replaceChildren(
      sentenceSheet(ctx, { en: chunk.en, bn: chunk.bn, note: chunk.note, extraActions: check ? [check.action] : [] }),
      check?.result,
    );
    previous.hidden = index === 0;
    next.hidden = index === chunks.length - 1;
    if (index === chunks.length - 1) onComplete();
  }

  function move(step) {
    index = Math.min(chunks.length - 1, Math.max(0, index + step));
    render();
    if (document.activeElement === document.body || document.activeElement?.hidden) slot.focus();
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  render();

  return {
    element,
    destroy() {
      check?.destroy();
      stopSpeaking();
    },
  };
}
