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
  SAHIH_SYNC_STATE_ID,
  QuranSyncRunModel,
  QuranSyncStateModel,
  type QuranSyncOperation,
  type QuranSyncResult,
} from '../models/quran-sync.model.js';
import { createQuranFoundationClient } from './quran-foundation.client.js';
import { syncQuran, verifyQuranDataset } from './sync-quran.service.js';

import { syncSahih, verifySahihDataset } from './sync-sahih.service.js';
import { withQuranImportLease } from './quran-import-lease.service.js';

const refreshInterval = 7 * 24 * 60 * 60_000;
const runTimeout = 10 * 60_000;

export async function getQuranSyncStatus(stateId = QURAN_SYNC_STATE_ID) {
  const [state, run] = await Promise.all([
    QuranSyncStateModel.findById(stateId).select('generation syncedAt').lean(),
    QuranSyncRunModel.findById(stateId).lean(),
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
    activeOperation: running ? (run?.operation ?? 'sync') : null,
    lastResult:
      run?.result ??
      (run && !running ? failedResult(run.operation ?? 'sync') : null),
    verification: run?.verification ?? null,
  };
}

function failedResult(operation: QuranSyncOperation): QuranSyncResult {
  return operation === 'check' ? 'check-failed' : 'failed';
}

async function startQuranSyncRun(
  operation: QuranSyncOperation,
  stateId: string
) {
  const isSahih = stateId === SAHIH_SYNC_STATE_ID;
  const verify = isSahih ? verifySahihDataset : verifyQuranDataset;
  const syncEdition = isSahih ? syncSahih : syncQuran;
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
      _id: stateId,
      $or: [
        { runningUntil: { $exists: false } },
        { runningUntil: { $lte: startedAt } },
      ],
      // A publish run consumes the successful check under the same lease.
      ...(operation === 'sync' && {
        result: { $in: ['verified', 'withdrawal-ready'] },
      }),
    },
    {
      $set: {
        runId,
        operation,
        startedAt,
        runningUntil: new Date(startedAt.getTime() + runTimeout),
      },
      $unset: { result: 1, verification: 1 },
    },
    { upsert: operation === 'check' }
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
    operation === 'check'
      ? 'A Quran check or sync is already running.'
      : 'Complete a Quran check before syncing and wait for any running job to finish.'
  );

  async function run() {
    let result: QuranSyncResult;
    let verification: { ayat: number } | undefined;
    try {
      const client = await createQuranFoundationClient(
        QF_CLIENT_ID!,
        QF_CLIENT_SECRET!,
        QF_SCOPE
      );
      if (operation === 'check') {
        const state = await QuranSyncStateModel.findById(stateId)
          .select('syncToken')
          .lean();
        const check = await verify(client, state?.syncToken);
        if (check.withdrawn) {
          result = 'withdrawal-ready';
        } else {
          const { ayat } = check;
          verification = { ayat };
          result = 'verified';
        }
      } else {
        const sync = await withQuranImportLease(() => syncEdition(client));
        result = sync.withdrawn
          ? 'withdrawn'
          : sync.changed
            ? 'updated'
            : 'current';
      }
    } catch {
      result = failedResult(operation);
      log.error(`The manual Quran Foundation ${operation} failed.`);
    }
    await QuranSyncRunModel.updateOne(
      { _id: stateId, runId },
      {
        $set: { result, ...(verification && { verification }) },
        $unset: { runningUntil: 1 },
      }
    );
  }

  void run().catch(() =>
    log.error(`Could not save the manual Quran ${operation} result.`)
  );
}

export function startQuranSyncCheck(stateId = QURAN_SYNC_STATE_ID) {
  return startQuranSyncRun('check', stateId);
}

export function startQuranSync(stateId = QURAN_SYNC_STATE_ID) {
  return startQuranSyncRun('sync', stateId);
}
