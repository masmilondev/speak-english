import { h } from '../../ui/dom.js';
import { copyButton } from '../copy-button.js';

const HOW_TO = [
  'প্রম্পটটা কপি করো, তারপর ChatGPT বা Gemini-এর মতো কোনো AI অ্যাপে নতুন চ্যাট খুলে পেস্ট করে পাঠাও।',
  'অ্যাপের voice মোড চালু করো আর কথা শুরু করো। AI অন্য মানুষটার ভূমিকায় কথা বলবে।',
  'আটটার মতো কথা চালাচালির পর বলো "feedback please"। যে বাক্যগুলো ঠিক করে দেবে, সেগুলো জোরে বলো।',
];

/** The checkpoint role-play: the scenario, the English prompt to copy, and how to use it in voice mode. */
export function roleplayBox(ctx, { title, scenario, prompt }) {
  if (typeof prompt !== 'string' || prompt.trim() === '') throw new TypeError('roleplayBox(): prompt is required');
  return h(
    'div',
    { class: 'stack' },
    h('h3', {}, title),
    h('p', {}, scenario),
    h('div', { class: 'card cp-prompt' }, h('p', { lang: 'en' }, prompt)),
    copyButton(ctx, { text: prompt, label: 'প্রম্পট কপি করো', copiedMessage: 'প্রম্পট কপি হয়েছে।' }),
    h('ol', { class: 'cp-steps' }, HOW_TO.map((text) => h('li', {}, text))),
  );
}
