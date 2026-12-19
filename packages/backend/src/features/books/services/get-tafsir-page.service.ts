import { QURAN_AYAH_COUNT } from '@muminbook/core';
import {
  INTERNAL_SERVER_ERROR,
  SERVICE_UNAVAILABLE,
} from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  IBN_KATHIR_SYNC_STATE_ID,
  QuranSyncStateModel,
} from '../models/quran-sync.model.js';
import { SyncedTafsirModel } from '../models/synced-tafsir.model.js';
import type { BookPageQuery } from '../schemas/book-page.schema.js';
import type { requireActiveQuranDataset } from './get-active-quran-dataset.service.js';

export async function getTafsirPage(
  query: BookPageQuery,
  dataset: Awaited<ReturnType<typeof requireActiveQuranDataset>>,
  requestedAnchor?: number
) {
  const state = await QuranSyncStateModel.findById(IBN_KATHIR_SYNC_STATE_ID)
    .select('generation')
    .lean();
  appAssert(
    state?.generation,
    SERVICE_UNAVAILABLE,
    'Ibn Kathir is unavailable'
  );
  const edition = { generation: { $eq: state.generation } };
  const { afterUuid, beforeUuid, context, limit } = query;
  let anchorUuid = requestedAnchor;
  if (requestedAnchor !== undefined) {
    const section = await SyncedTafsirModel.findOne({
      ...edition,
      uuid: { $lte: requestedAnchor },
      endUuid: { $gte: requestedAnchor },
    })
      .sort({ uuid: -1 })
      .select('uuid')
      .lean();
    appAssert(section, INTERNAL_SERVER_ERROR, 'Book text is incomplete');
    anchorUuid = section.uuid;
  }

  const uuid =
    beforeUuid !== undefined
      ? { $lt: beforeUuid }
      : afterUuid !== undefined
        ? { $gt: afterUuid }
        : { $gte: anchorUuid ?? 1 };
  const sections = await SyncedTafsirModel.find({ ...edition, uuid })
    .sort({ uuid: beforeUuid !== undefined ? -1 : 1 })
    .limit(Math.min(limit, 16))
    .select('uuid endUuid from to passageId text -_id')
    .lean();
  if (beforeUuid !== undefined) sections.reverse();
  const first = sections[0];
  const last = sections[sections.length - 1];
  appAssert(
    first &&
      last &&
      (beforeUuid === undefined || last.endUuid === beforeUuid - 1) &&
      (beforeUuid !== undefined ||
        first.uuid ===
          (afterUuid === undefined ? (anchorUuid ?? 1) : afterUuid + 1)) &&
      sections.every(
        (section, index) =>
          section.endUuid >= section.uuid &&
          (index === 0 || sections[index - 1].endUuid + 1 === section.uuid)
      ),
    INTERNAL_SERVER_ERROR,
    'Book text is incomplete'
  );
  const data = sections.map(({ uuid, endUuid, from, to, passageId, text }) => {
    const ayah = dataset.structure.ayat[uuid - 1];
    appAssert(ayah, INTERNAL_SERVER_ERROR, 'Book text is incomplete');
    return {
      _id: String(uuid),
      uuid,
      ayahNumber: ayah.sno,
      surahId: dataset.surahIds.get(ayah.surahId),
      surahStart: ayah.surahStart,
      content: { text, tafsir: { endUuid, from, to, passageId } },
      ...(context && { passage: dataset.structure.passages[uuid - 1] }),
    };
  });
  return {
    data,
    ...(context && anchorUuid !== undefined && { anchorUuid }),
    nextCursor: last.endUuid,
    prevCursor: first.uuid,
    hasNext: last.endUuid < QURAN_AYAH_COUNT,
    hasPrevious: first.uuid > 1,
  };
}
