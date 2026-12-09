import { assertDateKey } from '../../core/dates.js';

// A real backup holds a few hundred kilobytes at most; anything far larger is the wrong file.
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

export function backupFileName(dateKey) {
  assertDateKey(dateKey);
  return `bolo-backup-${dateKey}.json`;
}

/** Returns a Bangla message when the chosen file cannot be a backup, otherwise null. */
export function checkBackupFile(file) {
  if (!file || typeof file.size !== 'number') return 'কোনো ফাইল বাছা হয়নি। আবার বেছে নাও।';
  if (file.size === 0) return 'ফাইলটা খালি। ব্যাকআপের .json ফাইলটা বেছে নাও।';
  if (file.size > MAX_BACKUP_BYTES) return 'ফাইলটা অনেক বড়, এটা বলো-এর ব্যাকআপ না। ব্যাকআপের .json ফাইলটা বেছে নাও।';
  return null;
}

/** What went wrong while bringing back a backup, in plain words with the next step. */
export function importFailureMessage(error) {
  switch (error?.code) {
    case 'IMPORT_INVALID':
      return 'এই ফাইলটা বলো-এর ব্যাকআপ না। "ব্যাকআপ ফাইল নামাও" দিয়ে বানানো .json ফাইলটা বেছে নাও।';
    case 'STORAGE_WRITE_FAILED':
      return 'ব্যাকআপটা এই ফোনে রাখা গেল না। ফোনের জায়গা ফাঁকা আছে কি না দেখে আবার চেষ্টা করো।';
    default:
      return 'ফাইলটা পড়া গেল না। আবার বেছে দেখো।';
  }
}
