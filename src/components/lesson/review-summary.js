import { h, bnNumber } from '../../ui/dom.js';
import { nextActions } from './next-actions.js';

export const GRADE_LABELS = Object.freeze({ again: 'পারিনি', hard: 'কষ্ট হলো', easy: 'সহজে পেরেছি' });

const SUMMARY_ORDER = ['easy', 'hard', 'again'];

/**
 * The end of a review session: how many lines, how each went, what comes back when, and what next.
 * `tally` counts grades by key; `stillDue` is how many cards are due after this session.
 */
export function reviewSummary(ctx, { tally, stillDue, next, onMore }) {
  const reviewed = SUMMARY_ORDER.reduce((sum, key) => sum + tally[key], 0);
  const heading = h('h2', { tabIndex: -1 }, 'আজকের রিভিউ শেষ');
  const element = h(
    'section',
    { class: 'stack' },
    heading,
    h('p', {}, `${bnNumber(reviewed)}টা লাইন রিভিউ করলে।`),
    h(
      'ul',
      { class: 'ruled-list review-tally' },
      SUMMARY_ORDER.map((key) =>
        h(
          'li',
          { class: 'ruled-list__row' },
          h('span', { class: 'grow' }, GRADE_LABELS[key]),
          h('span', { class: 'review-tally__count' }, bnNumber(tally[key])),
        ),
      ),
    ),
    h('p', { class: 'muted' }, 'যেগুলো পারোনি, সেগুলো কাল আবার আসবে। বাকিগুলো আসবে কয়েক দিন পরে।'),
    stillDue > 0 &&
      h(
        'div',
        { class: 'stack' },
        h('p', {}, `আরও ${bnNumber(stillDue)}টা লাইন রিভিউর অপেক্ষায় আছে।`),
        h('button', { class: 'btn btn--quiet', type: 'button', onClick: onMore }, 'আরও রিভিউ করো'),
      ),
    nextActions(ctx, { next }),
  );
  return { element, focus: () => heading.focus() };
}
