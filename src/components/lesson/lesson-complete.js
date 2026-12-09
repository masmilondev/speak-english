import { h, bnNumber } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { nextActions } from './next-actions.js';
import { streakText, talkLength } from './learn-format.js';

function doneItem(text) {
  return h('li', { class: 'ruled-list__row done-list__row' }, h('span', { class: 'done-list__tick' }, icon('check', { size: 20 })), text);
}

/** Shown after "lesson শেষ করো": what was done, the streak, when the lines come back, and where to go next. */
export function lessonComplete(ctx, { lesson, streak, next }) {
  const heading = h('h2', { tabIndex: -1 }, 'আজকের lesson শেষ');
  const element = h(
    'section',
    { class: 'stack lesson-done' },
    heading,
    h('p', {}, 'আজ তুমি যা করলে:'),
    h(
      'ul',
      { class: 'ruled-list done-list' },
      doneItem(`${bnNumber(lesson.chunks.length)}টা নতুন লাইন শুনে মুখে বললে`),
      doneItem('বাংলা দেখে লাইনগুলো মনে করে বললে'),
      doneItem(`${lesson.dialogue.otherName}-এর সাথে কথোপকথন করলে`),
      doneItem(`${talkLength(lesson.speak.seconds)} ধরে নিজে বললে`),
      doneItem('আজকের মিশন জেনে নিলে'),
    ),
    h('p', {}, streakText(streak)),
    h('p', { class: 'note' }, `এই ${bnNumber(lesson.chunks.length)}টা লাইন কাল থেকে রিভিউতে ফিরে আসবে। রোজ রিভিউ করলে লাইনগুলো মুখে বসে যাবে।`),
    nextActions(ctx, { next }),
  );
  return { element, focus: () => heading.focus() };
}
