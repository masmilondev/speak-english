import { bnNumber } from '../../ui/dom.js';

/** "সপ্তাহ ৪, দিন ১" or "সপ্তাহ ৪, চেকপয়েন্ট" for a course entry from `findCourseEntry`. */
export function entryPlace({ week, day, isCheckpoint }) {
  const weekText = `সপ্তাহ ${bnNumber(week.week)}`;
  return isCheckpoint ? `${weekText}, চেকপয়েন্ট` : `${weekText}, দিন ${bnNumber(day)}`;
}

/** A talk length in words: whole minutes as minutes, anything else as seconds. */
export function talkLength(seconds) {
  if (!Number.isInteger(seconds) || seconds <= 0) {
    throw new RangeError(`talkLength(): seconds must be a whole number above 0, got ${seconds}`);
  }
  return seconds % 60 === 0 ? `${bnNumber(seconds / 60)} মিনিট` : `${bnNumber(seconds)} সেকেন্ড`;
}

/** The current streak as a plain sentence. */
export function streakText(streak) {
  if (!Number.isInteger(streak) || streak < 0) {
    throw new RangeError(`streakText(): streak must be a whole number of 0 or more, got ${streak}`);
  }
  if (streak === 0) return 'আজ অনুশীলন করলে টানা দিনের হিসাব শুরু হবে।';
  return `টানা ${bnNumber(streak)} দিন ধরে অনুশীলন করছ।`;
}

/** What to tell the learner when saving progress failed. */
export function saveErrorMessage(error) {
  return error?.code === 'STORAGE_WRITE_FAILED'
    ? 'অগ্রগতি সেভ করা গেল না। ফোনের জায়গা ফাঁকা আছে কি না দেখে আবার চেষ্টা করো।'
    : 'অগ্রগতি সেভ করা গেল না। আবার চেষ্টা করো।';
}

/** The label of the button that opens a course entry. A started lesson continues where it stopped. */
export function startLabel({ isCheckpoint }, resumeStep = 0) {
  if (isCheckpoint) return 'চেকপয়েন্ট শুরু করো';
  return Number.isInteger(resumeStep) && resumeStep > 0 ? 'lesson চালিয়ে যাও' : 'lesson শুরু করো';
}
