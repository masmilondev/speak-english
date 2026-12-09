/** Route table. `nav` names the bottom-navigation item that is highlighted on that screen. */
export const routes = [
  { pattern: '/', nav: 'home', load: () => import('./views/home.js') },
  { pattern: '/course', nav: 'course', load: () => import('./views/course-map.js') },
  { pattern: '/lesson/:id', nav: 'course', load: () => import('./views/lesson.js') },
  { pattern: '/checkpoint/:id', nav: 'course', load: () => import('./views/checkpoint.js') },
  { pattern: '/review', nav: 'review', load: () => import('./views/review.js') },
  { pattern: '/ish', nav: 'ish', load: () => import('./views/ish-khata.js') },
  { pattern: '/tools', nav: 'tools', load: () => import('./views/tools.js') },
  { pattern: '/toolkit', nav: 'tools', load: () => import('./views/toolkit.js') },
  { pattern: '/meeting', nav: 'tools', load: () => import('./views/meeting-prep.js') },
  { pattern: '/roleplays', nav: 'tools', load: () => import('./views/roleplays.js') },
  { pattern: '/recordings', nav: 'tools', load: () => import('./views/recordings.js') },
  { pattern: '/method', nav: 'tools', load: () => import('./views/method.js') },
  { pattern: '/settings', nav: 'tools', load: () => import('./views/settings.js') },
];
