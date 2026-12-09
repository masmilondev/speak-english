import { createStore } from './core/store.js';
import { createContentApi } from './core/content.js';
import { countDue } from './core/review.js';
import { toDateKey } from './core/dates.js';
import {
  applyUpdate,
  isStandalone,
  registerServiceWorker,
  requestPersistentStorage,
  startInstallTracking,
} from './core/pwa.js';
import { createRouter } from './router.js';
import { routes } from './routes.js';
import { mountNav } from './components/app-nav.js';
import { createToaster } from './components/toast.js';
import { errorState } from './components/error-state.js';

function requireElement(id) {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`index.html is missing #${id}`);
  }
  return element;
}

function showFatalError(outlet, error) {
  console.error('Bolo could not start', error);
  outlet.replaceChildren(errorState(error, { onRetry: () => window.location.reload() }));
}

function startServiceWorker(toast) {
  registerServiceWorker({
    onUpdateReady: () => {
      toast('নতুন lesson বা আপডেট এসে গেছে।', {
        actionLabel: 'নতুন সংস্করণ খোলো',
        onAction: () => {
          applyUpdate().catch((error) => {
            console.error('Applying the update failed', error);
            toast('আপডেট বসানো গেল না। অ্যাপ বন্ধ করে আবার খোলো।');
          });
        },
      });
    },
  }).catch((error) => {
    console.error('Service worker registration failed', error);
  });

  if (isStandalone()) {
    requestPersistentStorage().catch((error) => {
      console.error('Persistent storage request failed', error);
    });
  }
}

function boot() {
  startInstallTracking();
  const outlet = requireElement('main');
  const toast = createToaster(requireElement('toasts'));
  const nav = mountNav(requireElement('nav'));

  let store;
  try {
    store = createStore();
  } catch (error) {
    showFatalError(outlet, error);
    return;
  }

  const refreshReviewBadge = (state) => nav.setBadge('review', countDue(state, toDateKey()));
  refreshReviewBadge(store.get());
  store.subscribe(refreshReviewBadge);

  window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled error', event.reason);
    toast('একটা সমস্যা হয়েছে। আবার চেষ্টা করো।');
  });

  const router = createRouter({
    routes,
    outlet,
    baseContext: { store, content: createContentApi(), toast },
    onRouteChange: (route) => nav.setActive(route.nav),
    renderError: errorState,
  });
  router.start();

  startServiceWorker(toast);
}

boot();
