import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import {
  getQuranSyncStatus,
  startQuranSync,
  startQuranSyncCheck,
} from '../services/manage-quran-sync.service.js';

import {
  QURAN_SYNC_STATE_ID,
  SAHIH_SYNC_STATE_ID,
} from '../models/quran-sync.model.js';

function editionSyncHandlers(stateId: string) {
  return {
    status: catchErrors(async (_req, res) =>
      res.status(OK).json(await getQuranSyncStatus(stateId))
    ),
    check: catchErrors(async (_req, res) => {
      await startQuranSyncCheck(stateId);
      return res.status(202).json({ started: true });
    }),
    publish: catchErrors(async (_req, res) => {
      await startQuranSync(stateId);
      return res.status(202).json({ started: true });
    }),
  };
}

export const quranSyncHandlers = editionSyncHandlers(QURAN_SYNC_STATE_ID);
export const sahihSyncHandlers = editionSyncHandlers(SAHIH_SYNC_STATE_ID);
