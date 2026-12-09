import { h } from '../../ui/dom.js';
import { personalize } from '../../core/content.js';
import { sayButton } from '../say-button.js';

/**
 * One group of emergency phrases: title, when to use them, and each phrase with a listen button.
 * Returns `{ element, heading }` so the page can jump to the heading.
 */
export function toolkitGroup(ctx, group) {
  const { settings } = ctx.store.get();
  const headingId = `toolkit-${group.id}`;
  const heading = h('h2', { id: headingId, class: 'toolkit-group__title', tabIndex: -1 }, group.title);

  const element = h(
    'section',
    { class: 'toolkit-group', 'aria-labelledby': headingId },
    heading,
    group.when && h('p', { class: 'muted' }, group.when),
    h(
      'ul',
      { class: 'ruled-list' },
      group.phrases.map((phrase) =>
        h(
          'li',
          { class: 'phrase' },
          h(
            'div',
            { class: 'grow' },
            h('p', { class: 'phrase__en', lang: 'en' }, personalize(phrase.en, settings)),
            h('p', { class: 'phrase__bn' }, phrase.bn),
          ),
          sayButton(ctx, { text: phrase.en }),
        ),
      ),
    ),
  );

  return { element, heading };
}
