import { h } from '../../ui/dom.js';

/** A titled block on the settings screen. */
export function settingsSection({ id, title }, ...children) {
  const titleId = `settings-${id}-title`;
  return h(
    'section',
    { class: 'settings-section', 'aria-labelledby': titleId },
    h('h2', { id: titleId }, title),
    children,
  );
}
