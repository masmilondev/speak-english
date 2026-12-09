import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ISH_LIMITS,
  MEETING_LIMITS,
  NAME_MAX_LENGTH,
  hasLatinLetter,
  textLength,
  validateIshForm,
  validateMeetingForm,
  validateName,
} from '../src/components/tools/tools-validation.js';

test('validateIshForm trims and accepts a complete entry with an empty situation', () => {
  const result = validateIshForm({ situation: '  ', bn: ' আমি পাঠাব। ', en: " I'll send it. " });
  assert.equal(result.ok, true);
  assert.deepEqual(result.values, { situation: '', bn: 'আমি পাঠাব।', en: "I'll send it." });
  assert.deepEqual(result.errors, {});
});

test('validateIshForm requires the Bangla and the English line', () => {
  const result = validateIshForm({ bn: '', en: '   ' });
  assert.equal(result.ok, false);
  assert.deepEqual(Object.keys(result.errors).sort(), ['bn', 'en']);
  assert.match(result.errors.bn, /বাংলায়/);
});

test('validateIshForm wants Latin letters in the English line', () => {
  const result = validateIshForm({ bn: 'কথা', en: 'আমি ১২৩' });
  assert.equal(result.ok, false);
  assert.match(result.errors.en, /English অক্ষরে/);
  assert.equal(validateIshForm({ bn: 'কথা', en: '123 ok' }).ok, true);
});

test('validateIshForm enforces length limits and says the count in Bangla digits', () => {
  const result = validateIshForm({
    situation: 'ক'.repeat(ISH_LIMITS.situation + 1),
    bn: 'ক'.repeat(ISH_LIMITS.bn + 1),
    en: 'a'.repeat(ISH_LIMITS.en + 1),
  });
  assert.deepEqual(Object.keys(result.errors).sort(), ['bn', 'en', 'situation']);
  assert.match(result.errors.en, /২০০ অক্ষরের মধ্যে/);
  assert.match(result.errors.en, /২০১টা/);
  assert.equal(validateIshForm({ bn: 'ক', en: 'a'.repeat(ISH_LIMITS.en) }).ok, true);
});

test('validateIshForm treats missing or non-string input as empty', () => {
  const result = validateIshForm({ situation: 5, bn: null });
  assert.equal(result.ok, false);
  assert.equal(result.values.situation, '');
});

test('textLength counts code points and hasLatinLetter finds English letters', () => {
  assert.equal(textLength('কি'), 2);
  assert.equal(textLength('a😀'), 2);
  assert.equal(hasLatinLetter('ok'), true);
  assert.equal(hasLatinLetter('ঠিক আছে ১২'), false);
});

test('validateMeetingForm keeps filled slots in order and drops empty ones', () => {
  const result = validateMeetingForm({
    title: ' Call with Sarah ',
    points: ['', ' Price ', 'Timeline'],
    questions: ['কবে শেষ হবে?', '', ''],
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.values, { title: 'Call with Sarah', points: ['Price', 'Timeline'], questions: ['কবে শেষ হবে?'] });
});

test('validateMeetingForm needs a title, one point and one question', () => {
  const result = validateMeetingForm({ title: '', points: ['', '', ''], questions: [] });
  assert.equal(result.ok, false);
  assert.deepEqual(Object.keys(result.errors).sort(), ['point-0', 'question-0', 'title']);
});

test('validateMeetingForm reports the slot that is too long and reads only three slots', () => {
  const long = 'x'.repeat(MEETING_LIMITS.item + 1);
  const result = validateMeetingForm({
    title: 'T',
    points: ['ok', long, 'ok', long],
    questions: ['q', 'q', long],
  });
  assert.deepEqual(Object.keys(result.errors).sort(), ['point-1', 'question-2']);
  assert.equal(validateMeetingForm({ title: 'x'.repeat(MEETING_LIMITS.title + 1), points: ['a'], questions: ['b'] }).errors.title !== undefined, true);
});

test('validateName allows an empty name or English letters only', () => {
  assert.deepEqual(validateName('  '), { ok: true, value: '', error: null });
  assert.deepEqual(validateName(' Rahim Uddin '), { ok: true, value: 'Rahim Uddin', error: null });
  assert.equal(validateName("Md. O'Neil-Khan").ok, true);
  assert.equal(validateName('José').ok, true);
  const bangla = validateName('রহিম');
  assert.equal(bangla.ok, false);
  assert.match(bangla.error, /English অক্ষরে/);
  assert.equal(validateName('R2D2').ok, false);
  assert.equal(validateName('a'.repeat(NAME_MAX_LENGTH + 1)).ok, false);
  assert.equal(validateName(undefined).ok, true);
});
