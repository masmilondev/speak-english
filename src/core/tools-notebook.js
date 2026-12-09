import { assertDateKey } from './dates.js';
import { recordActivity } from './progress.js';
import { addCards, ishCardId, removeCard } from './review.js';

function requireId(id) {
  if (typeof id !== 'string' || id === '') {
    throw new TypeError(`Expected a non-empty id, got ${JSON.stringify(id)}`);
  }
}

function requireText(value, name) {
  if (typeof value !== 'string') {
    throw new TypeError(`${name} must be a string`);
  }
}

function requireTextList(list, name) {
  if (!Array.isArray(list) || list.some((item) => typeof item !== 'string')) {
    throw new TypeError(`${name} must be a list of strings`);
  }
}

function findIndexById(list, id, kind) {
  requireId(id);
  const index = list.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new RangeError(`No ${kind} with id ${JSON.stringify(id)}`);
  }
  return index;
}

function requireIshFields({ situation, bn, en }) {
  requireText(situation, 'situation');
  requireText(bn, 'bn');
  requireText(en, 'en');
}

/** Lists are stored oldest first, so the newest entry is the last one. */
export function newestFirst(list) {
  return [...list].reverse();
}

/** Adds a ইশ্ খাতা entry, its review card (due tomorrow) and one practice action for today. */
export function addIshEntry(draft, { id, situation, bn, en }, today) {
  requireId(id);
  requireIshFields({ situation, bn, en });
  assertDateKey(today);
  if (draft.ish.some((entry) => entry.id === id)) {
    throw new RangeError(`An ish entry with id ${JSON.stringify(id)} already exists`);
  }
  draft.ish.push({ id, createdOn: today, situation, bn, en });
  addCards(draft, [ishCardId(id)], today);
  recordActivity(draft, today);
}

/** Changes the text of an entry. Its review card keeps its place in the schedule. */
export function updateIshEntry(draft, id, { situation, bn, en }) {
  requireIshFields({ situation, bn, en });
  const entry = draft.ish[findIndexById(draft.ish, id, 'ish entry')];
  Object.assign(entry, { situation, bn, en });
}

export function removeIshEntry(draft, id) {
  const index = findIndexById(draft.ish, id, 'ish entry');
  draft.ish.splice(index, 1);
  removeCard(draft, ishCardId(id));
}

export function addMeeting(draft, { id, title, points, questions }, today) {
  requireId(id);
  requireText(title, 'title');
  requireTextList(points, 'points');
  requireTextList(questions, 'questions');
  assertDateKey(today);
  if (draft.meetings.some((meeting) => meeting.id === id)) {
    throw new RangeError(`A meeting with id ${JSON.stringify(id)} already exists`);
  }
  draft.meetings.push({ id, createdOn: today, title, points: [...points], questions: [...questions] });
}

export function removeMeeting(draft, id) {
  draft.meetings.splice(findIndexById(draft.meetings, id, 'meeting'), 1);
}
