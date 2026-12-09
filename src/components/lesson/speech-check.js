import { h, bnNumber } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { listenOnce, stopListening } from '../../core/recognizer.js';
import { stopSpeaking } from '../../core/speech.js';
import { compareSpeech } from '../../core/text-match.js';
import { personalize } from '../../core/content.js';

const LISTEN_MS = 8000;
const BUTTON_LABEL = 'আমার বলা মিলিয়ে দেখো';

// The privacy line is shown until the learner has used the check once in this app session.
let usedThisSession = false;

const ERROR_MESSAGES = {
  MIC_DENIED: 'মাইক্রোফোনের অনুমতি নেই। ব্রাউজারের সাইট সেটিংসে মাইক্রোফোন চালু করলে এটা কাজ করবে। মিলিয়ে না দেখেও এগোতে পারো।',
  RECOGNITION_FAILED: 'মিলিয়ে দেখা গেল না। এর জন্য ইন্টারনেট লাগে, সংযোগ দেখে আবার চেষ্টা করো। না হলে এটা বাদ দিয়েও এগোতে পারো।',
};

function heardWords(result) {
  return h(
    'p',
    { class: 'heard__words', lang: 'en' },
    result.words.map(({ word, matched }) =>
      h('span', { class: matched ? 'heard__word is-heard' : 'heard__word is-missed' }, word),
    ),
  );
}

/**
 * Optional check of a spoken line through the browser's speech recognition. Returns `{ action, result, destroy }`:
 * `action` goes into the sheet's actions, `result` under the sheet. Only use when recognition is supported.
 */
export function speechCheck(ctx, { text }) {
  if (typeof text !== 'string' || text.trim() === '') throw new TypeError('speechCheck(): text is required');
  let disposed = false;
  let listening = false;

  const label = h('span', {}, BUTTON_LABEL);
  const action = h('button', { class: 'btn btn--quiet heard__action', type: 'button' }, icon('mic', { size: 20 }), label);
  const notice = h(
    'p',
    { class: 'muted small' },
    'এটা চাপলে তোমার কথা লেখায় বদলাতে আওয়াজটা ব্রাউজারের speech service-এ যাবে।',
  );
  notice.hidden = usedThisSession;
  const output = h('div', { class: 'heard__output', role: 'status' });
  const result = h('div', { class: 'heard' }, notice, output);

  function setListening(value) {
    listening = value;
    action.disabled = value;
    action.setAttribute('aria-busy', String(value));
    label.textContent = value ? 'শুনছি, এখন বলো' : BUTTON_LABEL;
  }

  function showResult(transcript) {
    if (transcript === '') {
      output.replaceChildren(h('p', {}, 'কিছু শোনা যায়নি। ফোনটা মুখের কাছে এনে আবার বলো।'));
      return;
    }
    const comparison = compareSpeech(personalize(text, ctx.store.get().settings), transcript);
    const matched = comparison.words.filter((entry) => entry.matched).length;
    output.replaceChildren(
      h('p', {}, `${bnNumber(comparison.words.length)}টা শব্দের ${bnNumber(matched)}টা শোনা গেছে।`),
      heardWords(comparison),
    );
  }

  action.addEventListener('click', async () => {
    usedThisSession = true;
    notice.hidden = true;
    stopSpeaking();
    setListening(true);
    output.replaceChildren();
    try {
      const transcript = await listenOnce({ lang: 'en-US', maxMs: LISTEN_MS });
      if (!disposed) showResult(transcript);
    } catch (error) {
      if (disposed) return;
      const message = ERROR_MESSAGES[error?.code];
      if (message === undefined) console.error('Speech check failed', error);
      output.replaceChildren(h('p', {}, message ?? ERROR_MESSAGES.RECOGNITION_FAILED));
    } finally {
      if (!disposed) setListening(false);
    }
  });

  return {
    action,
    result,
    destroy() {
      disposed = true;
      if (listening) stopListening();
    },
  };
}
