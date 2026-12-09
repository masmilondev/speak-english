import { h, bnNumber } from '../ui/dom.js';
import { pageHeader } from '../components/page-header.js';
import { emptyState } from '../components/empty-state.js';
import { stopSpeaking } from '../core/speech.js';
import { toDateKey } from '../core/dates.js';
import { addIshEntry, newestFirst, removeIshEntry, updateIshEntry } from '../core/tools-notebook.js';
import { ishForm } from '../components/tools/ish-form.js';
import { ishEntry } from '../components/tools/ish-entry.js';
import { saveChange } from '../components/tools/tools-save.js';

export async function mount(root, ctx) {
  const list = h('ol', { class: 'stack' });
  const listHeading = h('h2', { id: 'ish-list-title', tabIndex: -1 }, 'তোমার খাতা');
  const countLine = h('p', { class: 'muted' });
  const listSection = h('section', { class: 'stack tool-section', 'aria-labelledby': 'ish-list-title' }, listHeading, countLine, list);
  const emptySlot = h('div');

  const newForm = ishForm(ctx, { idPrefix: 'ish-new', saveLabel: 'খাতায় সেভ করো', onSave: saveNew });

  function refreshCount() {
    const count = ctx.store.get().ish.length;
    countLine.textContent = `${bnNumber(count)}টা লেখা আছে।`;
    listSection.hidden = count === 0;
    emptySlot.hidden = count !== 0;
    emptySlot.replaceChildren(
      count === 0
        ? emptyState({
            title: 'খাতা এখনো ফাঁকা',
            body: 'পরের কল বা কথার পরে যে কথাটা বলতে পারোনি, সেটা দিয়ে প্রথম লেখাটা শুরু করো।',
            actionLabel: 'প্রথম লেখাটা লেখো',
            onAction: newForm.focus,
          })
        : '',
    );
  }

  function showEntry(item, entry) {
    const view = ishEntry(ctx, entry, { onEdit: () => startEdit(item, entry), onDelete: () => deleteEntry(item, entry) });
    item.replaceChildren(view.element);
    return view;
  }

  function startEdit(item, entry) {
    const editForm = ishForm(ctx, {
      idPrefix: `ish-edit-${entry.id}`,
      initial: entry,
      saveLabel: 'বদল সেভ করো',
      onSave: (values) => {
        if (!saveChange(ctx, (draft) => updateIshEntry(draft, entry.id, values))) return;
        const saved = ctx.store.get().ish.find((candidate) => candidate.id === entry.id);
        showEntry(item, saved).focus();
        ctx.toast('বদল সেভ হয়েছে।');
      },
      onCancel: () => showEntry(item, entry).focus(),
    });
    item.replaceChildren(h('div', { class: 'card' }, editForm.element));
    editForm.focus();
  }

  function deleteEntry(item, entry) {
    if (!saveChange(ctx, (draft) => removeIshEntry(draft, entry.id))) return;
    item.remove();
    refreshCount();
    ctx.toast('লেখাটা মুছে ফেলা হয়েছে।');
    if (listSection.hidden) {
      newForm.focus();
    } else {
      listHeading.focus();
    }
  }

  function addItem(entry, { atTop }) {
    const item = h('li');
    showEntry(item, entry);
    if (atTop) list.prepend(item);
    else list.append(item);
  }

  function saveNew(values) {
    const id = crypto.randomUUID();
    if (!saveChange(ctx, (draft) => addIshEntry(draft, { id, ...values }, toDateKey()))) return;
    newForm.element.reset();
    addItem(
      ctx.store.get().ish.find((entry) => entry.id === id),
      { atTop: true },
    );
    refreshCount();
    ctx.toast('খাতায় উঠেছে। কাল থেকে এটা রিভিউতে আসবে।');
  }

  for (const entry of newestFirst(ctx.store.get().ish)) {
    addItem(entry, { atTop: false });
  }
  refreshCount();

  root.append(
    pageHeader({ title: 'ইশ্ খাতা' }),
    h(
      'div',
      { class: 'stack stack--loose' },
      h(
        'p',
        { class: 'tool-lead' },
        'কথা শেষে মনে হয়, "ইশ্, যদি তখন এটা বলতে পারতাম"। সেই কথাটা এখানে English-এ লিখে রাখো, রিভিউতে বারবার বলে সেটা তোমার মুখে বসে যাবে।',
      ),
      h(
        'section',
        { class: 'stack tool-section', 'aria-labelledby': 'ish-new-title' },
        h('h2', { id: 'ish-new-title' }, 'নতুন লেখা'),
        h('div', { class: 'card' }, newForm.element),
      ),
      emptySlot,
      listSection,
    ),
  );

  return () => {
    stopSpeaking();
  };
}
