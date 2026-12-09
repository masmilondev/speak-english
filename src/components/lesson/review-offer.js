import { h, bnNumber } from '../../ui/dom.js';
import { icon } from '../../ui/icons.js';

/** Says how many review cards are due and offers to start the review. */
export function reviewOffer({ dueCount }) {
  if (!Number.isInteger(dueCount) || dueCount <= 0) throw new RangeError('reviewOffer(): dueCount must be above 0');
  return h(
    'div',
    { class: 'card stack' },
    h('p', { class: 'home-due' }, `রিভিউর জন্য ${bnNumber(dueCount)}টা লাইন অপেক্ষা করছে।`),
    h('p', { class: 'muted' }, 'আগে এগুলো সেরে নাও। পুরোনো লাইন মুখে থাকলে নতুনগুলো সহজে বসে।'),
    h('a', { class: 'btn btn--primary btn--block', href: '#/review' }, icon('review', { size: 20 }), 'রিভিউ শুরু করো'),
  );
}
