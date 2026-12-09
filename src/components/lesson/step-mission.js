import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';

/** Step 6, আজকের মিশন: the real-life task for today and the button that finishes the lesson. */
export function missionStep(_ctx, { lesson, onFinish }) {
  if (typeof onFinish !== 'function') throw new TypeError('missionStep(): onFinish is required');
  const finishButton = h(
    'button',
    { class: 'btn btn--primary btn--block', type: 'button', onClick: onFinish },
    icon('check', { size: 20 }),
    'lesson শেষ করো',
  );

  const element = h(
    'section',
    { class: 'stack' },
    h('p', { class: 'card mission' }, lesson.mission),
    h('p', { class: 'muted' }, 'মিশনটা আজই, পাঁচ মিনিটের মধ্যে করে ফেলো। কোথাও কথা আটকে গেলে পরে ইশ্ খাতায় লিখে রাখো।'),
    finishButton,
  );
  return { element, destroy() {} };
}
