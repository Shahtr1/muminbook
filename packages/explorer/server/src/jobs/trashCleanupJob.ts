import cron from 'node-cron';
import {
  permanentlyDeleteTrashedResourcesForJob,
  type OnFilesDeleted,
} from '../services/delete-resource.service.js';

export function startTrashCleanup(
  log: {
    info: (message: string) => void;
    error: (message: string, error: unknown) => void;
  },
  onFilesDeleted: OnFilesDeleted
) {
  return cron.schedule('0 3 * * *', async () => {
    try {
      const count =
        await permanentlyDeleteTrashedResourcesForJob(onFilesDeleted);
      if (count !== 0)
        log.info(`[Cron] Deleted ${count} trashed items older than 30 days`);
    } catch (err) {
      log.error('[Cron] Trash cleanup failed', err);
    }
  });
}
