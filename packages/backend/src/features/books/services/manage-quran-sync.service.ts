import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  CONFLICT,
  INTERNAL_SERVER_ERROR,
} from '@muminbook/server/constants/http';
import { log } from '../../../utils/log.js';
import {
  QURAN_SYNC_STATE_ID,
  QuranSyncRunModel,
  QuranSyncStateModel,
} from '../models/quran-sync.model.js';
import { createQuranFoundationClient } from './quran-foundation.client.js';
import { syncQuran } from './sync-quran.service.js';

const refreshInterval = 7 * 24 * 60 * 60_000;
const runTimeout = 10 * 60_000;

export async function getQuranSyncStatus() {
  const [state, run] = await Promise.all([
    QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID)
      .select('generation syncedAt')
      .lean(),
    QuranSyncRunModel.findById(QURAN_SYNC_STATE_ID).lean(),
  ]);
  const now = Date.now();
  const running = Boolean(
    run?.runningUntil && run.runningUntil.getTime() > now
  );
  return {
    configured: Boolean(
      process.env.QF_CLIENT_ID && process.env.QF_CLIENT_SECRET
    ),
    hasActiveEdition: Boolean(state?.generation),
    lastCheckedAt: state?.syncedAt ?? null,
    due: !state?.syncedAt || now >= state.syncedAt.getTime() + refreshInterval,
    running,
    lastResult: run?.result ?? (run && !running ? 'failed' : null),
  };
}

export async function startQuranSync() {
  const { QF_CLIENT_ID, QF_CLIENT_SECRET, QF_SCOPE = 'content' } = process.env;
  appAssert(
    QF_CLIENT_ID && QF_CLIENT_SECRET,
    INTERNAL_SERVER_ERROR,
    'Set the Quran Foundation credentials on the backend.'
  );
  const runId = randomUUID();
  const startedAt = new Date();
  const lease = await QuranSyncRunModel.updateOne(
    {
      _id: QURAN_SYNC_STATE_ID,
      $or: [
        { runningUntil: { $exists: false } },
        { runningUntil: { $lte: startedAt } },
      ],
    },
    {
      $set: {
        runId,
        startedAt,
        runningUntil: new Date(startedAt.getTime() + runTimeout),
      },
      $unset: { result: 1 },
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
  // The singleton lease covers repeated clicks and separate server processes.
  appAssert(
    lease?.matchedCount || lease?.upsertedCount,
    CONFLICT,
    'A Quran sync is already running.'
  );

  async function run() {
    let result: 'updated' | 'current' | 'withdrawn' | 'failed';
    try {
      const client = await createQuranFoundationClient(
        QF_CLIENT_ID!,
        QF_CLIENT_SECRET!,
        QF_SCOPE
      );
      const sync = await syncQuran(client);
      result = sync.withdrawn
        ? 'withdrawn'
        : sync.changed
          ? 'updated'
          : 'current';
    } catch {
      result = 'failed';
      log.error('The manual Quran Foundation sync failed.');
    }
    await QuranSyncRunModel.updateOne(
      { _id: QURAN_SYNC_STATE_ID, runId },
      { $set: { result }, $unset: { runningUntil: 1 } }
    );
  }

  void run().catch(() =>
    log.error('Could not save the manual Quran sync result.')
  );
}
