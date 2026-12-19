import { beforeEach, expect, it, vi } from 'vitest';
import { QuranSyncStateModel } from '../models/quran-sync.model.js';
import { SyncedTafsirModel } from '../models/synced-tafsir.model.js';
import { getTafsirPage } from '../services/get-tafsir-page.service.js';
import type { requireActiveQuranDataset } from '../services/get-active-quran-dataset.service.js';

vi.mock('../models/quran-sync.model.js', () => ({
  IBN_KATHIR_SYNC_STATE_ID: 'quran-foundation:ibn-kathir',
  QuranSyncStateModel: { findById: vi.fn() },
}));
vi.mock('../models/synced-tafsir.model.js', () => ({
  SyncedTafsirModel: { find: vi.fn(), findOne: vi.fn() },
}));

const section = {
  uuid: 1,
  endUuid: 3,
  passageId: 101,
  from: '1:1',
  to: '1:3',
  text: '<p>Commentary.</p>',
};
const dataset = {
  structure: {
    ayat: [{ sno: 1, surahId: 1, surahStart: true }],
    passages: [{ uuid: 1 }],
  },
  surahIds: new Map([[1, 'opening']]),
} as unknown as Awaited<ReturnType<typeof requireActiveQuranDataset>>;
function query(value: unknown) {
  const chain = {
    select: vi.fn(),
    sort: vi.fn(),
    limit: vi.fn(),
    lean: vi.fn().mockResolvedValue(value),
  };
  chain.select.mockReturnValue(chain);
  chain.sort.mockReturnValue(chain);
  chain.limit.mockReturnValue(chain);
  return chain;
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(QuranSyncStateModel.findById).mockReturnValue(
    query({ generation: 'published' }) as never
  );
  vi.mocked(SyncedTafsirModel.findOne).mockReturnValue(
    query({ uuid: 1 }) as never
  );
  vi.mocked(SyncedTafsirModel.find).mockReturnValue(query([section]) as never);
});

it('resolves an ayah inside a commentary range and keeps its coverage cursor', async () => {
  const result = await getTafsirPage(
    { limit: 8, context: 'true', atUuid: 2 },
    dataset,
    2
  );
  expect(result).toMatchObject({
    anchorUuid: 1,
    prevCursor: 1,
    nextCursor: 3,
    hasNext: true,
    hasPrevious: false,
  });
  expect(result.data[0].content).toEqual({
    text: section.text,
    tafsir: { passageId: 101, from: '1:1', to: '1:3', endUuid: 3 },
  });
  expect(SyncedTafsirModel.findOne).toHaveBeenCalledWith({
    generation: { $eq: 'published' },
    uuid: { $lte: 2 },
    endUuid: { $gte: 2 },
  });
});

it('surfaces a missing section at the requested forward cursor', async () => {
  await expect(
    getTafsirPage({ limit: 8, afterUuid: 3 }, dataset)
  ).rejects.toThrow('Book text is incomplete');
});

it('reports an unpublished or withdrawn edition as unavailable', async () => {
  vi.mocked(QuranSyncStateModel.findById).mockReturnValue(query(null) as never);
  await expect(getTafsirPage({ limit: 8 }, dataset)).rejects.toThrow(
    'Ibn Kathir is unavailable'
  );
  expect(SyncedTafsirModel.find).not.toHaveBeenCalled();
});
