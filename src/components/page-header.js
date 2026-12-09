import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';

/**
 * The title block at the top of a screen. `backTo` is a hash path such as '#/course'.
 * The h1 can take focus so the router can move focus to it after navigation.
 */
export function pageHeader({ title, subtitle, backTo, backLabel = 'ফিরে যাও' }) {
  if (typeof title !== 'string' || title === '') {
    throw new TypeError('pageHeader(): title is required');
  }
  return h(
    'header',
    { class: 'page-header' },
    backTo && h('a', { class: 'page-header__back', href: backTo }, icon('back', { size: 18 }), backLabel),
    h('h1', { tabIndex: -1 }, title),
    subtitle && h('p', { class: 'page-header__subtitle' }, subtitle),
  );
}
