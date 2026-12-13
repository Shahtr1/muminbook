import type { Document, Model } from 'mongoose';
import { log } from '../../../utils/log.js';

export const initCollection = async <T extends Document & { uuid: number }>(
  model: Model<T>,
  data: readonly Partial<T>[],
  label: string
): Promise<void> => {
  await model.init();
  const now = new Date();
  await model.bulkWrite(
    data.map((entry) => ({
      updateOne: {
        filter: { uuid: entry.uuid },
        update: { $setOnInsert: { ...entry, createdAt: now, updatedAt: now } },
        upsert: true,
        timestamps: false,
      },
    }))
  );
  log.info(`${label} initialized (${data.length} entries).`);
};
