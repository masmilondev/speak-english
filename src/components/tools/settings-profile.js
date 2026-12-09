import { h, bnNumber } from '../../ui/dom.js';
import { textField } from './text-field.js';
import { settingsSection } from './settings-section.js';
import { saveChange } from './tools-save.js';
import { validateName } from './tools-validation.js';

const DAILY_OPTIONS = [
  { minutes: 30, about: 'পুরো lesson, সব ধাপ।' },
  { minutes: 15, about: 'ব্যস্ত দিনের জন্য ছোট lesson। কথোপকথনের রোল-প্লে তখন ঐচ্ছিক।' },
];

function nameField(ctx) {
  const field = textField({
    id: 'settings-name',
    label: 'তোমার নাম',
    hint: ['English অক্ষরে লেখো। যে লাইনগুলো তুমি বলবে, তাতে এই নামটা বসবে। ফাঁকা রাখলে বসবে ', h('span', { lang: 'en' }, 'Rahim'), '।'],
    value: ctx.store.get().settings.name,
    inputProps: { lang: 'en', autocomplete: 'given-name', autocapitalize: 'words' },
  });
  field.input.spellcheck = false;

  field.input.addEventListener('input', () => {
    const result = validateName(field.input.value);
    if (!result.ok) {
      field.setError(result.error);
      return;
    }
    if (result.value === ctx.store.get().settings.name) return;
    const saved = saveChange(ctx, (draft) => {
      draft.settings.name = result.value;
    });
    if (!saved) field.setError('নামটা সেভ হয়নি। আবার লিখে দেখো।');
  });
  return field.element;
}

function dailyChoice(ctx) {
  const current = ctx.store.get().settings.dailyMinutes;
  const radios = DAILY_OPTIONS.map(({ minutes }) =>
    h('input', { type: 'radio', name: 'settings-daily', value: String(minutes), checked: minutes === current }),
  );

  const onChange = (event) => {
    const minutes = Number(event.target.value);
    const saved = saveChange(ctx, (draft) => {
      draft.settings.dailyMinutes = minutes;
    });
    if (!saved) {
      const stored = String(ctx.store.get().settings.dailyMinutes);
      for (const radio of radios) radio.checked = radio.value === stored;
    }
  };

  return h(
    'fieldset',
    { class: 'tool-fieldset' },
    h('legend', { class: 'field__label' }, 'প্রতিদিন কত সময়'),
    DAILY_OPTIONS.map(({ minutes, about }, index) => {
      radios[index].addEventListener('change', onChange);
      return h(
        'label',
        { class: 'choice' },
        radios[index],
        h('span', { class: 'grow' }, h('span', { class: 'choice__title' }, `${bnNumber(minutes)} মিনিট`), h('span', { class: 'choice__about' }, about)),
      );
    }),
  );
}

/** Name and daily time. Every change is saved at once. */
export function profileSettings(ctx) {
  return { element: settingsSection({ id: 'profile', title: 'তুমি আর তোমার সময়' }, nameField(ctx), dailyChoice(ctx)) };
}
