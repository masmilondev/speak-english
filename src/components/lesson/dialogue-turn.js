import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { personalize } from '../../core/content.js';
import { isSpeechSupported, stopSpeaking } from '../../core/speech.js';
import { dialogueLine } from './dialogue-line.js';
import { speakLine } from './speak-line.js';

/**
 * "তোমার পালা": the app speaks the other person's lines; for each of the learner's lines it shows the
 * Bangla and keeps the English hidden until he asks for it or taps that he has said the line.
 */
export function dialogueTurn(ctx, { dialogue, optional, onStart, onComplete }) {
  const { lines, otherName } = dialogue;
  const canSpeak = isSpeechSupported();
  let position = 0;
  let speechToken = 0;

  const transcript = h('ol', { class: 'dlg', 'aria-live': 'polite' });
  const ending = h('div', { class: 'stack' });
  const startButton = h(
    'button',
    { class: optional ? 'btn btn--quiet' : 'btn btn--primary', type: 'button' },
    icon('play', { size: 20 }),
    'তোমার পালা শুরু করো',
  );
  const element = h(
    'section',
    { class: 'stack dlg-turn' },
    h('h3', {}, optional ? 'তোমার পালা (ঐচ্ছিক)' : 'তোমার পালা'),
    optional && h('p', { class: 'muted' }, '১৫ মিনিটের দিনে এই অংশটা বাদ দিতে পারো।'),
    h(
      'p',
      {},
      canSpeak
        ? `এবার ${otherName}-এর লাইনগুলো অ্যাপ বলবে। তোমার লাইনে শুধু বাংলা দেখবে, English-টা নিজে জোরে বলবে।`
        : `এবার ${otherName}-এর লাইনগুলো পড়ো। তোমার লাইনে শুধু বাংলা দেখবে, English-টা নিজে জোরে বলবে।`,
    ),
    startButton,
    transcript,
    ending,
  );

  async function speakInOrder(texts) {
    const token = ++speechToken;
    if (!canSpeak) return;
    for (const text of texts) {
      if (token !== speechToken) return;
      try {
        await speakLine(ctx, text);
      } catch (error) {
        if (token !== speechToken) return;
        console.error('Speaking a dialogue line failed', error);
        ctx.toast('শোনানো গেল না। লাইনটা পড়ে নিয়ে নিজের লাইন বলো।');
        return;
      }
    }
  }

  function hiddenLine(line) {
    const english = h('p', { class: 'dlg-line__en', lang: 'en' }, personalize(line.en, ctx.store.get().settings));
    english.hidden = true;
    const showButton = h('button', { class: 'btn btn--quiet', type: 'button' }, icon('eye', { size: 20 }), 'English দেখাও');
    const saidButton = h('button', { class: 'btn btn--primary', type: 'button' }, icon('check', { size: 20 }), 'বলেছি');
    const item = h(
      'li',
      { class: 'dlg-line dlg-line--you dlg-line--hidden' },
      h(
        'div',
        { class: 'dlg-line__text' },
        h('p', { class: 'dlg-line__who' }, 'তুমি'),
        h('p', { class: 'dlg-line__bn' }, personalize(line.bn, ctx.store.get().settings)),
        english,
        h('div', { class: 'row row--wrap dlg-line__actions' }, showButton, saidButton),
      ),
    );
    showButton.addEventListener('click', () => {
      english.hidden = false;
      showButton.remove();
      saidButton.focus();
    });
    saidButton.addEventListener('click', () => {
      item.replaceWith(dialogueLine(ctx, { line, otherName }));
      position += 1;
      proceed();
    });
    return { item, saidButton };
  }

  function finish() {
    ending.replaceChildren(
      h('p', { class: 'card' }, 'কথোপকথন শেষ। আরেকবার করলে লাইনগুলো আরও সহজে মুখে আসবে।'),
      h('button', { class: 'btn btn--quiet', type: 'button', onClick: start }, 'আবার করো'),
    );
    ending.querySelector('button').focus();
    onComplete();
  }

  function proceed() {
    const spoken = [];
    while (position < lines.length && lines[position].who !== 'you') {
      transcript.append(dialogueLine(ctx, { line: lines[position], otherName }));
      spoken.push(lines[position].en);
      position += 1;
    }
    speakInOrder(spoken);
    if (position >= lines.length) {
      finish();
      return;
    }
    const { item, saidButton } = hiddenLine(lines[position]);
    transcript.append(item);
    saidButton.focus({ preventScroll: true });
    item.scrollIntoView({ block: 'nearest' });
  }

  function start() {
    onStart();
    stopSpeaking();
    position = 0;
    startButton.hidden = true;
    transcript.replaceChildren();
    ending.replaceChildren();
    proceed();
  }

  startButton.addEventListener('click', start);

  return {
    element,
    destroy() {
      speechToken += 1;
      stopSpeaking();
    },
  };
}
