import { h, bnNumber } from '../../ui/dom.js';
import { personalize } from '../../core/content.js';
import { stopSpeaking } from '../../core/speech.js';
import {
  shuffle,
  createPracticeQueue,
  currentItem,
  advanceQueue,
  isQueueDone,
  queueProgress,
  repeatCount,
} from '../../core/learn-queue.js';
import { revealCard } from './reveal-card.js';

function progressText(queue, chunkCount) {
  const { repeat, position, total } = queueProgress(queue);
  return repeat
    ? `আবার চাওয়া লাইন ${bnNumber(position)}/${bnNumber(total)}`
    : `লাইন ${bnNumber(position)}/${bnNumber(chunkCount)}`;
}

function doneText(missedFirstTime, chunkCount) {
  if (missedFirstTime === 0) return `${bnNumber(chunkCount)}টা লাইনই প্রথমবারে পেরেছ।`;
  const firstTime = chunkCount - missedFirstTime;
  return `সব লাইন হয়ে গেছে। প্রথমবারে ${bnNumber(firstTime)}টা পেরেছ, বাকিগুলো আরেকবার অনুশীলন হলো।`;
}

/** Step 3, মনে করে বলো: the chunks in shuffled order, Bangla first; "again" ones come back once at the end. */
export function recallStep(ctx, { lesson, onComplete }) {
  const { chunks } = lesson;
  let queue = createPracticeQueue(shuffle(chunks.map((_chunk, index) => index)));
  const count = h('p', { class: 'muted' });
  const slot = h('div', { class: 'stack', tabIndex: -1 });
  const element = h(
    'section',
    { class: 'stack' },
    h('p', {}, 'বাংলা দেখে English লাইনটা জোরে বলো। তারপর মিলিয়ে দেখো।'),
    count,
    slot,
  );

  function advance(again) {
    stopSpeaking();
    queue = advanceQueue(queue, { again });
    render();
  }

  function renderDone() {
    count.hidden = true;
    slot.replaceChildren(
      h('p', { class: 'card' }, doneText(repeatCount(queue), chunks.length)),
      h('button', { class: 'btn btn--quiet', type: 'button', onClick: restart }, 'আবার অনুশীলন করো'),
    );
    slot.focus();
    onComplete();
  }

  function render() {
    if (isQueueDone(queue)) {
      renderDone();
      return;
    }
    const chunk = chunks[currentItem(queue)];
    const repeat = queueProgress(queue).repeat;
    const actions = repeat
      ? [{ label: 'এগিয়ে যাও', primary: true, onClick: () => advance(false) }]
      : [
          { label: 'পেরেছি', primary: true, onClick: () => advance(false) },
          { label: 'আবার চাই', onClick: () => advance(true) },
        ];
    count.hidden = false;
    count.textContent = progressText(queue, chunks.length);
    const card = revealCard(ctx, {
      bn: personalize(chunk.bn, ctx.store.get().settings),
      en: chunk.en,
      note: chunk.note,
      actions,
    });
    slot.replaceChildren(card.element);
    if (slot.contains(document.activeElement) || document.activeElement === document.body) card.focus();
  }

  function restart() {
    queue = createPracticeQueue(shuffle(chunks.map((_chunk, index) => index)));
    render();
  }

  render();

  return {
    element,
    destroy() {
      stopSpeaking();
    },
  };
}
