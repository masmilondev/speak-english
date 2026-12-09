import { h, bnNumber } from '../../ui/dom.js';
import { copyButton } from '../copy-button.js';
import { disclosure } from './disclosure.js';

/** One weekly role-play: its title, week, scenario, the prompt behind a disclosure, and a copy button. */
export function roleplayItem(ctx, { week, weekTitle, title, scenario, prompt }) {
  const titleId = `roleplay-${week}-title`;
  return h(
    'article',
    { class: 'roleplay', 'aria-labelledby': titleId },
    h('h2', { id: titleId, class: 'roleplay__title' }, title),
    h('p', { class: 'small muted' }, `সপ্তাহ ${bnNumber(week)}: ${weekTitle}`),
    h('p', {}, scenario),
    disclosure({ summary: 'প্রম্পটটা পড়ে দেখো' }, h('p', { class: 'roleplay__prompt', lang: 'en' }, prompt)),
    copyButton(ctx, {
      text: prompt,
      label: 'প্রম্পট কপি করো',
      copiedMessage: 'প্রম্পট কপি হয়েছে। এবার AI অ্যাপে পেস্ট করো।',
    }),
  );
}
