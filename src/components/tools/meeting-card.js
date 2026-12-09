import { h } from '../../ui/dom.js';
import { copyButton } from '../copy-button.js';
import { confirmAction } from './confirm-action.js';
import { buildMeetingPrompt } from './tools-prompts.js';
import { formatDateKey, isEnglishText } from './tools-format.js';

function noteList(notes) {
  return h(
    'ol',
    { class: 'tool-steps' },
    notes.map((note) => h('li', { lang: isEnglishText(note) ? 'en' : null }, note)),
  );
}

function checklist() {
  return h(
    'ol',
    { class: 'tool-steps' },
    h('li', {}, 'কলে প্রথম যে লাইনটা বলবে, সেটা তিনবার জোরে বলো।'),
    h('li', {}, 'কলের সময় ', h('a', { href: '#/toolkit' }, 'জরুরি বাক্য'), ' পাতাটা খুলে রাখো।'),
    h('li', {}, 'কল শেষে একটা "ইশ্" মুহূর্ত ', h('a', { href: '#/ish' }, 'ইশ্ খাতায়'), ' লিখে রাখো।'),
  );
}

function promptBlock(ctx, meeting) {
  const canBuild = meeting.title.trim() !== '' && meeting.points.length > 0 && meeting.questions.length > 0;
  if (!canBuild) {
    return h('p', { class: 'small muted' }, 'AI-এর প্রম্পট বানাতে মিটিংয়ের নাম, অন্তত একটা কথা আর একটা প্রশ্ন লাগে।');
  }
  return h(
    'div',
    { class: 'tool-prompt' },
    h('p', { class: 'small muted' }, 'প্রম্পটটা কপি করে AI অ্যাপে পেস্ট করো, তারপর ভয়েস মোডে মিটিংটা একবার অনুশীলন করে নাও।'),
    copyButton(ctx, {
      text: buildMeetingPrompt(meeting),
      label: 'প্রম্পট কপি করো',
      copiedMessage: 'প্রম্পট কপি হয়েছে। এবার AI অ্যাপে পেস্ট করো।',
    }),
  );
}

/** A saved meeting prep. Returns `{ element, focus() }`; `focus()` moves focus to its title. */
export function meetingCard(ctx, meeting, { onDelete }) {
  const titleId = `meeting-${meeting.id}-title`;
  const heading = h(
    'h3',
    { id: titleId, class: 'meeting-card__title', tabIndex: -1, lang: isEnglishText(meeting.title) ? 'en' : null },
    meeting.title || 'নাম ছাড়া মিটিং',
  );

  const element = h(
    'article',
    { class: 'card meeting-card', 'aria-labelledby': titleId },
    heading,
    h('p', { class: 'small muted' }, `${formatDateKey(meeting.createdOn)} তারিখে লেখা`),
    meeting.points.length > 0 && [h('h4', {}, 'যা তুমি বলবে'), noteList(meeting.points)],
    meeting.questions.length > 0 && [h('h4', {}, 'ওরা যা জিজ্ঞেস করতে পারে'), noteList(meeting.questions)],
    h('h4', {}, 'কলের আগে আর পরে'),
    checklist(),
    promptBlock(ctx, meeting),
    confirmAction({
      label: 'মুছে ফেলো',
      question: 'এই প্রস্তুতিটা মুছে ফেলবে?',
      confirmLabel: 'হ্যাঁ, মুছে ফেলো',
      onConfirm: () => onDelete(meeting),
    }),
  );

  return { element, focus: () => heading.focus() };
}
