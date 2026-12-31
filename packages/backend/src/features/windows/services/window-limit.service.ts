import { maxWindowTabs, windowTabLimitMessage } from '@muminbook/core';
import { CONFLICT } from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import WindowModel from '../models/window.model.js';

const pendingOpenings = new Map<string, Promise<void>>();

export async function withWindowOpening<T>(
  userId: PrimaryId,
  open: () => Promise<T>
): Promise<T> {
  const key = String(userId);
  const previous = pendingOpenings.get(key) ?? Promise.resolve();
  const operation = previous.then(open);
  const settled = operation.then(
    () => {},
    () => {}
  );
  pendingOpenings.set(key, settled);
  try {
    return await operation;
  } finally {
    if (pendingOpenings.get(key) === settled) pendingOpenings.delete(key);
  }
}

export async function assertWindowSlot(
  userId: PrimaryId,
  additionalOpenWindows = 0
) {
  const count = await WindowModel.countDocuments({ userId: { $eq: userId } });
  appAssert(
    count + additionalOpenWindows < maxWindowTabs,
    CONFLICT,
    windowTabLimitMessage
  );
}
