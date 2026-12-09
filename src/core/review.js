import { addDays, assertDateKey, daysBetween } from './dates.js';
import { platformError } from './platform-error.js';

export const INTERVALS = Object.freeze([1, 2, 4, 8, 16]);

const FIRST_BOX = 1;
const LAST_BOX = INTERVALS.length;
const DEFAULT_DUE_LIMIT = 20;

function requireCardId(cardId) {
  if (typeof cardId !== 'string' || cardId === '') {
    throw new TypeError(`Expected a card id, got ${JSON.stringify(cardId)}`);
  }
}

function intervalForBox(box) {
  return INTERVALS[box - 1];
}

function nextBox(box, grade) {
  switch (grade) {
    case 'again':
      return FIRST_BOX;
    case 'hard':
      return box;
    case 'easy':
      return Math.min(box + 1, LAST_BOX);
    default:
      throw platformError('UNKNOWN_GRADE', `Unknown grade ${JSON.stringify(grade)}; use again, hard or easy`);
  }
}

function dueEntries(state, today) {
  assertDateKey(today);
  return Object.entries(state.cards).filter(([, card]) => daysBetween(card.due, today) >= 0);
}

export function lessonCardIds(lesson) {
  if (typeof lesson?.id !== 'string' || lesson.id === '' || !Array.isArray(lesson.chunks)) {
    throw new TypeError('lessonCardIds expects a lesson with an id and a chunks list');
  }
  return lesson.chunks.map((_chunk, index) => `${lesson.id}:c${index}`);
}

export function ishCardId(entryId) {
  if (typeof entryId !== 'string' || entryId === '') {
    throw new TypeError(`Expected an ish entry id, got ${JSON.stringify(entryId)}`);
  }
  return `ish:${entryId}`;
}

export function addCards(draft, cardIds, today) {
  if (!Array.isArray(cardIds)) {
    throw new TypeError('addCards expects a list of card ids');
  }
  cardIds.forEach(requireCardId);
  const due = addDays(today, INTERVALS[0]);
  for (const cardId of cardIds) {
    if (!Object.hasOwn(draft.cards, cardId)) {
      draft.cards[cardId] = { box: FIRST_BOX, due, reviews: 0 };
    }
  }
}

export function removeCard(draft, cardId) {
  requireCardId(cardId);
  delete draft.cards[cardId];
}

export function gradeCard(draft, cardId, grade, today) {
  requireCardId(cardId);
  assertDateKey(today);
  if (!Object.hasOwn(draft.cards, cardId)) {
    throw platformError('CARD_NOT_FOUND', `No review card with id ${cardId}`);
  }
  const card = draft.cards[cardId];
  const box = nextBox(card.box, grade);
  draft.cards[cardId] = { box, due: addDays(today, intervalForBox(box)), reviews: card.reviews + 1 };
}

// Array.prototype.sort is stable, so cards due on the same day keep the order they were added in.
export function dueCardIds(state, today, limit = DEFAULT_DUE_LIMIT) {
  if (!Number.isInteger(limit) || limit < 0) {
    throw new RangeError(`dueCardIds expects a whole number limit of 0 or more, got ${JSON.stringify(limit)}`);
  }
  return dueEntries(state, today)
    .sort(([, first], [, second]) => daysBetween(second.due, first.due))
    .slice(0, limit)
    .map(([cardId]) => cardId);
}

export function countDue(state, today) {
  return dueEntries(state, today).length;
}
