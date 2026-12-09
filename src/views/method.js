import { h } from '../ui/dom.js';
import { pageHeader } from '../components/page-header.js';
import { jumpTo } from '../components/tools/jump-to.js';

function requireSections(method) {
  const sections = method?.sections;
  if (!Array.isArray(sections) || sections.length === 0) {
    throw new Error('method.json has no sections');
  }
  return sections;
}

function methodSection(section) {
  const headingId = `method-${section.id}`;
  const heading = h('h2', { id: headingId, tabIndex: -1 }, section.title);
  const body = Array.isArray(section.body) ? section.body : [];
  const points = Array.isArray(section.points) ? section.points : [];
  const element = h(
    'section',
    { class: 'method-section', 'aria-labelledby': headingId },
    heading,
    body.map((paragraph) => h('p', {}, paragraph)),
    points.length > 0 && h('ul', { class: 'method-points' }, points.map((point) => h('li', {}, point))),
  );
  return { element, heading, title: section.title };
}

export async function mount(root, ctx) {
  const sections = requireSections(await ctx.content.loadMethod()).map(methodSection);

  const contents = h(
    'nav',
    { class: 'method-contents', 'aria-labelledby': 'method-contents-title' },
    h('h2', { id: 'method-contents-title', class: 'method-contents__title' }, 'এই পাতায় যা আছে'),
    h(
      'ol',
      { class: 'tool-steps' },
      sections.map(({ heading, title }) =>
        h(
          'li',
          {},
          h(
            'a',
            {
              href: '#/method',
              onClick: (event) => {
                event.preventDefault();
                jumpTo(heading);
              },
            },
            title,
          ),
        ),
      ),
    ),
  );

  root.append(
    pageHeader({
      title: 'কোর্সটা কীভাবে কাজ করে',
      subtitle: 'কেন এভাবে শেখা, একবার পড়ে নাও।',
      backTo: '#/tools',
      backLabel: 'আরও',
    }),
    h(
      'div',
      { class: 'method' },
      contents,
      sections.map(({ element }) => element),
    ),
  );
}
