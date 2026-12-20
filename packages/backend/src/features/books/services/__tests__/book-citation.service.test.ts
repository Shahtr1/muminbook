import { afterEach, expect, it, vi } from 'vitest';
import BookModel from '../../models/book.model.js';
import {
  IBN_KATHIR_SYNC_STATE_ID,
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SyncedQuranAyahModel,
} from '../../models/quran-sync.model.js';
import { SyncedTafsirModel } from '../../models/synced-tafsir.model.js';
import {
  resolveBookCitation,
  verifyBookCitation,
} from '../book-citation.service.js';

function query(value: unknown) {
  return {
    sort: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    lean: async () => value,
  } as never;
}

afterEach(() => vi.restoreAllMocks());

it('resolves a commentary passage at the start of the imported range', async () => {
  vi.spyOn(BookModel, 'findOne').mockReturnValue(
    query({
      label: 'Ibn Kathir',
      sourceMetadata: {
        provider: 'quran-foundation',
        resourceGroup: 'tafsirs',
        resourceId: 169,
      },
    })
  );
  vi.spyOn(QuranSyncStateModel, 'findById').mockImplementation((id) => {
    if (id === IBN_KATHIR_SYNC_STATE_ID)
      return query({ generation: 'tafsir-generation' });
    if (id === QURAN_SYNC_STATE_ID)
      return query({ generation: 'quran-generation' });
    return query(null);
  });
  const findRange = vi.spyOn(SyncedTafsirModel, 'findOne').mockReturnValue(
    query({
      uuid: 8,
      from: '2:1',
      to: '2:5',
    })
  );
  vi.spyOn(SyncedQuranAyahModel, 'findOne').mockReturnValue(
    query({ surahId: 2, sno: 1 })
  );
  const resolved = await resolveBookCitation('ibn-kathir', 10);
  expect(findRange).toHaveBeenCalledWith({
    generation: { $eq: 'tafsir-generation' },
    uuid: { $lte: 10 },
    endUuid: { $gte: 10 },
  });
  expect(resolved).toEqual({
    uuid: 8,
    title: 'Ibn Kathir',
    citation: {
      label: 'Ibn Kathir · 2:1–2:5',
      address: {
        source: 'ibn-kathir',
        edition: 'quran-foundation:tafsirs:169:tafsir-generation',
        kind: 'commentary',
        passage: '8',
      },
    },
  });
  const address = resolved!.citation.address;
  await expect(verifyBookCitation(address)).resolves.toBe(true);
  await expect(
    verifyBookCitation({ ...address, edition: 'retired-generation' })
  ).resolves.toBe(false);
  await expect(verifyBookCitation({ ...address, passage: '10' })).resolves.toBe(
    false
  );
});
