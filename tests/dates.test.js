// Runs in a zone with daylight saving so the day arithmetic is checked across clock changes.
process.env.TZ = 'America/New_York';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDateKey, addDays, daysBetween, isDateKey } from '../src/core/dates.js';

test('toDateKey formats local calendar date with zero padding', () => {
  assert.equal(toDateKey(new Date(2026, 0, 5, 9, 30)), '2026-01-05');
  assert.equal(toDateKey(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
});

test('toDateKey uses local time, not UTC', () => {
  const lateEvening = new Date(2026, 5, 10, 23, 30);
  assert.equal(toDateKey(lateEvening), '2026-06-10');
});

test('toDateKey on the days the clocks change', () => {
  assert.equal(toDateKey(new Date(2026, 2, 8, 0, 30)), '2026-03-08');
  assert.equal(toDateKey(new Date(2026, 2, 8, 23, 30)), '2026-03-08');
  assert.equal(toDateKey(new Date(2026, 10, 1, 23, 30)), '2026-11-01');
});

test('toDateKey defaults to now', () => {
  assert.match(toDateKey(), /^\d{4}-\d{2}-\d{2}$/);
});

test('toDateKey rejects invalid dates', () => {
  assert.throws(() => toDateKey(new Date('nope')), TypeError);
  assert.throws(() => toDateKey('2026-01-01'), TypeError);
});

test('addDays moves across month and year boundaries', () => {
  assert.equal(addDays('2026-01-31', 1), '2026-02-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2027-01-01', -1), '2026-12-31');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-03-15', 0), '2026-03-15');
  assert.equal(addDays('2026-01-01', 365), '2027-01-01');
});

test('addDays is unaffected by daylight saving changes', () => {
  assert.equal(addDays('2026-03-07', 1), '2026-03-08');
  assert.equal(addDays('2026-03-08', 1), '2026-03-09');
  assert.equal(addDays('2026-10-31', 1), '2026-11-01');
  assert.equal(addDays('2026-11-01', 1), '2026-11-02');
  assert.equal(addDays('2026-03-01', 16), '2026-03-17');
});

test('addDays validates its inputs', () => {
  assert.throws(() => addDays('2026-02-30', 1), RangeError);
  assert.throws(() => addDays('2026-1-01', 1), RangeError);
  assert.throws(() => addDays('2026-01-01', 1.5), TypeError);
  assert.throws(() => addDays('2026-01-01', '1'), TypeError);
});

test('daysBetween returns to minus from in whole days', () => {
  assert.equal(daysBetween('2026-01-01', '2026-01-02'), 1);
  assert.equal(daysBetween('2026-01-02', '2026-01-01'), -1);
  assert.equal(daysBetween('2026-05-05', '2026-05-05'), 0);
  assert.equal(daysBetween('2026-12-30', '2027-01-02'), 3);
  assert.equal(daysBetween('2028-02-28', '2028-03-01'), 2);
});

test('daysBetween is unaffected by daylight saving changes', () => {
  assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2);
  assert.equal(daysBetween('2026-10-31', '2026-11-02'), 2);
  assert.equal(daysBetween('2026-01-01', '2026-12-31'), 364);
});

test('daysBetween validates its inputs', () => {
  assert.throws(() => daysBetween('2026-13-01', '2026-01-01'), RangeError);
  assert.throws(() => daysBetween('2026-01-01', null), RangeError);
});

test('isDateKey accepts only real calendar dates', () => {
  assert.equal(isDateKey('2026-02-28'), true);
  assert.equal(isDateKey('2028-02-29'), true);
  assert.equal(isDateKey('2026-02-29'), false);
  assert.equal(isDateKey('2026-00-10'), false);
  assert.equal(isDateKey('2026-1-1'), false);
  assert.equal(isDateKey(20260101), false);
  assert.equal(isDateKey(undefined), false);
});
