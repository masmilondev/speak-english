/** The six lesson steps, in order. `key` picks the step widget, `title` is what the learner sees. */
export const LESSON_STEPS = Object.freeze([
  Object.freeze({ key: 'idea', title: 'ধারণা' }),
  Object.freeze({ key: 'listen', title: 'শোনো ও বলো' }),
  Object.freeze({ key: 'recall', title: 'মনে করে বলো' }),
  Object.freeze({ key: 'dialogue', title: 'কথোপকথন' }),
  Object.freeze({ key: 'speak', title: 'নিজে বলো' }),
  Object.freeze({ key: 'mission', title: 'আজকের মিশন' }),
]);

export const LAST_STEP_INDEX = LESSON_STEPS.length - 1;

/** Turns a saved resume value into a step index. Anything unusable starts at the first step. */
export function clampStepIndex(value) {
  if (!Number.isInteger(value) || value < 0) return 0;
  return Math.min(value, LAST_STEP_INDEX);
}
