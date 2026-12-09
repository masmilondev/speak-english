function requireCountdown(totalSeconds, startedAtMs, nowMs) {
  if (!Number.isInteger(totalSeconds) || totalSeconds <= 0) {
    throw new RangeError(`Countdown length must be a whole number of seconds above 0, got ${totalSeconds}`);
  }
  if (!Number.isFinite(startedAtMs) || !Number.isFinite(nowMs)) {
    throw new TypeError('Countdown times must be finite millisecond values');
  }
}

/** Whole seconds left, rounded up so the display shows the full length at the start and 0 only at the end. */
export function remainingSeconds(totalSeconds, startedAtMs, nowMs) {
  requireCountdown(totalSeconds, startedAtMs, nowMs);
  const elapsedSeconds = Math.max(0, nowMs - startedAtMs) / 1000;
  return Math.max(0, Math.ceil(totalSeconds - elapsedSeconds));
}

/** Share of the countdown used so far, from 0 to 1. */
export function elapsedShare(totalSeconds, startedAtMs, nowMs) {
  requireCountdown(totalSeconds, startedAtMs, nowMs);
  const elapsedSeconds = Math.max(0, nowMs - startedAtMs) / 1000;
  return Math.min(1, elapsedSeconds / totalSeconds);
}
