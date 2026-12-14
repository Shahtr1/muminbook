import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import {
  getQuranSyncStatus,
  startQuranSync,
  startQuranSyncCheck,
} from '../services/manage-quran-sync.service.js';

export const getQuranSyncStatusHandler = catchErrors(async (_req, res) => {
  return res.status(OK).json(await getQuranSyncStatus());
});

export const startQuranSyncCheckHandler = catchErrors(async (_req, res) => {
  await startQuranSyncCheck();
  return res.status(202).json({ started: true });
});

export const startQuranSyncHandler = catchErrors(async (_req, res) => {
  await startQuranSync();
  return res.status(202).json({ started: true });
});
