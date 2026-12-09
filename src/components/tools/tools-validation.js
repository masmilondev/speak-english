import { bnNumber } from '../../ui/dom.js';

export const ISH_LIMITS = Object.freeze({ situation: 120, bn: 300, en: 200 });
export const MEETING_LIMITS = Object.freeze({ title: 120, item: 200, items: 3 });
export const NAME_MAX_LENGTH = 40;

const LATIN_LETTER = /\p{Script=Latin}/u;
const NAME_PATTERN = /^\p{Script=Latin}[\p{Script=Latin} .'-]*$/u;

/** Length in code points, so a Bangla letter with a vowel sign counts the way it is typed. */
export function textLength(text) {
  return [...text].length;
}

export function hasLatinLetter(text) {
  return LATIN_LETTER.test(text);
}

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function tooLongMessage(limit, length) {
  return `বেশি লম্বা হয়েছে। ${bnNumber(limit)} অক্ষরের মধ্যে রাখো, এখন ${bnNumber(length)}টা।`;
}

function lengthError(text, limit) {
  const length = textLength(text);
  return length > limit ? tooLongMessage(limit, length) : null;
}

function result(values, errors) {
  return { ok: Object.keys(errors).length === 0, values, errors };
}

/** Checks the ইশ্ খাতা form. `errors` maps a field name to a Bangla message. */
export function validateIshForm(raw = {}) {
  const values = { situation: clean(raw.situation), bn: clean(raw.bn), en: clean(raw.en) };
  const errors = {};

  const situationError = lengthError(values.situation, ISH_LIMITS.situation);
  if (situationError) errors.situation = situationError;

  if (values.bn === '') {
    errors.bn = 'তখন কী বলতে চেয়েছিলে, সেটা বাংলায় লেখো।';
  } else {
    const bnError = lengthError(values.bn, ISH_LIMITS.bn);
    if (bnError) errors.bn = bnError;
  }

  if (values.en === '') {
    errors.en = 'English লাইনটা লেখো। না জানলে নিচের প্রম্পট কপি করে AI-কে জিজ্ঞেস করো।';
  } else if (!hasLatinLetter(values.en)) {
    errors.en = 'লাইনটা English অক্ষরে লেখো, যেমন: I\'ll send it by Friday.';
  } else {
    const enError = lengthError(values.en, ISH_LIMITS.en);
    if (enError) errors.en = enError;
  }

  return result(values, errors);
}

function cleanList(list) {
  const items = Array.isArray(list) ? list : [];
  return Array.from({ length: MEETING_LIMITS.items }, (_unused, index) => clean(items[index]));
}

function checkListLengths(items, keyPrefix, errors) {
  items.forEach((item, index) => {
    const error = lengthError(item, MEETING_LIMITS.item);
    if (error) errors[`${keyPrefix}-${index}`] = error;
  });
}

/**
 * Checks the meeting-prep form. Points and questions are read as three slots each; empty slots are
 * dropped from `values`. Error keys are `title`, `point-0`..`point-2` and `question-0`..`question-2`.
 */
export function validateMeetingForm(raw = {}) {
  const title = clean(raw.title);
  const pointSlots = cleanList(raw.points);
  const questionSlots = cleanList(raw.questions);
  const errors = {};

  if (title === '') {
    errors.title = 'কোন মিটিং, কার সাথে, এক লাইনে লেখো।';
  } else {
    const titleError = lengthError(title, MEETING_LIMITS.title);
    if (titleError) errors.title = titleError;
  }

  checkListLengths(pointSlots, 'point', errors);
  checkListLengths(questionSlots, 'question', errors);

  const points = pointSlots.filter((item) => item !== '');
  const questions = questionSlots.filter((item) => item !== '');
  if (points.length === 0) errors['point-0'] = 'অন্তত একটা কথা লেখো যা তুমি বলবে।';
  if (questions.length === 0) errors['question-0'] = 'অন্তত একটা প্রশ্ন লেখো যা ওরা করতে পারে।';

  return result({ title, points, questions }, errors);
}

/** The learner's name goes into English lines, so it must be written in English letters. Empty is allowed. */
export function validateName(raw) {
  const value = clean(raw);
  if (value === '') return { ok: true, value, error: null };
  if (textLength(value) > NAME_MAX_LENGTH) {
    return { ok: false, value, error: `নামটা ${bnNumber(NAME_MAX_LENGTH)} অক্ষরের মধ্যে রাখো।` };
  }
  if (!NAME_PATTERN.test(value)) {
    return { ok: false, value, error: 'নামটা English অক্ষরে লেখো, যেমন Rahim। অনুশীলনের English লাইনে এই নামটাই বসবে।' };
  }
  return { ok: true, value, error: null };
}
