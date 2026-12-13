import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import {
  getQuranSyncStatus,
  startQuranSync,
} from '../services/manage-quran-sync.service.js';

export const getQuranSyncStatusHandler = catchErrors(async (_req, res) => {
  return res.status(OK).json(await getQuranSyncStatus());
});

export const startQuranSyncHandler = catchErrors(async (_req, res) => {
  await startQuranSync();
  return res.status(202).json({ started: true });
});
