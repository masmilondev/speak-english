import { h } from '../ui/dom.js';
import { pageHeader } from '../components/page-header.js';
import { toDateKey } from '../core/dates.js';
import { addMeeting, newestFirst, removeMeeting } from '../core/tools-notebook.js';
import { disclosure } from '../components/tools/disclosure.js';
import { meetingForm } from '../components/tools/meeting-form.js';
import { meetingCard } from '../components/tools/meeting-card.js';
import { saveChange } from '../components/tools/tools-save.js';

export async function mount(root, ctx) {
  const list = h('ol', { class: 'stack' });
  const savedSection = h(
    'section',
    { class: 'stack tool-section', 'aria-labelledby': 'meeting-saved-title' },
    h('h2', { id: 'meeting-saved-title' }, 'সেভ করা প্রস্তুতি'),
    list,
  );

  const form = meetingForm({ idPrefix: 'meeting-new', onSave: saveNew });
  const formDetails = disclosure({ summary: 'নতুন মিটিংয়ের প্রস্তুতি লেখো', className: 'card' }, form.element);

  function refresh() {
    const isEmpty = ctx.store.get().meetings.length === 0;
    savedSection.hidden = isEmpty;
    if (isEmpty) formDetails.open = true;
  }

  function addItem(meeting, { atTop }) {
    const item = h('li');
    const card = meetingCard(ctx, meeting, { onDelete: () => deleteMeeting(item, meeting) });
    item.append(card.element);
    if (atTop) list.prepend(item);
    else list.append(item);
    return card;
  }

  function deleteMeeting(item, meeting) {
    if (!saveChange(ctx, (draft) => removeMeeting(draft, meeting.id))) return;
    item.remove();
    refresh();
    ctx.toast('প্রস্তুতিটা মুছে ফেলা হয়েছে।');
    if (savedSection.hidden) {
      form.focus();
    } else {
      list.querySelector('h3')?.focus();
    }
  }

  function saveNew(values) {
    const id = crypto.randomUUID();
    if (!saveChange(ctx, (draft) => addMeeting(draft, { id, ...values }, toDateKey()))) return;
    form.element.reset();
    formDetails.open = false;
    const card = addItem(
      ctx.store.get().meetings.find((meeting) => meeting.id === id),
      { atTop: true },
    );
    refresh();
    card.focus();
    ctx.toast('প্রস্তুতি সেভ হয়েছে।');
  }

  for (const meeting of newestFirst(ctx.store.get().meetings)) {
    addItem(meeting, { atTop: false });
  }
  refresh();

  root.append(
    pageHeader({ title: 'মিটিংয়ের প্রস্তুতি', backTo: '#/tools', backLabel: 'আরও' }),
    h(
      'div',
      { class: 'stack stack--loose' },
      h(
        'p',
        { class: 'tool-lead' },
        'কলের দশ মিনিট আগে লিখে ফেলো কী বলবে আর ওরা কী জিজ্ঞেস করতে পারে। তারপর AI-এর সাথে একবার বলে নাও।',
      ),
      formDetails,
      savedSection,
    ),
  );
}
