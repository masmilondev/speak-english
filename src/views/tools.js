import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { pageHeader } from '../components/page-header.js';

const SCREENS = [
  { href: '#/toolkit', title: 'জরুরি বাক্য', about: 'কলের মাঝে আটকে গেলে এক নজরে দেখে বলার বাক্য।' },
  { href: '#/ish', title: 'ইশ্ খাতা', about: 'যা বলতে পারোনি, তা English-এ লিখে রেখে অভ্যাস করো।' },
  { href: '#/meeting', title: 'মিটিংয়ের প্রস্তুতি', about: 'কলের দশ মিনিট আগে কথা আর প্রশ্ন গুছিয়ে নাও।' },
  { href: '#/roleplays', title: 'AI-এর সাথে রোল-প্লে', about: 'প্রতি সপ্তাহের রোল-প্লে, AI-এর ভয়েস মোডে বলার জন্য।' },
  { href: '#/recordings', title: 'রেকর্ডিং', about: 'নিজের রেকর্ড করা কথা আবার শোনো।' },
  { href: '#/method', title: 'কোর্সটা কীভাবে কাজ করে', about: 'কেন এভাবে শেখা, একবার পড়ে নাও।' },
  { href: '#/settings', title: 'সেটিংস', about: 'নাম, কণ্ঠ, গতি, ব্যাকআপ আর ইনস্টল।' },
];

export async function mount(root) {
  root.append(
    pageHeader({ title: 'আরও' }),
    h(
      'ul',
      { class: 'ruled-list hub-list' },
      SCREENS.map(({ href, title, about }) =>
        h(
          'li',
          {},
          h(
            'a',
            { class: 'ruled-list__row hub-row', href },
            h('span', { class: 'grow' }, h('span', { class: 'hub-row__title' }, title), h('span', { class: 'hub-row__about' }, about)),
            icon('chevron', { size: 20 }),
          ),
        ),
      ),
    ),
  );
}
