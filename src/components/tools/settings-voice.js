import { h, bnNumber } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { personalize } from '../../core/content.js';
import { isSpeechSupported, listEnglishVoices, speak, stopSpeaking } from '../../core/speech.js';
import { settingsSection } from './settings-section.js';
import { saveChange } from './tools-save.js';
import { rateLabel } from './tools-format.js';

const SAMPLE_LINE = "Hi, I'm {name}. Thanks for making time today. Can you hear me okay?";
const RATE = { min: 0.6, max: 1.1, step: 0.05 };
const NO_VOICE_MESSAGE =
  'এই ফোনে কোনো English কণ্ঠ পাওয়া যায়নি। ফোনের সেটিংসে Text-to-speech খুলে একটা English কণ্ঠ নামিয়ে নাও, তারপর পাতাটা আবার খোলো।';

function rateText(rate) {
  return `${rateLabel(rate)} (${bnNumber(rate)})`;
}

function voicePicker(ctx, isActive) {
  const select = h('select', { class: 'field__input', id: 'settings-voice', disabled: true }, h('option', {}, 'কণ্ঠের তালিকা আনা হচ্ছে…'));
  const testButton = h('button', { class: 'btn btn--quiet', type: 'button', disabled: true }, icon('speaker', { size: 20 }), 'এই কণ্ঠ শুনে দেখো');
  const field = h(
    'div',
    { class: 'field' },
    h('label', { class: 'field__label', for: 'settings-voice' }, 'English কণ্ঠ'),
    select,
    h('div', { class: 'tool-form__actions' }, testButton),
  );

  const showMessage = (message) => field.replaceChildren(h('p', { class: 'muted' }, message));

  select.addEventListener('change', () => {
    const voiceURI = select.value === '' ? null : select.value;
    const saved = saveChange(ctx, (draft) => {
      draft.settings.voiceURI = voiceURI;
    });
    if (!saved) select.value = ctx.store.get().settings.voiceURI ?? '';
  });

  testButton.addEventListener('click', async () => {
    const { settings } = ctx.store.get();
    try {
      await speak(personalize(SAMPLE_LINE, settings), { rate: settings.rate, voiceURI: settings.voiceURI });
    } catch (error) {
      console.error('Voice test failed', error);
      ctx.toast('এই কণ্ঠে শোনানো গেল না। অন্য একটা কণ্ঠ বেছে দেখো।');
    }
  });

  listEnglishVoices()
    .then((voices) => {
      if (!isActive()) return;
      if (voices.length === 0) {
        showMessage(NO_VOICE_MESSAGE);
        return;
      }
      const current = ctx.store.get().settings.voiceURI;
      select.replaceChildren(
        h('option', { value: '' }, 'ফোন যেটা ঠিক করে'),
        ...voices.map((voice) =>
          h('option', { value: voice.voiceURI, lang: 'en', selected: voice.voiceURI === current }, `${voice.name} (${voice.lang})`),
        ),
      );
      select.disabled = false;
      testButton.disabled = false;
    })
    .catch((error) => {
      console.error('Listing voices failed', error);
      if (isActive()) showMessage('কণ্ঠের তালিকা আনা গেল না। পাতাটা আবার খুলে দেখো।');
    });

  return field;
}

function speedField(ctx) {
  const rate = ctx.store.get().settings.rate;
  const output = h('output', { class: 'tool-range__value', for: 'settings-rate' }, rateText(rate));
  const input = h('input', {
    class: 'tool-range',
    id: 'settings-rate',
    type: 'range',
    min: String(RATE.min),
    max: String(RATE.max),
    step: String(RATE.step),
    'aria-describedby': 'settings-rate-hint',
  });
  input.value = String(rate);
  input.setAttribute('aria-valuetext', rateText(rate));

  const readRate = () => Math.round(Number(input.value) * 100) / 100;

  input.addEventListener('input', () => {
    const text = rateText(readRate());
    output.textContent = text;
    input.setAttribute('aria-valuetext', text);
  });
  input.addEventListener('change', () => {
    const value = readRate();
    const saved = saveChange(ctx, (draft) => {
      draft.settings.rate = value;
    });
    if (!saved) {
      const stored = ctx.store.get().settings.rate;
      input.value = String(stored);
      output.textContent = rateText(stored);
      input.setAttribute('aria-valuetext', rateText(stored));
    }
  });

  return h(
    'div',
    { class: 'field' },
    h('div', { class: 'row row--between row--wrap' }, h('label', { class: 'field__label', for: 'settings-rate' }, 'কথার গতি'), output),
    h('p', { class: 'field__hint', id: 'settings-rate-hint' }, 'ধীরে শুনলে প্রতিটা শব্দ পরিষ্কার ধরা যায়। কান অভ্যস্ত হলে গতি বাড়াও।'),
    input,
  );
}

/** English voice, a test button and speaking speed. Every change is saved at once. */
export function voiceSettings(ctx) {
  let active = true;
  const voice = isSpeechSupported()
    ? voicePicker(ctx, () => active)
    : h('p', { class: 'muted' }, 'এই ব্রাউজারে লেখা পড়ে শোনানো যায় না। ফোনে Chrome দিয়ে খোলো।');

  return {
    element: settingsSection({ id: 'voice', title: 'কণ্ঠ আর গতি' }, voice, speedField(ctx)),
    cleanup() {
      active = false;
      stopSpeaking();
    },
  };
}
