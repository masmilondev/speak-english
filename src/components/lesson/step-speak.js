import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { personalize } from '../../core/content.js';
import { stopSpeaking } from '../../core/speech.js';
import { sayButton } from '../say-button.js';
import { frameList } from './frame-list.js';
import { talkRecorder } from './talk-recorder.js';
import { talkLength } from './learn-format.js';

function sampleAnswer(ctx, sample) {
  const box = h('div', { class: 'stack' });
  const showButton = h('button', { class: 'btn btn--quiet', type: 'button' }, icon('eye', { size: 20 }), 'নমুনা উত্তর দেখাও');
  showButton.addEventListener('click', () => {
    const answer = h(
      'div',
      { class: 'card sample', tabIndex: -1 },
      h('p', { class: 'sample__text', lang: 'en' }, personalize(sample, ctx.store.get().settings)),
      h('div', { class: 'row' }, sayButton(ctx, { text: sample }), sayButton(ctx, { text: sample, slow: true })),
    );
    box.replaceChildren(answer);
    answer.focus();
  });
  box.append(showButton);
  return box;
}

/** Step 5, নিজে বলো: the prompt, the sentence starters, a timed and recorded talk, and a hidden sample answer. */
export function speakStep(ctx, { lesson, onComplete }) {
  const { speak } = lesson;
  const recorder = talkRecorder(ctx, {
    seconds: speak.seconds,
    lessonId: lesson.id,
    label: lesson.title,
    onFinish: onComplete,
  });
  const element = h(
    'section',
    { class: 'stack' },
    h('p', {}, speak.prompt),
    h('p', { class: 'muted' }, `${talkLength(speak.seconds)} ধরে থেমে না গিয়ে বলো। এই শুরুগুলো কাজে লাগাও:`),
    frameList(speak.frame),
    recorder.element,
    h('p', { class: 'muted' }, 'আগে নিজে বলো, তারপর চাইলে নমুনা উত্তরের সাথে মিলিয়ে নাও।'),
    sampleAnswer(ctx, speak.sample),
  );

  return {
    element,
    destroy() {
      recorder.destroy();
      stopSpeaking();
    },
  };
}
