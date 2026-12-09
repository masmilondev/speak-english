import { h, bnNumber } from '../../ui/dom.js';
import { courseMeter } from './course-meter.js';
import { streakText } from './learn-format.js';

/** The streak in days and course progress as done/total with the meter. */
export function progressSummary({ streak, stats }) {
  return h(
    'section',
    { class: 'stack stack--tight home-progress' },
    h('h2', { class: 'home-progress__title' }, 'অগ্রগতি'),
    h('p', {}, streakText(streak)),
    h('p', {}, `কোর্সের ${bnNumber(stats.done)}/${bnNumber(stats.total)} শেষ।`),
    courseMeter(stats.percent),
  );
}
