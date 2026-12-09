const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

function pad(number, width) {
  return String(number).padStart(width, '0');
}

function parseDateKey(dateKey) {
  const match = typeof dateKey === 'string' ? DATE_KEY_PATTERN.exec(dateKey) : null;
  if (match === null) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  const isRealDate =
    check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
  return isRealDate ? { year, month, day } : null;
}

function requireDateKey(dateKey) {
  const parts = parseDateKey(dateKey);
  if (parts === null) {
    throw new RangeError(`Expected a date key like 2026-01-31, got ${JSON.stringify(dateKey)}`);
  }
  return parts;
}

// Day arithmetic runs on UTC midnights of the calendar date, which have no daylight saving shifts.
function toUtcMidnight({ year, month, day }) {
  return Date.UTC(year, month - 1, day);
}

export function isDateKey(value) {
  return parseDateKey(value) !== null;
}

export function assertDateKey(value) {
  requireDateKey(value);
}

export function toDateKey(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new TypeError('toDateKey expects a valid Date');
  }
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

export function addDays(dateKey, n) {
  const { year, month, day } = requireDateKey(dateKey);
  if (!Number.isInteger(n)) {
    throw new TypeError(`addDays expects a whole number of days, got ${JSON.stringify(n)}`);
  }
  const result = new Date(Date.UTC(year, month - 1, day + n));
  return `${pad(result.getUTCFullYear(), 4)}-${pad(result.getUTCMonth() + 1, 2)}-${pad(result.getUTCDate(), 2)}`;
}

export function daysBetween(fromKey, toKey) {
  const from = toUtcMidnight(requireDateKey(fromKey));
  const to = toUtcMidnight(requireDateKey(toKey));
  return Math.round((to - from) / MS_PER_DAY);
}
