import catchErrors from '@muminbook/server/utils/catchErrors';
import type { AdminOperations } from '../types.js';

export const createGetAppAnalytics = (
  getAppAnalytics: AdminOperations['getAppAnalytics']
) =>
  catchErrors(async (_req, res) => {
    res.json(await getAppAnalytics());
  });
