import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  QURAN_SYNC_STATE_ID,
  QuranSyncRunModel,
  QuranSyncStateModel,
  SAHIH_SYNC_STATE_ID,
  SyncedQuranAyahModel,
} from '../models/quran-sync.model.js';
import initQuranCatalogs from '../seed/initQuranCatalogs.js';
import { buildSyncedQuranDataset } from '../services/build-synced-quran-dataset.service.js';
import { getActiveQuranDataset } from '../services/get-active-quran-dataset.service.js';
import { getBookPage } from '../services/get-book-page.service.js';
import { quranAyat } from './fixtures/quran-ayat.js';
import {
  syncQuran,
  verifyQuranDataset,
} from '../services/sync-quran.service.js';
import { createQuranFoundationClient } from '../services/quran-foundation.client.js';
import { withQuranImportLease } from '../services/quran-import-lease.service.js';
import {
  getQuranSyncStatus,
  startQuranSync,
  startQuranSyncCheck,
} from '../services/manage-quran-sync.service.js';
import { syncSahih } from '../services/sync-sahih.service.js';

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

it('preserves IndoPak words and markers in the text-only import', () => {
  const { ayat } = buildSyncedQuranDataset(coreRecords());

  expect(ayat).toHaveLength(6236);
  expect(ayat[0]).toMatchObject({
    uuid: 1,
    ayah: 'بِسْمِ ۝',
    sajda: null,
    words: [
      { position: 1, text: 'بِسْمِ', char_type_name: 'word' },
      { position: 2, text: '۝', char_type_name: 'end' },
    ],
  });
});

it('rejects the dataset when an IndoPak word is missing', () => {
  const incomplete = coreRecords().filter((_, index) => index !== 1);
  expect(() => buildSyncedQuranDataset(incomplete)).toThrow(
    'Incomplete IndoPak word sequence at 1:1.'
  );
});

it('rejects an ayah assigned to the wrong position even when the total count matches', () => {
  const [first, ...remaining] = coreRecords();
  const records = [{ ...first, verse_key: '1:2' }, ...remaining];

  expect(() => buildSyncedQuranDataset(records)).toThrow(
    'Unexpected Quran ayah 1:2 at ID 1.'
  );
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
    await expect(getBookPage('indopak', { limit: 1 })).rejects.toMatchObject({
      statusCode: 503,
    });
    const fetch = stubQuranDownload();
    try {
      await syncQuran(
        await createQuranFoundationClient('test-id', 'test-secret', 'content')
      );
      expect(fetch).toHaveBeenCalledTimes(3);
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
    const state =
      await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID).lean();
    expect(state?.syncToken).toBe('first');
    expect(await SyncedQuranAyahModel.countDocuments()).toBe(6236);
    await expect(getBookPage('indopak', { limit: 1 })).resolves.toMatchObject({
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
            verification: { ayat: 6236 },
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
      await syncQuran(
        await createQuranFoundationClient('test-id', 'test-secret', 'content')
      );
      const syncUrl = new URL(String(fetch.mock.calls[1][0]));
      expect(syncUrl.searchParams.has('sync_token')).toBe(false);
      const active = await getActiveQuranDataset();
      expect(active?.structure.ayat).toHaveLength(6236);
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  }, 60_000);

  it('keeps one publisher active and releases the lease after a failure', async () => {
    let interrupt!: (error: Error) => void;
    let markStarted!: () => void;
    const publishing = new Promise<void>((_resolve, reject) => {
      interrupt = reject;
    });
    const started = new Promise<void>((resolve) => {
      markStarted = resolve;
    });
    const first = withQuranImportLease(() => {
      markStarted();
      return publishing;
    });
    const result = expect(first).rejects.toThrow('interrupted import');
    await started;
    const second = vi.fn().mockResolvedValue('published');
    try {
      await expect(withQuranImportLease(second)).rejects.toMatchObject({
        statusCode: 409,
      });
      expect(second).not.toHaveBeenCalled();
    } finally {
      interrupt(new Error('interrupted import'));
      await result;
    }
    await expect(withQuranImportLease(second)).resolves.toBe('published');
  });

  it('recovers a lease left by a terminated importer after it expires', async () => {
    await QuranSyncRunModel.create({
      _id: 'quran-import',
      runId: 'terminated-import',
      startedAt: new Date(0),
      runningUntil: new Date(1),
    });
    await expect(withQuranImportLease(async () => 'published')).resolves.toBe(
      'published'
    );
    await expect(
      QuranSyncRunModel.findById('quran-import')
    ).resolves.toBeNull();
  });

  it('publishes Saheeh separately and keeps its active snapshot on failed refresh', async () => {
    const core = await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID).lean();
    const records = quranAyat.map(({ uuid, surahId, sno }) => ({
      resource_content_id: 20,
      verse_id: uuid,
      verse_key: `${surahId}:${sno}`,
      text: uuid === 1 ? 'Translation<sup foot_note=10>1</sup>' : 'Translation',
      foot_notes: uuid === 1 ? [{ id: 10, text: 'Footnote' }] : [],
    }));
    const stored = mongoose.connection.collection('quran_content');
    await stored.insertMany([
      { source: 'sahih', category: 'translation' },
      { source: 'test-other', category: 'translation' },
    ]);
    const client = {
      sync: vi
        .fn()
        .mockResolvedValueOnce({
          bootstrap: true,
          syncToken: 'sahih-first',
          mutations: [],
        })
        .mockResolvedValueOnce({
          bootstrap: true,
          syncToken: 'sahih-bad',
          mutations: [],
        })
        .mockResolvedValueOnce({
          bootstrap: false,
          syncToken: 'sahih-withdrawn',
          mutations: [
            { type: 'RESOURCE_DELETE', resource_group: 'translations' },
          ],
        }),
      snapshot: vi
        .fn()
        .mockResolvedValueOnce(records)
        .mockResolvedValueOnce(records.slice(1)),
      translationResources: vi.fn().mockResolvedValue({
        translations: [
          {
            id: 20,
            name: 'Saheeh International',
            author_name: 'Saheeh International',
          },
        ],
      }),
      chapterReciters: vi.fn(),
      chapterAudio: vi.fn(),
    };

    await expect(syncSahih(client)).resolves.toMatchObject({ ayat: 6236 });
    expect(client.sync).toHaveBeenCalledWith(undefined, 'translations:20');
    expect(client.snapshot).toHaveBeenCalledWith('translations', 20);
    expect(await stored.countDocuments()).toBe(1);
    await expect(getBookPage('sahih', { limit: 1 })).resolves.toMatchObject({
      data: [
        {
          uuid: 1,
          content: {
            text: 'Translation',
            footnotes: [{ id: 10, text: 'Footnote', marker: '1', offset: 11 }],
          },
        },
      ],
    });
    await expect(syncSahih(client)).rejects.toThrow(
      'Missing Saheeh International ayah'
    );
    expect(
      await QuranSyncStateModel.findById(SAHIH_SYNC_STATE_ID).lean()
    ).toMatchObject({ syncToken: 'sahih-first' });
    await expect(syncSahih(client)).resolves.toMatchObject({ withdrawn: true });
    await expect(getBookPage('sahih', { limit: 1 })).rejects.toMatchObject({
      statusCode: 503,
    });
    expect(
      await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID).lean()
    ).toEqual(core);
  }, 60_000);
});
