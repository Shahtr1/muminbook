import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SyncedQuranAyahModel,
} from '../models/quran-sync.model.js';
import initQuranCatalogs from '../seed/initQuranCatalogs.js';
import { buildSyncedQuranDataset } from '../services/build-synced-quran-dataset.service.js';
import { getActiveQuranDataset } from '../services/get-active-quran-dataset.service.js';
import { getBookPage } from '../services/get-book-page.service.js';
import { quranAyat } from './fixtures/quran-ayat.js';
import {
  ensureQuranImported,
  syncQuran,
  verifyQuranDataset,
} from '../services/sync-quran.service.js';
import {
  getQuranSyncStatus,
  startQuranSync,
  startQuranSyncCheck,
} from '../services/manage-quran-sync.service.js';

function coreRecords() {
  const chapters = new Map<number, number>();
  const records = quranAyat.flatMap((ayah) => {
    chapters.set(ayah.surahId, ayah.sno);
    return [
      {
        record_type: 'verse',
        id: ayah.uuid,
        verse_key: `${ayah.surahId}:${ayah.sno}`,
        chapter_id: ayah.surahId,
        verse_number: ayah.sno,
        juz_number: ayah.juzId,
        manzil_number: ayah.manzil,
        ruku_number: ayah.ruku,
        rub_el_hizb_number: ayah.hizbQuarter,
        sajdah_number: null,
        words_count: 1,
      },
      {
        record_type: 'word',
        verse_id: ayah.uuid,
        position: 2,
        char_type_name: 'end',
        text_indopak_nastaleeq: '۝',
      },
      {
        record_type: 'word',
        verse_id: ayah.uuid,
        position: 1,
        char_type_name: 'word',
        text_indopak_nastaleeq: 'بِسْمِ',
      },
    ];
  });
  return [
    ...records,
    ...Array.from(chapters, ([id, verses_count]) => ({
      record_type: 'chapter',
      id,
      verses_count,
    })),
  ];
}

it('preserves IndoPak words and markers and keeps audio when a timing is invalid', () => {
  const { ayat, invalidAudioSegments } = buildSyncedQuranDataset(
    coreRecords(),
    [
      {
        record_type: 'audio_file',
        verse_id: 1,
        verse_key: '1:1',
        recitation_id: 7,
        url: 'Alafasy/mp3/001001.mp3',
        segments: [
          [0, 1, 10, 220],
          [0, 1, 300, 240],
          [0, 2, 550, 750],
        ],
      },
    ]
  );

  expect(ayat).toHaveLength(6236);
  expect(ayat[0]).toMatchObject({
    uuid: 1,
    ayah: 'بِسْمِ ۝',
    sajda: null,
    words: [
      { position: 1, text: 'بِسْمِ', char_type_name: 'word' },
      { position: 2, text: '۝', char_type_name: 'end' },
    ],
    audioUrl: 'https://verses.quran.foundation/Alafasy/mp3/001001.mp3',
    audioRecitationId: 7,
    audioSegments: [[0, 1, 10, 220]],
  });
  expect(ayat[1].audioUrl).toBeUndefined();
  expect(invalidAudioSegments).toBe(2);
});

it('rejects the dataset when an IndoPak word is missing', () => {
  const incomplete = coreRecords().filter((_, index) => index !== 1);
  expect(() => buildSyncedQuranDataset(incomplete, [])).toThrow(
    'Incomplete IndoPak word sequence at 1:1.'
  );
});

it('rejects an ayah assigned to the wrong position even when the total count matches', () => {
  const [first, ...remaining] = coreRecords();
  const records = [{ ...first, verse_key: '1:2' }, ...remaining];

  expect(() => buildSyncedQuranDataset(records, [])).toThrow(
    'Unexpected Quran ayah 1:2 at ID 1.'
  );
});

