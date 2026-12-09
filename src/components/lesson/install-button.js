import { h } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';
import { canInstall, onInstallAvailabilityChange, promptInstall } from '../../core/pwa.js';

/** A quiet button that offers to install the app, shown only while the browser allows it. */
export function installButton(ctx) {
  const button = h(
    'button',
    { class: 'btn btn--quiet install-btn', type: 'button', hidden: !canInstall() },
    icon('download', { size: 20 }),
    'অ্যাপটা ফোনে বসাও',
  );
  button.addEventListener('click', async () => {
    try {
      const outcome = await promptInstall();
      if (outcome === 'accepted') ctx.toast('অ্যাপ বসানো হচ্ছে। হোম স্ক্রিনে "বলো" খুঁজে পাবে।');
    } catch (error) {
      console.error('The install prompt failed', error);
      ctx.toast('অ্যাপ বসানো গেল না। ব্রাউজারের মেনু থেকে "Add to Home screen" চাপো।');
    }
  });
  const unsubscribe = onInstallAvailabilityChange((available) => {
    button.hidden = !available;
  });
  return { element: button, destroy: unsubscribe };
}
