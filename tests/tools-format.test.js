import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDateKey, isEnglishText, rateLabel, recordingDateKey } from '../src/components/tools/tools-format.js';

test('formatDateKey writes the day, month and year in Bangla', () => {
  const text = formatDateKey('2026-12-09');
  assert.match(text, /৯/);
  assert.match(text, /ডিসেম্বর/);
  assert.match(text, /২০২৬/);
  assert.throws(() => formatDateKey('2026-02-30'), RangeError);
  assert.throws(() => formatDateKey(undefined), RangeError);
});

test('isEnglishText is true only for Latin text without Bangla letters', () => {
  assert.equal(isEnglishText('Can you hear me?'), true);
  assert.equal(isEnglishText('দাম নিয়ে কথা'), false);
  assert.equal(isEnglishText('SEO নিয়ে কথা'), false);
  assert.equal(isEnglishText('123'), false);
  assert.equal(isEnglishText(null), false);
});

test('recordingDateKey prefers createdOn and falls back to savedAt', () => {
  assert.equal(recordingDateKey({ createdOn: '2026-12-01', savedAt: 0 }), '2026-12-01');
  const savedAt = new Date(2026, 10, 5, 12).getTime();
  assert.equal(recordingDateKey({ createdOn: 'yesterday', savedAt }), '2026-11-05');
  assert.equal(recordingDateKey({}), null);
});

test('rateLabel names the speed band', () => {
  assert.equal(rateLabel(0.6), 'অনেক ধীরে');
  assert.equal(rateLabel(0.9), 'একটু ধীরে');
  assert.equal(rateLabel(0.95), 'স্বাভাবিক');
  assert.equal(rateLabel(1), 'স্বাভাবিক');
  assert.equal(rateLabel(1.1), 'একটু দ্রুত');
  assert.throws(() => rateLabel(Number.NaN), TypeError);
});
