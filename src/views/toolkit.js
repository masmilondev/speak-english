import { h } from '../ui/dom.js';
import { pageHeader } from '../components/page-header.js';
import { stopSpeaking } from '../core/speech.js';
import { jumpTo } from '../components/tools/jump-to.js';
import { toolkitGroup } from '../components/tools/toolkit-group.js';

function requireGroups(toolkit) {
  const groups = toolkit?.groups;
  if (!Array.isArray(groups) || groups.length === 0) {
    throw new Error('toolkit.json has no phrase groups');
  }
  return groups;
}

export async function mount(root, ctx) {
  const groups = requireGroups(await ctx.content.loadToolkit()).map((group) => toolkitGroup(ctx, group));

  const jumps = h(
    'nav',
    { class: 'toolkit-jumps', 'aria-label': 'বাক্যের দল' },
    h(
      'ul',
      { class: 'toolkit-jumps__list' },
      groups.map(({ heading }) =>
        h(
          'li',
          {},
          h('button', { class: 'chip toolkit-jump', type: 'button', onClick: () => jumpTo(heading) }, heading.textContent),
        ),
      ),
    ),
  );

  root.append(
    pageHeader({
      title: 'জরুরি বাক্য',
      subtitle: 'কলের মাঝে আটকে গেলে এখান থেকে দেখে বলো।',
      backTo: '#/tools',
      backLabel: 'আরও',
    }),
    jumps,
    h(
      'div',
      { class: 'stack stack--loose' },
      groups.map(({ element }) => element),
    ),
  );

  return () => {
    stopSpeaking();
  };
}
