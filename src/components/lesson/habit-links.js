import { h, bnNumber } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';

function habitRow({ href, iconName, title, text, badge }) {
  return h(
    'li',
    {},
    h(
      'a',
      { class: 'ruled-list__row habit-row', href },
      h('span', { class: 'habit-row__icon' }, icon(iconName, { size: 20 })),
      h('span', { class: 'grow' }, h('span', { class: 'habit-row__title' }, title), h('span', { class: 'muted small' }, text)),
      badge,
      icon('chevron', { size: 18 }),
    ),
  );
}

/** The three habits that keep English alive after the course: review, ইশ্ খাতা, AI role-plays. */
export function habitLinks({ dueCount }) {
  return h(
    'ul',
    { class: 'ruled-list' },
    habitRow({
      href: '#/review',
      iconName: 'review',
      title: 'রোজ রিভিউ',
      text: 'পুরোনো লাইনগুলো মুখে রাখো।',
      badge: dueCount > 0 && h('span', { class: 'chip chip--due' }, `${bnNumber(dueCount)}টা বাকি`),
    }),
    habitRow({
      href: '#/ish',
      iconName: 'pencil',
      title: 'ইশ্ খাতা',
      text: 'প্রতিটা মিটিংয়ের পর যা বলতে পারোনি, লিখে রাখো।',
    }),
    habitRow({
      href: '#/roleplays',
      iconName: 'mic',
      title: 'AI-এর সাথে রোল-প্লে',
      text: 'সপ্তাহে একবার লম্বা সময় কথা বলো।',
    }),
  );
}
