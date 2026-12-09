import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { isSpeechSupported, speak, stopSpeaking } from '../core/speech.js';
import { personalize } from '../core/content.js';

const SLOW_RATE_STEP = 0.25;
const MIN_RATE = 0.6;

/**
 * A button that reads an English line aloud with the learner's chosen voice and speed.
 * `slow: true` gives the slower variant with a text label. Pressing while playing stops it.
 */
export function sayButton(ctx, { text, slow = false }) {
  if (typeof text !== 'string' || text.trim() === '') {
    throw new TypeError('sayButton(): text is required');
  }

  const label = slow ? 'ধীরে শোনো' : 'শোনো';
  const button = h(
    'button',
    { class: slow ? 'icon-btn say say--slow' : 'icon-btn say', type: 'button', 'aria-pressed': 'false' },
    slow ? label : [icon('speaker'), h('span', { class: 'visually-hidden' }, label)],
  );

  if (!isSpeechSupported()) {
    button.disabled = true;
    button.title = 'এই ব্রাউজারে লেখা পড়ে শোনানো যায় না।';
    return button;
  }

  let playing = false;
  const setPlaying = (value) => {
    playing = value;
    button.classList.toggle('is-playing', value);
    button.setAttribute('aria-pressed', String(value));
  };

  button.addEventListener('click', async () => {
    if (playing) {
      stopSpeaking();
      return;
    }
    const { settings } = ctx.store.get();
    const rate = slow ? Math.max(MIN_RATE, settings.rate - SLOW_RATE_STEP) : settings.rate;
    setPlaying(true);
    try {
      await speak(personalize(text, settings), { rate, voiceURI: settings.voiceURI });
    } catch (error) {
      ctx.toast('শোনানো গেল না। সেটিংস থেকে অন্য একটা কণ্ঠ বেছে দেখো।');
      console.error('Speech failed', error);
    } finally {
      setPlaying(false);
    }
  });

  return button;
}
