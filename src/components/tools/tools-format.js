import { isDateKey, toDateKey } from '../../core/dates.js';

const BANGLA_LETTER = /\p{Script=Bengali}/u;
const LATIN_LETTER = /\p{Script=Latin}/u;

const dateFormat = new Intl.DateTimeFormat('bn-BD', { day: 'numeric', month: 'long', year: 'numeric' });

/** '2026-12-09' -> '৯ ডিসেম্বর, ২০২৬' */
export function formatDateKey(dateKey) {
  if (!isDateKey(dateKey)) {
    throw new RangeError(`Expected a date key like 2026-01-31, got ${JSON.stringify(dateKey)}`);
  }
  const [year, month, day] = dateKey.split('-').map(Number);
  return dateFormat.format(new Date(year, month - 1, day));
}

/** True for text written in English letters only, so it can be marked `lang="en"`. */
export function isEnglishText(text) {
  return typeof text === 'string' && LATIN_LETTER.test(text) && !BANGLA_LETTER.test(text);
}

/** The day a recording was made: its `createdOn` when that is a date key, else the day it was saved. */
export function recordingDateKey(recording) {
  if (isDateKey(recording?.createdOn)) return recording.createdOn;
  if (Number.isFinite(recording?.savedAt)) return toDateKey(new Date(recording.savedAt));
  return null;
}

/** A plain word for a speaking speed between 0.6 and 1.1. */
export function rateLabel(rate) {
  if (!Number.isFinite(rate)) {
    throw new TypeError('rateLabel(): rate must be a finite number');
  }
  if (rate < 0.8) return 'অনেক ধীরে';
  if (rate < 0.95) return 'একটু ধীরে';
  if (rate <= 1.0) return 'স্বাভাবিক';
  return 'একটু দ্রুত';
}
