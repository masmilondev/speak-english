import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { isSpeechSupported, stopSpeaking } from '../../core/speech.js';
import { dialogueLine } from './dialogue-line.js';
import { dialogueTurn } from './dialogue-turn.js';
import { speakLine } from './speak-line.js';

const SHORT_DAY_MINUTES = 15;

/** Step 4, কথোপকথন: the setting, the whole conversation with "play all", then the learner's turn. */
export function dialogueStep(ctx, { lesson, onComplete }) {
  const { dialogue } = lesson;
  const optional = ctx.store.get().settings.dailyMinutes === SHORT_DAY_MINUTES;
  const canSpeak = isSpeechSupported();
  let playToken = 0;
  let playing = false;

  const items = dialogue.lines.map((line) => dialogueLine(ctx, { line, otherName: dialogue.otherName }));
  const list = h('ol', { class: 'dlg' }, items);
  const playLabel = h('span', {}, 'পুরোটা শোনো');
  const playIcon = h('span', { class: 'dlg-play__icon' }, icon('play', { size: 20 }));
  const playButton = h('button', { class: 'btn btn--quiet dlg-play', type: 'button' }, playIcon, playLabel);
  if (!canSpeak) {
    playButton.disabled = true;
    playButton.title = 'এই ব্রাউজারে লেখা পড়ে শোনানো যায় না।';
  }

  function highlight(index) {
    items.forEach((item, itemIndex) => item.classList.toggle('is-speaking', itemIndex === index));
  }

  function setPlaying(value) {
    playing = value;
    playLabel.textContent = value ? 'থামাও' : 'পুরোটা শোনো';
    playIcon.replaceChildren(icon(value ? 'stop' : 'play', { size: 20 }));
    playButton.setAttribute('aria-pressed', String(value));
  }

  function stopAll() {
    playToken += 1;
    stopSpeaking();
    setPlaying(false);
    highlight(-1);
  }

  async function playAll() {
    const token = ++playToken;
    setPlaying(true);
    try {
      for (const [index, line] of dialogue.lines.entries()) {
        if (token !== playToken) return;
        highlight(index);
        await speakLine(ctx, line.en);
      }
    } catch (error) {
      if (token === playToken) {
        console.error('Playing the dialogue failed', error);
        ctx.toast('শোনানো গেল না। সেটিংস থেকে অন্য একটা কণ্ঠ বেছে দেখো।');
      }
    } finally {
      if (token === playToken) {
        setPlaying(false);
        highlight(-1);
      }
    }
  }

  playButton.addEventListener('click', () => (playing ? stopAll() : playAll()));
  // A listen button on a single line takes over from "play all" instead of racing it.
  list.addEventListener(
    'click',
    (event) => {
      if (playing && event.target.closest('.say')) stopAll();
    },
    true,
  );

  const turn = dialogueTurn(ctx, { dialogue, optional, onStart: stopAll, onComplete });
  const element = h(
    'section',
    { class: 'stack' },
    h('p', {}, dialogue.setting),
    h('p', { class: 'muted' }, `${dialogue.otherName}, ${dialogue.otherRole}।`),
    playButton,
    list,
    turn.element,
  );
  if (optional) onComplete();

  return {
    element,
    destroy() {
      playToken += 1;
      turn.destroy();
      stopSpeaking();
    },
  };
}
