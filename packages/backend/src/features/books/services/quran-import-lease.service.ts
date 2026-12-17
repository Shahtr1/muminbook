import { randomUUID } from 'node:crypto';
import { setTimeout } from 'node:timers';
import mongoose from 'mongoose';
import { CONFLICT } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import { log } from '../../../utils/log.js';
import { QuranSyncRunModel } from '../models/quran-sync.model.js';

const importLockId = 'quran-import';
const leaseMs = 30 * 60_000;
const renewalMs = 5 * 60_000;

export async function withQuranImportLease<T>(run: () => Promise<T>) {
  const startedAt = new Date();
  const owner = { _id: importLockId, runId: randomUUID() };
  const lease = await QuranSyncRunModel.updateOne(
    {
      _id: importLockId,
      $or: [
        { runningUntil: { $exists: false } },
        { runningUntil: { $lte: startedAt } },
      ],
    },
    {
      $set: {
        runId: owner.runId,
        startedAt,
        runningUntil: new Date(startedAt.getTime() + leaseMs),
      },
    },
    { upsert: true }
  ).catch((error: unknown) => {
    if (
      error instanceof mongoose.mongo.MongoServerError &&
      error.code === 11000
    )
      return undefined;
    throw error;
  });
  appAssert(
    lease?.matchedCount || lease?.upsertedCount,
    CONFLICT,
    'A Quran import is already running.'
  );

  let finished = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const scheduleRenewal = () => {
    timer = setTimeout(async () => {
      try {
        await QuranSyncRunModel.updateOne(owner, {
          $set: { runningUntil: new Date(Date.now() + leaseMs) },
        });
      } catch {
        log.error('Could not renew the Quran import lease.');
      } finally {
        if (!finished) scheduleRenewal();
      }
    }, renewalMs).unref();
  };
  scheduleRenewal();
  try {
    return await run();
  } finally {
    finished = true;
    clearTimeout(timer);
    await QuranSyncRunModel.deleteOne(owner).catch(() =>
      log.error('Could not release the Quran import lease. It will expire.')
    );
  }
}
