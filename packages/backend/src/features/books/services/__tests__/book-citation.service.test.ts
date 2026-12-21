import { afterEach, expect, it, vi } from 'vitest';
import BookModel from '../../models/book.model.js';
import {
  IBN_KATHIR_SYNC_STATE_ID,
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SyncedQuranAyahModel,
} from '../../models/quran-sync.model.js';
import { SyncedTafsirModel } from '../../models/synced-tafsir.model.js';
import { SyncedQuranTranslationModel } from '../../models/synced-quran-translation.model.js';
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

it('returns the exact displayed translation text for quotation insertion', async () => {
  vi.spyOn(BookModel, 'findOne').mockReturnValue(
    query({
      label: 'Saheeh International',
      sourceMetadata: {
        provider: 'quran-foundation',
        resourceGroup: 'translations',
        resourceId: 20,
      },
    })
  );
  vi.spyOn(QuranSyncStateModel, 'findById').mockReturnValue(
    query({ generation: 'generation-1' })
  );
  vi.spyOn(SyncedQuranAyahModel, 'findOne').mockReturnValue(
    query({ surahId: 1, sno: 1 })
  );
  const translation = vi
    .spyOn(SyncedQuranTranslationModel, 'findOne')
    .mockReturnValue(
      query({
        text: 'Exact displayed words.',
        sourceText: 'Exact [1] displayed words.',
      })
    );
  const resolved = await resolveBookCitation('sahih', 1, true);
  expect(translation).toHaveBeenCalledWith({
    generation: { $eq: 'generation-1' },
    uuid: { $eq: 1 },
  });
  expect(resolved?.quotationText).toBe('Exact displayed words.');
  expect(resolved?.citation.address).toMatchObject({
    source: 'sahih',
    edition: 'quran-foundation:translations:20:generation-1',
    passage: '1',
  });
});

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
  const findAyah = vi
    .spyOn(SyncedQuranAyahModel, 'findOne')
    .mockReturnValueOnce(query({ surahId: 2, sno: 1 }))
    .mockReturnValueOnce(query({ surahId: 2, sno: 3 }))
    .mockReturnValue(query({ surahId: 2, sno: 1 }));
  const resolved = await resolveBookCitation('ibn-kathir', 10);
  expect(findRange).toHaveBeenCalledWith({
    generation: { $eq: 'tafsir-generation' },
    uuid: { $lte: 10 },
    endUuid: { $gte: 10 },
  });
  expect(findAyah).toHaveBeenNthCalledWith(2, {
    generation: { $eq: 'quran-generation' },
    uuid: { $eq: 10 },
  });
  expect(resolved).toEqual({
    uuid: 8,
    title: 'Ibn Kathir',
    relatedAddresses: [{ kind: 'quran-reference', surah: 2, ayah: 3 }],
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

it('resolves and validates an ayah reference without a book edition', async () => {
  vi.spyOn(QuranSyncStateModel, 'findById').mockReturnValue(
    query({ generation: 'quran-generation' })
  );
  vi.spyOn(SyncedQuranAyahModel, 'findOne').mockReturnValue(
    query({ surahId: 2, sno: 3 })
  );
  vi.spyOn(BookModel, 'findOne').mockReturnValue(query(null));
  const exists = vi
    .spyOn(SyncedQuranAyahModel, 'exists')
    .mockResolvedValue({ _id: 'ayah' } as never);
  const resolved = await resolveBookCitation('quran-reference', 10);
  expect(resolved?.citation).toEqual({
    address: { kind: 'quran-reference', surah: 2, ayah: 3 },
    label: 'Quran · 2:3',
  });
  await expect(verifyBookCitation(resolved!.citation.address)).resolves.toBe(
    true
  );
  expect(exists).toHaveBeenCalledWith({
    generation: { $eq: 'quran-generation' },
    surahId: { $eq: 2 },
    sno: { $eq: 3 },
  });
});
