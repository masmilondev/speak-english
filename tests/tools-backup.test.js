import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_BACKUP_BYTES,
  backupFileName,
  checkBackupFile,
  importFailureMessage,
} from '../src/components/tools/tools-backup.js';

test('backupFileName is dated and ends in .json', () => {
  assert.equal(backupFileName('2026-12-09'), 'bolo-backup-2026-12-09.json');
  assert.throws(() => backupFileName('today'), RangeError);
});

test('checkBackupFile accepts a normal file and explains the rest', () => {
  assert.equal(checkBackupFile({ size: 2048 }), null);
  assert.match(checkBackupFile(null), /বাছা হয়নি/);
  assert.match(checkBackupFile({ size: 0 }), /খালি/);
  assert.match(checkBackupFile({ size: MAX_BACKUP_BYTES + 1 }), /অনেক বড়/);
});

test('importFailureMessage names the problem for each failure', () => {
  assert.match(importFailureMessage({ code: 'IMPORT_INVALID' }), /ব্যাকআপ না/);
  assert.match(importFailureMessage({ code: 'STORAGE_WRITE_FAILED' }), /জায়গা/);
  assert.match(importFailureMessage(new Error('read failed')), /পড়া গেল না/);
  assert.match(importFailureMessage(undefined), /পড়া গেল না/);
});
