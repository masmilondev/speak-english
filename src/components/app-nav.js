import { h, bnNumber } from '../ui/dom.js';
import { icon } from '../ui/icons.js';

const NAV_ITEMS = [
  { key: 'home', href: '#/', label: 'আজ', icon: 'today' },
  { key: 'course', href: '#/course', label: 'কোর্স', icon: 'course' },
  { key: 'review', href: '#/review', label: 'রিভিউ', icon: 'review' },
  { key: 'ish', href: '#/ish', label: 'ইশ্ খাতা', icon: 'pencil' },
  { key: 'tools', href: '#/tools', label: 'আরও', icon: 'more' },
];

/** Renders the bottom navigation. Returns `{ setActive(key), setBadge(key, count) }`. */
export function mountNav(navElement) {
  if (!(navElement instanceof HTMLElement)) {
    throw new TypeError('mountNav(): navElement must be an element');
  }

  const links = new Map();
  const list = h('ul', { class: 'tabbar__list' });
  for (const item of NAV_ITEMS) {
    const link = h('a', { class: 'tabbar__link', href: item.href }, icon(item.icon), h('span', {}, item.label));
    links.set(item.key, link);
    list.append(h('li', {}, link));
  }
  navElement.replaceChildren(list);

  return {
    setActive(key) {
      for (const [itemKey, link] of links) {
        if (itemKey === key) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    },

    setBadge(key, count) {
      const link = links.get(key);
      if (!link) {
        throw new RangeError(`setBadge(): unknown nav item "${key}"`);
      }
      link.querySelector('.tabbar__badge')?.remove();
      if (count > 0) {
        link.append(
          h('span', { class: 'tabbar__badge' }, bnNumber(count), h('span', { class: 'visually-hidden' }, 'টা বাকি')),
        );
      }
    },
  };
}