it('rejects audio assigned to a different ayah', () => {
  expect(() =>
    buildSyncedQuranDataset(coreRecords(), [
      {
        record_type: 'audio_file',
        verse_id: 1,
        verse_key: '1:2',
        recitation_id: 7,
        url: 'Alafasy/mp3/001001.mp3',
      },
    ])
  ).toThrow('Mismatched recitation audio for 1:1.');
});

it('recognizes a withdrawal without requesting the removed snapshot', async () => {
  const client = {
    sync: vi
      .fn<Parameters<typeof verifyQuranDataset>[0]['sync']>()
      .mockResolvedValue({
        mutations: [{ type: 'RESOURCE_DELETE', resource_group: 'quran_core' }],
        bootstrap: false,
        syncToken: 'next',
      }),
    snapshot: vi.fn(),
  };
  await expect(verifyQuranDataset(client, 'previous')).resolves.toEqual({
    withdrawn: true,
  });
  expect(client.snapshot).not.toHaveBeenCalled();
});

function stubQuranDownload() {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ access_token: 'test-token' }))
    .mockResolvedValueOnce(
      Response.json({
        sync: {
          has_more: false,
          next_page_url: null,
          next_sync_token: 'first',
          mutations: [],
        },
      })
    )
    .mockResolvedValueOnce(
      Response.json({
        resource_group: 'quran_core',
        resource_id: 1,
        records: coreRecords(),
      })
    )
    .mockResolvedValueOnce(
      Response.json({
        resource_group: 'recitations',
        resource_id: 7,
        records: [],
      })
    );
  vi.stubEnv('QF_CLIENT_ID', 'test-id');
  vi.stubEnv('QF_CLIENT_SECRET', 'test-secret');
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;

