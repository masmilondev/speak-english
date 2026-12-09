import { h } from '../../ui/dom.js';
import { applyUpdate, checkForUpdate } from '../../core/pwa.js';
import { settingsSection } from './settings-section.js';
import { statusLine } from './status-line.js';

const STATUS_MESSAGES = {
  current: 'তোমার কাছে সবচেয়ে নতুন lesson-গুলোই আছে।',
  ready: 'নতুন lesson নামানো হয়ে গেছে। খুললেই দেখতে পাবে।',
  unavailable: 'এখন খোঁজা গেল না। অ্যাপটা একবার বন্ধ করে, ইন্টারনেট চালু রেখে আবার খোলো।',
};
const CHECK_FAILED_MESSAGE = 'নতুন lesson খোঁজা গেল না। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করো।';

/** "Look for new lessons" and, when a new version is ready, a button to open it. */
export function updateSettings() {
  let active = true;
  const status = statusLine();
  const checkButton = h('button', { class: 'btn btn--quiet', type: 'button' }, 'নতুন lesson খোঁজো');
  const openButton = h('button', { class: 'btn btn--primary', type: 'button', hidden: true }, 'নতুন সংস্করণ খোলো');

  checkButton.addEventListener('click', async () => {
    checkButton.disabled = true;
    openButton.hidden = true;
    status.set('খোঁজা হচ্ছে… নতুন কিছু থাকলে নামাতে একটু সময় লাগতে পারে।');
    try {
      const result = await checkForUpdate();
      if (!active) return;
      const message = STATUS_MESSAGES[result?.status];
      if (!message) throw new Error(`Unknown update status ${JSON.stringify(result?.status)}`);
      status.set(message, { error: result.status === 'unavailable' });
      openButton.hidden = result.status !== 'ready';
    } catch (error) {
      console.error('Update check failed', error);
      if (active) status.set(CHECK_FAILED_MESSAGE, { error: true });
    } finally {
      checkButton.disabled = false;
    }
  });

  openButton.addEventListener('click', async () => {
    openButton.disabled = true;
    try {
      await applyUpdate();
    } catch (error) {
      console.error('Applying the update failed', error);
      if (active) status.set('নতুন সংস্করণ খোলা গেল না। অ্যাপ বন্ধ করে আবার খোলো।', { error: true });
    } finally {
      openButton.disabled = false;
    }
  });

  return {
    element: settingsSection(
      { id: 'update', title: 'নতুন lesson' },
      h('p', { class: 'muted' }, 'ইন্টারনেট থাকলে অ্যাপ খোলার সময় নিজে থেকেই নতুন lesson খোঁজে। এখনই দেখতে চাইলে চাপো।'),
      h('div', { class: 'tool-form__actions' }, checkButton, openButton),
      status.element,
    ),
    cleanup() {
      active = false;
    },
  };
}
