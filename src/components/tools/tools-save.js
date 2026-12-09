export const SAVE_FAILED_MESSAGE = 'সেভ করা গেল না। ফোনের জায়গা ফাঁকা আছে কি না দেখে আবার চেষ্টা করো।';

export function isStorageFailure(error) {
  return error?.code === 'STORAGE_WRITE_FAILED';
}

/**
 * Runs `ctx.store.update(mutator)`. A failed save is reported to the learner and returns false;
 * any other error is a bug and is thrown on.
 */
export function saveChange(ctx, mutator) {
  try {
    ctx.store.update(mutator);
    return true;
  } catch (error) {
    if (!isStorageFailure(error)) throw error;
    console.error('Saving failed', error);
    ctx.toast(SAVE_FAILED_MESSAGE);
    return false;
  }
}
