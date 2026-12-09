import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entryPlace, talkLength, startLabel, streakText, saveErrorMessage } from '../src/components/lesson/learn-format.js';

test('entryPlace names the week and day in Bangla digits', () => {
  assert.equal(entryPlace({ week: { week: 4 }, day: 1, isCheckpoint: false }), 'সপ্তাহ ৪, দিন ১');
  assert.equal(entryPlace({ week: { week: 12 }, day: null, isCheckpoint: true }), 'সপ্তাহ ১২, চেকপয়েন্ট');
});

test('talkLength uses minutes for whole minutes and seconds otherwise', () => {
  assert.equal(talkLength(60), '১ মিনিট');
  assert.equal(talkLength(600), '১০ মিনিট');
  assert.equal(talkLength(90), '৯০ সেকেন্ড');
  assert.throws(() => talkLength(0), RangeError);
  assert.throws(() => talkLength(12.5), RangeError);
});

test('streakText counts days and has a sentence for no streak', () => {
  assert.equal(streakText(0), 'আজ অনুশীলন করলে টানা দিনের হিসাব শুরু হবে।');
  assert.equal(streakText(3), 'টানা ৩ দিন ধরে অনুশীলন করছ।');
  assert.throws(() => streakText(-1), RangeError);
  assert.throws(() => streakText(undefined), RangeError);
});

test('saveErrorMessage points at storage space only for a failed write', () => {
  const full = Object.assign(new Error('quota'), { code: 'STORAGE_WRITE_FAILED' });
  assert.match(saveErrorMessage(full), /জায়গা/);
  assert.doesNotMatch(saveErrorMessage(new Error('other')), /জায়গা/);
  assert.equal(typeof saveErrorMessage(undefined), 'string');
});

test('startLabel says start, continue or checkpoint', () => {
  assert.equal(startLabel({ isCheckpoint: false }), 'lesson শুরু করো');
  assert.equal(startLabel({ isCheckpoint: false }, 0), 'lesson শুরু করো');
  assert.equal(startLabel({ isCheckpoint: false }, 3), 'lesson চালিয়ে যাও');
  assert.equal(startLabel({ isCheckpoint: true }, 3), 'চেকপয়েন্ট শুরু করো');
});
