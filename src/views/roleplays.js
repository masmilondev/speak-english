import { h } from '../ui/dom.js';
import { pageHeader } from '../components/page-header.js';
import { loadRoleplays } from '../components/tools/tools-roleplays.js';
import { roleplayItem } from '../components/tools/roleplay-item.js';

export async function mount(root, ctx) {
  const { items, failures } = await loadRoleplays(ctx.content);
  for (const failure of failures) {
    console.error(`Role-play for week ${failure.week} could not be loaded`, failure.error);
  }

  root.append(
    pageHeader({ title: 'AI-এর সাথে রোল-প্লে', backTo: '#/tools', backLabel: 'আরও' }),
    h(
      'div',
      { class: 'stack stack--loose' },
      h(
        'section',
        { class: 'stack tool-section', 'aria-labelledby': 'roleplay-how-title' },
        h('h2', { id: 'roleplay-how-title' }, 'কীভাবে অনুশীলন করবে'),
        h(
          'ol',
          { class: 'tool-steps' },
          h('li', {}, 'নিচের যেকোনো একটা রোল-প্লের প্রম্পট কপি করো।'),
          h('li', {}, 'ভয়েস মোড আছে এমন একটা AI অ্যাপ খোলো, প্রম্পটটা পেস্ট করে পাঠাও, তারপর ভয়েস মোড চালু করো।'),
          h('li', {}, 'AI যা বলে মন দিয়ে শোনো আর জোরে উত্তর দাও। শেষ হলে বলো ', h('span', { lang: 'en' }, '"feedback please"'), '।'),
        ),
      ),
      failures.length > 0 &&
        h('p', { class: 'note', role: 'status' }, 'কয়েকটা সপ্তাহের রোল-প্লে আনা যায়নি। ইন্টারনেট চালু করে পাতাটা আবার খোলো।'),
      h(
        'ol',
        { class: 'ruled-list' },
        items.map((item) => h('li', {}, roleplayItem(ctx, item))),
      ),
    ),
  );
}
