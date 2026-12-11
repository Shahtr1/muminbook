import cron from 'node-cron';
import { permanentlyDeleteTrashedResourcesForJob } from './services/index.js';

export function startTrashCleanup(log: {
  info: (message: string) => void;
  error: (message: string, error: unknown) => void;
}) {
  return cron.schedule('0 3 * * *', async () => {
    try {
      const count = await permanentlyDeleteTrashedResourcesForJob();
      if (count !== 0)
        log.info(`[Cron] Deleted ${count} trashed items older than 30 days`);
    } catch (err) {
      log.error('[Cron] Trash cleanup failed', err);
    }
  });
}
