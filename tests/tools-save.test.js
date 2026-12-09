import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { SAVE_FAILED_MESSAGE, isStorageFailure, saveChange } from '../src/components/tools/tools-save.js';
import { platformError } from '../src/core/platform-error.js';

function fakeCtx(update) {
  const messages = [];
  return { ctx: { store: { update }, toast: (message) => messages.push(message) }, messages };
}

test('saveChange passes the mutator to the store and returns true', () => {
  const seen = [];
  const mutator = () => {};
  const { ctx, messages } = fakeCtx((received) => seen.push(received));
  assert.equal(saveChange(ctx, mutator), true);
  assert.deepEqual(seen, [mutator]);
  assert.deepEqual(messages, []);
});

test('saveChange reports a failed save and returns false', () => {
  const consoleError = mock.method(console, 'error', () => {});
  try {
    const { ctx, messages } = fakeCtx(() => {
      throw platformError('STORAGE_WRITE_FAILED', 'quota');
    });
    assert.equal(saveChange(ctx, () => {}), false);
    assert.deepEqual(messages, [SAVE_FAILED_MESSAGE]);
    assert.equal(consoleError.mock.callCount(), 1);
  } finally {
    consoleError.mock.restore();
  }
});

test('saveChange throws any other error on', () => {
  const { ctx, messages } = fakeCtx(() => {
    throw new RangeError('bug');
  });
  assert.throws(() => saveChange(ctx, () => {}), RangeError);
  assert.deepEqual(messages, []);
});

test('isStorageFailure looks at the error code', () => {
  assert.equal(isStorageFailure(platformError('STORAGE_WRITE_FAILED', 'x')), true);
  assert.equal(isStorageFailure(new Error('x')), false);
  assert.equal(isStorageFailure(null), false);
});
