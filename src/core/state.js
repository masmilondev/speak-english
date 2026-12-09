import { isDateKey } from './dates.js';

export const STATE_VERSION = 1;

const DAILY_MINUTES_OPTIONS = [15, 30];
const DEFAULT_DAILY_MINUTES = 30;
const DEFAULT_RATE = 0.9;
const MIN_RATE = 0.6;
const MAX_RATE = 1.1;
const MIN_BOX = 1;
const MAX_BOX = 5;

export function createInitialState() {
  return {
    version: STATE_VERSION,
    startedOn: null,
    settings: { name: '', dailyMinutes: DEFAULT_DAILY_MINUTES, voiceURI: null, rate: DEFAULT_RATE },
    lessons: {},
    resume: {},
    activity: {},
    cards: {},
    ish: [],
    meetings: [],
  };
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value !== '';
}

function stringOr(value, fallback) {
  return typeof value === 'string' ? value : fallback;
}

// Object.fromEntries defines own properties, so a "__proto__" key from imported JSON cannot set a prototype.
function repairRecord(raw, repairEntry) {
  if (!isPlainObject(raw)) return {};
  const entries = [];
  for (const [key, value] of Object.entries(raw)) {
    const repaired = repairEntry(value, key);
    if (repaired !== undefined) entries.push([key, repaired]);
  }
  return Object.fromEntries(entries);
}

function repairList(raw, repairItem) {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set();
  const items = [];
  for (const value of raw) {
    const repaired = repairItem(value);
    if (repaired === undefined || seenIds.has(repaired.id)) continue;
    seenIds.add(repaired.id);
    items.push(repaired);
  }
  return items;
}

function repairSettings(raw) {
  const source = isPlainObject(raw) ? raw : {};
  const rate = Number.isFinite(source.rate) ? Math.min(MAX_RATE, Math.max(MIN_RATE, source.rate)) : DEFAULT_RATE;
  return {
    name: stringOr(source.name, ''),
    dailyMinutes: DAILY_MINUTES_OPTIONS.includes(source.dailyMinutes) ? source.dailyMinutes : DEFAULT_DAILY_MINUTES,
    voiceURI: isNonEmptyString(source.voiceURI) ? source.voiceURI : null,
    rate,
  };
}

function repairLessonRecord(value) {
  if (!isPlainObject(value) || !isDateKey(value.completedOn)) return undefined;
  return { completedOn: value.completedOn };
}

function repairResumeStep(value) {
  return Number.isInteger(value) && value >= 0 ? value : undefined;
}

function repairActivityCount(value, dateKey) {
  return isDateKey(dateKey) && Number.isInteger(value) && value > 0 ? value : undefined;
}

function repairCard(value) {
  if (!isPlainObject(value) || !isDateKey(value.due)) return undefined;
  const box = Number.isInteger(value.box) ? Math.min(MAX_BOX, Math.max(MIN_BOX, value.box)) : MIN_BOX;
  const reviews = Number.isInteger(value.reviews) && value.reviews >= 0 ? value.reviews : 0;
  return { box, due: value.due, reviews };
}

function repairIshEntry(value) {
  if (!isPlainObject(value) || !isNonEmptyString(value.id) || !isDateKey(value.createdOn)) return undefined;
  return {
    id: value.id,
    createdOn: value.createdOn,
    situation: stringOr(value.situation, ''),
    bn: stringOr(value.bn, ''),
    en: stringOr(value.en, ''),
  };
}

function repairMeeting(value) {
  if (!isPlainObject(value) || !isNonEmptyString(value.id) || !isDateKey(value.createdOn)) return undefined;
  const strings = (list) => (Array.isArray(list) ? list.filter((item) => typeof item === 'string') : []);
  return {
    id: value.id,
    createdOn: value.createdOn,
    title: stringOr(value.title, ''),
    points: strings(value.points),
    questions: strings(value.questions),
  };
}

export function migrate(raw) {
  if (!isPlainObject(raw)) return createInitialState();
  return {
    version: STATE_VERSION,
    startedOn: isDateKey(raw.startedOn) ? raw.startedOn : null,
    settings: repairSettings(raw.settings),
    lessons: repairRecord(raw.lessons, repairLessonRecord),
    resume: repairRecord(raw.resume, repairResumeStep),
    activity: repairRecord(raw.activity, repairActivityCount),
    cards: repairRecord(raw.cards, repairCard),
    ish: repairList(raw.ish, repairIshEntry),
    meetings: repairList(raw.meetings, repairMeeting),
  };
}
