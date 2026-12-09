import { h } from '../../ui/dom.js';
import { copyButton } from '../copy-button.js';
import { textField } from './text-field.js';
import { buildIshPrompt } from './tools-prompts.js';
import { validateIshForm } from './tools-validation.js';

const FIELD_ORDER = ['situation', 'bn', 'en'];

function buildFields(idPrefix, initial) {
  return {
    situation: textField({
      id: `${idPrefix}-situation`,
      label: 'কোথায়, কার সাথে (না লিখলেও চলবে)',
      hint: 'যেমন: ক্লায়েন্টের সাথে কলে দাম নিয়ে কথা।',
      value: initial.situation ?? '',
    }),
    bn: textField({
      id: `${idPrefix}-bn`,
      label: 'তখন কী বলতে চেয়েছিলে',
      hint: 'বাংলায় লেখো, যেভাবে মাথায় এসেছিল।',
      value: initial.bn ?? '',
      multiline: true,
    }),
    en: textField({
      id: `${idPrefix}-en`,
      label: 'English-এ যেভাবে বলা যায়',
      hint: 'ছোট আর সহজ, এক বা দুইটা বাক্য।',
      value: initial.en ?? '',
      multiline: true,
      inputProps: { lang: 'en', autocapitalize: 'sentences' },
    }),
  };
}

/**
 * The ইশ্ খাতা form, for a new entry or for changing one. `onSave(values)` receives trimmed,
 * valid values. `onCancel`, when given, adds a cancel button.
 */
export function ishForm(ctx, { idPrefix, initial = {}, saveLabel, onSave, onCancel }) {
  if (typeof onSave !== 'function') {
    throw new TypeError('ishForm(): onSave is required');
  }
  const fields = buildFields(idPrefix, initial);

  const promptText = () => {
    const bn = fields.bn.input.value.trim();
    if (bn === '') {
      fields.bn.setError('প্রম্পট বানাতে আগে বাংলায় লেখো, তখন কী বলতে চেয়েছিলে।');
      fields.bn.input.focus();
      return '';
    }
    return buildIshPrompt({ bn, situation: fields.situation.input.value });
  };

  const promptHelp = h(
    'div',
    { class: 'tool-prompt' },
    h(
      'p',
      { class: 'small muted' },
      'English মাথায় না এলে: প্রম্পটটা কপি করো, যেকোনো AI অ্যাপে পেস্ট করো, যে উত্তর আসে সেটা এখানে এনে লেখো।',
    ),
    copyButton(ctx, {
      getText: promptText,
      label: 'প্রম্পট কপি করো',
      copiedMessage: 'প্রম্পট কপি হয়েছে। এবার AI অ্যাপে পেস্ট করো।',
    }),
  );

  const form = h(
    'form',
    { class: 'tool-form', noValidate: true },
    fields.situation.element,
    fields.bn.element,
    fields.en.element,
    promptHelp,
    h(
      'div',
      { class: 'tool-form__actions' },
      h('button', { class: 'btn btn--primary', type: 'submit' }, saveLabel),
      typeof onCancel === 'function' &&
        h('button', { class: 'btn btn--quiet', type: 'button', onClick: onCancel }, 'বাদ দাও'),
    ),
  );

  form.addEventListener('reset', () => {
    for (const name of FIELD_ORDER) fields[name].setError(null);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = validateIshForm({
      situation: fields.situation.input.value,
      bn: fields.bn.input.value,
      en: fields.en.input.value,
    });
    for (const name of FIELD_ORDER) fields[name].setError(result.errors[name] ?? null);
    if (!result.ok) {
      fields[FIELD_ORDER.find((name) => result.errors[name])].input.focus();
      return;
    }
    onSave(result.values);
  });

  return { element: form, focus: () => fields.situation.input.focus() };
}
