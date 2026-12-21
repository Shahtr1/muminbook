import { expect, it, vi } from 'vitest';
import {
  registerInterruptionGuard,
  runAfterInterruption,
} from '../interruptionGuard';

it('cancels a requested action and executes a confirmed action once', async () => {
  const guard = vi
    .fn()
    .mockResolvedValueOnce(false)
    .mockResolvedValueOnce(true);
  const unregister = registerInterruptionGuard(guard);
  const action = vi.fn();
  try {
    runAfterInterruption(action);
    await vi.waitFor(() => expect(guard).toHaveBeenCalledTimes(1));
    expect(action).not.toHaveBeenCalled();
    runAfterInterruption(action);
    runAfterInterruption(action);
    await vi.waitFor(() => expect(action).toHaveBeenCalledTimes(1));
    expect(guard).toHaveBeenCalledTimes(2);
  } finally {
    unregister();
  }
  runAfterInterruption(action);
  expect(action).toHaveBeenCalledTimes(2);
});
