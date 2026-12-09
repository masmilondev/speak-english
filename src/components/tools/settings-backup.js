import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { toDateKey } from '../../core/dates.js';
import { settingsSection } from './settings-section.js';
import { statusLine } from './status-line.js';
import { backupFileName, checkBackupFile, importFailureMessage } from './tools-backup.js';

// The download starts from the object URL asynchronously, so it is revoked a little later.
const REVOKE_DELAY_MS = 10000;

/** Saves the whole state to a dated .json file and brings it back from one. */
export function backupSettings(ctx) {
  const status = statusLine();
  const pendingUrls = new Map();

  const revoke = (url) => {
    clearTimeout(pendingUrls.get(url));
    pendingUrls.delete(url);
    URL.revokeObjectURL(url);
  };

  const exportBackup = () => {
    const fileName = backupFileName(toDateKey());
    let url;
    try {
      url = URL.createObjectURL(new Blob([ctx.store.exportJson()], { type: 'application/json' }));
    } catch (error) {
      console.error('Building the backup failed', error);
      status.set('ব্যাকআপ ফাইল বানানো গেল না। আবার চেষ্টা করো।', { error: true });
      return;
    }
    pendingUrls.set(
      url,
      setTimeout(() => revoke(url), REVOKE_DELAY_MS),
    );
    const link = h('a', { href: url, download: fileName, hidden: true });
    document.body.append(link);
    link.click();
    link.remove();
    status.set('ব্যাকআপ ফাইলটা নামানো হচ্ছে। ফাইলটা Google Drive বা অন্য কোথাও নিরাপদে রেখে দাও।');
  };

  const fileInput = h('input', { type: 'file', accept: '.json,application/json', hidden: true });

  const importBackup = async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    const problem = checkBackupFile(file);
    if (problem) {
      status.set(problem, { error: true });
      return;
    }
    try {
      ctx.store.importJson(await file.text());
    } catch (error) {
      if (error?.code !== 'IMPORT_INVALID') console.error('Importing the backup failed', error);
      status.set(importFailureMessage(error), { error: true });
      return;
    }
    ctx.toast('ব্যাকআপ থেকে সব ফেরত এসেছে।');
    ctx.navigate('/settings');
  };

  fileInput.addEventListener('change', importBackup);

  const exportButton = h(
    'button',
    { class: 'btn btn--quiet', type: 'button', onClick: exportBackup },
    icon('download', { size: 20 }),
    'ব্যাকআপ ফাইল নামাও',
  );
  const importButton = h(
    'button',
    { class: 'btn btn--quiet', type: 'button', onClick: () => fileInput.click() },
    icon('upload', { size: 20 }),
    'ব্যাকআপ থেকে ফেরত আনো',
  );

  return {
    element: settingsSection(
      { id: 'backup', title: 'ব্যাকআপ' },
      h(
        'p',
        {},
        'ব্যাকআপ ফাইলে থাকে তোমার অগ্রগতি, রিভিউয়ের কার্ড, ইশ্ খাতা, মিটিংয়ের প্রস্তুতি আর সেটিংস। রেকর্ডিং থাকে না। নতুন ফোনে এই ফাইল দিয়ে সব ফেরত আনা যায়।',
      ),
      h('div', { class: 'tool-form__actions' }, exportButton),
      h('div', { class: 'tool-form__actions' }, importButton, fileInput),
      h('p', { class: 'small muted' }, 'ফেরত আনলে এই ফোনের এখনকার অগ্রগতির জায়গায় ব্যাকআপের অগ্রগতি বসবে।'),
      status.element,
    ),
    cleanup() {
      for (const url of [...pendingUrls.keys()]) revoke(url);
    },
  };
}
