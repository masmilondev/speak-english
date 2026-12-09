import { h } from '../../ui/dom.js';
import { canInstall, isStandalone, onInstallAvailabilityChange, promptInstall } from '../../core/pwa.js';
import { settingsSection } from './settings-section.js';
import { statusLine } from './status-line.js';

const en = (text) => h('span', { lang: 'en' }, text);

function manualSteps() {
  return h(
    'div',
    { class: 'stack' },
    h('p', {}, 'ফোনের ব্রাউজার থেকে নিজেই ইনস্টল করে নিতে পারো:'),
    h('h3', {}, 'Android ফোনে Chrome দিয়ে'),
    h(
      'ol',
      { class: 'tool-steps' },
      h('li', {}, 'Chrome-এ এই পাতাটা খোলো।'),
      h('li', {}, 'উপরে ডান কোণের তিন ফোঁটার মেনু চাপো।'),
      h('li', {}, en('"Install app"'), ' বা ', en('"Add to Home screen"'), ' চাপো।'),
    ),
    h('h3', {}, 'iPhone-এ Safari দিয়ে'),
    h(
      'ol',
      { class: 'tool-steps' },
      h('li', {}, 'Safari-তে এই পাতাটা খোলো।'),
      h('li', {}, 'নিচের শেয়ার বোতাম চাপো, চারকোনা বাক্স থেকে উপরে তীর আঁকা।'),
      h('li', {}, en('"Add to Home Screen"'), ' চাপো, তারপর ', en('"Add"'), '।'),
    ),
  );
}

/** Installing the app: the browser's own prompt when it is offered, otherwise the manual steps. */
export function installSettings() {
  const body = h('div', { class: 'stack' });
  const status = statusLine();

  const install = async (button) => {
    button.disabled = true;
    try {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        status.set('ইনস্টল হচ্ছে। একটু পরে হোম স্ক্রিনে বলো-এর আইকন দেখবে।');
      } else if (outcome === 'dismissed') {
        status.set('ইনস্টল করা হয়নি। পরে চাইলে নিচের নিয়মে করে নিতে পারো।');
      }
    } catch (error) {
      console.error('Install prompt failed', error);
      status.set('ইনস্টল শুরু করা গেল না। নিচের নিয়মে নিজে করে নাও।', { error: true });
    } finally {
      render();
    }
  };

  function render() {
    if (isStandalone()) {
      body.replaceChildren(h('p', {}, 'বলো তোমার ফোনে ইনস্টল করা আছে। হোম স্ক্রিনের আইকন থেকে খোলো, ইন্টারনেট ছাড়াও চলবে।'));
    } else if (canInstall()) {
      const button = h('button', { class: 'btn btn--primary', type: 'button' }, 'ফোনে ইনস্টল করো');
      button.addEventListener('click', () => install(button));
      body.replaceChildren(
        h('p', {}, 'ইনস্টল করলে বলো হোম স্ক্রিন থেকে অ্যাপের মতো খুলবে, ইন্টারনেট ছাড়াও চলবে।'),
        h('div', {}, button),
      );
    } else {
      body.replaceChildren(manualSteps());
    }
  }

  render();
  const unsubscribe = onInstallAvailabilityChange(render);

  return {
    element: settingsSection({ id: 'install', title: 'ফোনে ইনস্টল' }, body, status.element),
    cleanup: unsubscribe,
  };
}
