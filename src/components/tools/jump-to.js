/**
 * Brings a section heading into view and gives it keyboard focus. Used instead of `#id` links,
 * which would be read as routes by the hash router. The heading needs `tabIndex = -1`.
 */
export function jumpTo(heading) {
  if (!(heading instanceof HTMLElement)) {
    throw new TypeError('jumpTo(): heading must be an element');
  }
  heading.scrollIntoView({ block: 'start' });
  heading.focus({ preventScroll: true });
}
