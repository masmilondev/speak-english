import { h } from '../../ui/dom.js';
import { confirmAction } from './confirm-action.js';
import { settingsSection } from './settings-section.js';
import { SAVE_FAILED_MESSAGE, isStorageFailure } from './tools-save.js';

const QUESTION =
  'সত্যিই সব মুছবে? শেষ করা সব lesson, টানা অনুশীলনের হিসাব, রিভিউয়ের সব কার্ড, ইশ্ খাতার সব লেখা, মিটিংয়ের সব প্রস্তুতি আর তোমার সেটিংস মুছে যাবে। এটা আর ফেরত আনা যাবে না। রেকর্ডিংগুলো থেকে যাবে।';

/** Erases all progress after an inline confirmation that names what will be lost. */
export function eraseSettings(ctx) {
  const erase = () => {
    try {
      ctx.store.reset();
    } catch (error) {
      if (!isStorageFailure(error)) throw error;
      console.error('Erasing progress failed', error);
      ctx.toast(SAVE_FAILED_MESSAGE);
      return;
    }
    ctx.toast('সব অগ্রগতি মুছে ফেলা হয়েছে।');
    ctx.navigate('/settings');
  };

  return {
    element: settingsSection(
      { id: 'erase', title: 'নতুন করে শুরু' },
      h('p', { class: 'muted' }, 'মোছার আগে একটা ব্যাকআপ নামিয়ে রাখো, তাহলে দরকার হলে ফেরত আনতে পারবে।'),
      confirmAction({
        label: 'সব অগ্রগতি মুছে ফেলো',
        question: QUESTION,
        confirmLabel: 'হ্যাঁ, সব মুছে ফেলো',
        danger: true,
        onConfirm: erase,
      }),
    ),
  };
}
