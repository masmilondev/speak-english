import { h, bnNumber } from '../../ui/dom.js';
import { textField } from './text-field.js';
import { MEETING_LIMITS, validateMeetingForm } from './tools-validation.js';

function slotFields(idPrefix, key, labelWord) {
  return Array.from({ length: MEETING_LIMITS.items }, (_unused, index) =>
    textField({ id: `${idPrefix}-${key}-${index}`, label: `${labelWord} ${bnNumber(index + 1)}` }),
  );
}

function fieldset(legend, hint, fields) {
  return h(
    'fieldset',
    { class: 'tool-fieldset' },
    h('legend', { class: 'field__label' }, legend),
    h('p', { class: 'field__hint' }, hint),
    fields.map((field) => field.element),
  );
}

/** The meeting-prep form. `onSave(values)` receives `{ title, points, questions }`, trimmed and valid. */
export function meetingForm({ idPrefix, onSave }) {
  if (typeof onSave !== 'function') {
    throw new TypeError('meetingForm(): onSave is required');
  }

  const title = textField({
    id: `${idPrefix}-title`,
    label: 'কোন মিটিং, কার সাথে',
    hint: 'যেমন: Sarah-র সাথে ওয়েবসাইট নিয়ে সাপ্তাহিক কল।',
  });
  const points = slotFields(idPrefix, 'point', 'কথা');
  const questions = slotFields(idPrefix, 'question', 'প্রশ্ন');
  const fieldsByKey = new Map([
    ['title', title],
    ...points.map((field, index) => [`point-${index}`, field]),
    ...questions.map((field, index) => [`question-${index}`, field]),
  ]);

  const form = h(
    'form',
    { class: 'tool-form', noValidate: true },
    title.element,
    fieldset('যে তিনটা কথা তুমি বলবে', 'বাংলা বা English, যেভাবে লিখতে সহজ।', points),
    fieldset('ওরা যে তিনটা প্রশ্ন করতে পারে', 'যে প্রশ্নে আটকে যাওয়ার ভয় আছে, সেগুলো আগে লেখো।', questions),
    h('div', { class: 'tool-form__actions' }, h('button', { class: 'btn btn--primary', type: 'submit' }, 'প্রস্তুতি সেভ করো')),
  );

  form.addEventListener('reset', () => {
    for (const field of fieldsByKey.values()) field.setError(null);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = validateMeetingForm({
      title: title.input.value,
      points: points.map((field) => field.input.value),
      questions: questions.map((field) => field.input.value),
    });
    let firstInvalid = null;
    for (const [key, field] of fieldsByKey) {
      const message = result.errors[key] ?? null;
      field.setError(message);
      if (message && firstInvalid === null) firstInvalid = field;
    }
    if (firstInvalid) {
      firstInvalid.input.focus();
      return;
    }
    onSave(result.values);
  });

  return { element: form, focus: () => title.input.focus() };
}
