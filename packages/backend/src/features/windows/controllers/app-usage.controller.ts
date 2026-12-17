import catchErrors from '@muminbook/server/utils/catchErrors';
import { getUserId } from '../../../utils/getUserId.js';
import { appUsageSchema } from '../schemas/app-usage.schema.js';
import { recordAppUsage } from '../services/app-usage.service.js';

export const recordAppUsageHandler = catchErrors(async (req, res) => {
  const { app } = appUsageSchema.parse(req.body);
  await recordAppUsage(await getUserId(req), app);
  return res.status(204).end();
});
