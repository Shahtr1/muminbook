import { IBN_KATHIR_SOURCE } from '@muminbook/core';
import {
  IBN_KATHIR_SYNC_STATE_ID,
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SAHIH_SYNC_STATE_ID,
} from '../models/quran-sync.model.js';

export type OfflineBookSource = 'indopak' | 'sahih' | typeof IBN_KATHIR_SOURCE;

const syncIds = {
  indopak: QURAN_SYNC_STATE_ID,
  sahih: SAHIH_SYNC_STATE_ID,
  [IBN_KATHIR_SOURCE]: IBN_KATHIR_SYNC_STATE_ID,
};

export async function getOfflineBookRevision(source: OfflineBookSource) {
  const states = await QuranSyncStateModel.find({
    _id: { $in: [QURAN_SYNC_STATE_ID, syncIds[source]] },
  })
    .select('generation')
    .lean();
  const quran = states.find(({ _id }) => _id === QURAN_SYNC_STATE_ID);
  const edition = states.find(({ _id }) => _id === syncIds[source]);
  if (!quran || !edition) return undefined;
  return {
    revision:
      quran.generation && edition.generation
        ? `${quran.generation}.${edition.generation}`
        : null,
  };
}