describe.skipIf(!mongoUri)('Quran refresh against MongoDB', () => {
  const dbName = `muminbook_quran_test_${randomUUID().replace(/-/g, '')}`;

  beforeAll(async () => {
    await mongoose.connect(mongoUri!, { dbName });
    await initQuranCatalogs();
  });

  afterAll(async () => {
    if (mongoose.connection.name === dbName)
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('publishes complete ayat with their checkpoint and preserves them on failure', async () => {
    const client = {
      sync: vi
        .fn<Parameters<typeof syncQuran>[0]['sync']>()
        .mockResolvedValueOnce({
          mutations: [],
          syncToken: 'next',
          bootstrap: false,
        })
        .mockResolvedValueOnce({
          mutations: [],
          syncToken: 'bad',
          bootstrap: true,
        })
        .mockResolvedValueOnce({
          mutations: [
            { type: 'RESOURCE_DELETE', resource_group: 'quran_core' },
          ],
          syncToken: 'withdrawn',
          bootstrap: false,
        }),
      snapshot: vi
        .fn<Parameters<typeof syncQuran>[0]['snapshot']>()
        .mockResolvedValue([]),
    };

    await expect(getActiveQuranDataset()).resolves.toBeUndefined();
    await expect(getBookPage('uthmani', { limit: 1 })).rejects.toMatchObject({
      statusCode: 503,
    });
    const fetch = stubQuranDownload();
    try {
      await ensureQuranImported();
      await ensureQuranImported();
      expect(fetch).toHaveBeenCalledTimes(4);
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
    const state =
      await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID).lean();
    expect(state?.syncToken).toBe('first');
    expect(await SyncedQuranAyahModel.countDocuments()).toBe(6236);
    await expect(getBookPage('uthmani', { limit: 1 })).resolves.toMatchObject({
      data: [{ uuid: 1, content: { script: 'indopak-nastaleeq' } }],
      nextCursor: 1,
    });
    const active = await getActiveQuranDataset();
    expect(active?.structure.ayat).toHaveLength(6236);
    expect(active?.counts.juz).toHaveLength(30);
    await expect(getActiveQuranDataset()).resolves.toBe(active);

    await expect(syncQuran(client)).resolves.toMatchObject({ changed: false });
    expect(client.sync).toHaveBeenLastCalledWith('first');
    expect(client.snapshot).not.toHaveBeenCalled();
    expect(await SyncedQuranAyahModel.countDocuments()).toBe(6236);

    await expect(syncQuran(client)).rejects.toThrow('incomplete Quran');
    const next = await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID).lean();
    expect(next).toMatchObject({
      syncToken: 'next',
      generation: state?.generation,
    });

    await expect(syncQuran(client)).resolves.toMatchObject({ withdrawn: true });
    await expect(getActiveQuranDataset()).resolves.toBeUndefined();
    expect(
      await SyncedQuranAyahModel.countDocuments({
        expiresAt: { $exists: true },
      })
    ).toBe(6236);
  }, 60_000);

  it('verifies an overdue dataset before letting one manual sync publish it', async () => {
    await QuranSyncStateModel.updateOne(
      { _id: QURAN_SYNC_STATE_ID },
      {
        $set: {
          syncedAt: new Date(Date.now() - 7 * 24 * 60 * 60_000),
          revision: 'overdue',
          syncToken: 'previous',
        },
      },
      { upsert: true }
    );
    vi.stubEnv('QF_CLIENT_ID', 'test-id');
    vi.stubEnv('QF_CLIENT_SECRET', 'test-secret');
    let completeTokenRequest!: (response: Response) => void;
    const feed = (token: string) =>
      Response.json({
        sync: {
          has_more: false,
          next_page_url: null,
          next_sync_token: token,
          mutations: [],
        },
      });
    const accessToken = () => Response.json({ access_token: 'test-token' });
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementationOnce(
          () =>
            new Promise<Response>((resolve) => {
              completeTokenRequest = resolve;
            })
        )
        .mockResolvedValueOnce(feed('checked'))
        .mockResolvedValueOnce(
          Response.json({
            resource_group: 'quran_core',
            resource_id: 1,
            records: coreRecords(),
          })
        )
        .mockResolvedValueOnce(
          Response.json({
            resource_group: 'recitations',
            resource_id: 7,
            records: [],
          })
        )
        .mockResolvedValueOnce(accessToken())
        .mockResolvedValueOnce(feed('refreshed'))
    );
    try {
      await expect(getQuranSyncStatus()).resolves.toMatchObject({ due: true });
      await expect(startQuranSync()).rejects.toMatchObject({ statusCode: 409 });
      await startQuranSyncCheck();
      await expect(getQuranSyncStatus()).resolves.toMatchObject({
        running: true,
        activeOperation: 'check',
      });
      await expect(startQuranSyncCheck()).rejects.toMatchObject({
        statusCode: 409,
      });
      await expect(startQuranSync()).rejects.toMatchObject({ statusCode: 409 });
      completeTokenRequest(accessToken());
      await vi.waitFor(
        async () => {
          await expect(getQuranSyncStatus()).resolves.toMatchObject({
            due: true,
            running: false,
            lastResult: 'verified',
            verification: { ayat: 6236, invalidAudioSegments: 0 },
          });
        },
        { timeout: 10_000 }
      );
      await expect(
        QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID).lean()
      ).resolves.toMatchObject({ syncToken: 'previous' });
      await startQuranSync();
      await expect(startQuranSync()).rejects.toMatchObject({ statusCode: 409 });
      await vi.waitFor(
        async () => {
          await expect(getQuranSyncStatus()).resolves.toMatchObject({
            due: false,
            running: false,
            lastResult: 'current',
            verification: null,
          });
        },
        { timeout: 10_000 }
      );
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  }, 30_000);

  it('reimports when the saved checkpoint points to a missing dataset', async () => {
    await QuranSyncStateModel.updateOne(
      { _id: QURAN_SYNC_STATE_ID },
      { $set: { generation: 'missing', syncToken: 'old-checkpoint' } }
    );
    const fetch = stubQuranDownload();
    try {
      await ensureQuranImported();
      const syncUrl = new URL(String(fetch.mock.calls[1][0]));
      expect(syncUrl.searchParams.has('sync_token')).toBe(false);
      const active = await getActiveQuranDataset();
      expect(active?.structure.ayat).toHaveLength(6236);
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  }, 60_000);
});
