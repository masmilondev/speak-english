import { h } from '../ui/dom.js';

const MESSAGES_BY_CODE = {
  CONTENT_LOAD_FAILED: 'Lesson-এর ফাইল আনা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করো।',
  NOT_FOUND: 'এই lesson-টা খুঁজে পাওয়া যায়নি। কোর্সের তালিকা থেকে আবার বেছে নাও।',
  STORAGE_WRITE_FAILED: 'তোমার অগ্রগতি সেভ করা যায়নি। ফোনের জায়গা ফাঁকা আছে কি না দেখো।',
  STORAGE_UNAVAILABLE: 'এই ব্রাউজারে অগ্রগতি সেভ করার সুবিধা বন্ধ আছে। Incognito মোড থেকে বের হয়ে আবার খোলো।',
};

const FALLBACK_MESSAGE = 'পাতাটা খুলতে গিয়ে একটা সমস্যা হয়েছে।';

/** Explains a failed screen in plain words and offers a retry. */
export function errorState(error, { onRetry } = {}) {
  const message = MESSAGES_BY_CODE[error?.code] ?? FALLBACK_MESSAGE;
  return h(
    'section',
    { class: 'empty empty--error', role: 'alert' },
    h('h1', { tabIndex: -1 }, 'পাতাটা খোলা যায়নি'),
    h('p', {}, message),
    typeof onRetry === 'function' &&
      h('button', { class: 'btn btn--primary', type: 'button', onClick: onRetry }, 'আবার চেষ্টা করো'),
    h('a', { class: 'btn btn--quiet', href: '#/' }, 'শুরুর পাতায় যাও'),
  );
}
