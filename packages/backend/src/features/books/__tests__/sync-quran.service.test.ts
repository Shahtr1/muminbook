import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  QURAN_SYNC_STATE_ID,
  QuranSyncStateModel,
  SyncedQuranAyahModel,
} from '../models/quran-sync.model.js';
import initQuran from '../seed/initQuran.js';
import { buildSyncedQuranDataset } from '../services/build-synced-quran-dataset.service.js';
import { getActiveQuranDataset } from '../services/get-active-quran-dataset.service.js';
import { getBundledQuranStructure } from '../services/quran-source.js';
import { syncQuran } from '../services/sync-quran.service.js';
import {
  getQuranSyncStatus,
  startQuranSync,
} from '../services/manage-quran-sync.service.js';

function coreRecords() {
  const chapters = new Map<number, number>();
  const records = getBundledQuranStructure().flatMap((ayah) => {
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
  const { ayahs, invalidAudioSegments } = buildSyncedQuranDataset(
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

  expect(ayahs).toHaveLength(6236);
  expect(ayahs[0]).toMatchObject({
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
  expect(ayahs[1].audioUrl).toBeUndefined();
  expect(invalidAudioSegments).toBe(2);
});

it('rejects the dataset when an IndoPak word is missing', () => {
  const incomplete = coreRecords().filter((_, index) => index !== 1);
  expect(() => buildSyncedQuranDataset(incomplete, [])).toThrow(
    'Incomplete IndoPak word sequence at 1:1.'
  );
});

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;

describe.skipIf(!mongoUri)('Quran refresh against MongoDB', () => {
  const dbName = `muminbook_quran_test_${randomUUID().replace(/-/g, '')}`;

  beforeAll(async () => {
    await mongoose.connect(mongoUri!, { dbName });
    await initQuran();
  });

  afterAll(async () => {
    if (mongoose.connection.name === dbName)
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('publishes complete ayahs with their checkpoint and preserves them on failure', async () => {
    const client = {
      sync: vi
        .fn<Parameters<typeof syncQuran>[0]['sync']>()
        .mockResolvedValueOnce({
          mutations: [],
          syncToken: 'first',
          bootstrap: true,
        })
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
        .mockResolvedValueOnce(coreRecords())
        .mockResolvedValue([]),
    };

    await expect(getActiveQuranDataset()).resolves.toBeUndefined();
    await expect(syncQuran(client)).resolves.toMatchObject({ ayahs: 6236 });
    const state =
      await QuranSyncStateModel.findById(QURAN_SYNC_STATE_ID).lean();
    expect(state?.syncToken).toBe('first');
    const active = await getActiveQuranDataset();
    expect(active?.structure.ayahs).toHaveLength(6236);
    expect(active?.counts.juz).toHaveLength(30);
    await expect(getActiveQuranDataset()).resolves.toBe(active);

    await expect(syncQuran(client)).resolves.toMatchObject({ changed: false });
    expect(client.sync).toHaveBeenLastCalledWith('first');
    expect(client.snapshot).toHaveBeenCalledTimes(2);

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
  }, 30_000);

  it('marks an overdue check and permits one manual refresh at a time', async () => {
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
        .mockResolvedValueOnce(
          Response.json({
            sync: {
              has_more: false,
              next_page_url: null,
              next_sync_token: 'refreshed',
              mutations: [],
            },
          })
        )
    );
    try {
      await expect(getQuranSyncStatus()).resolves.toMatchObject({ due: true });
      await startQuranSync();
      await expect(getQuranSyncStatus()).resolves.toMatchObject({
        running: true,
      });
      await expect(startQuranSync()).rejects.toMatchObject({ statusCode: 409 });
      completeTokenRequest(Response.json({ access_token: 'test-token' }));
      await vi.waitFor(async () => {
        await expect(getQuranSyncStatus()).resolves.toMatchObject({
          due: false,
          running: false,
          lastResult: 'current',
        });
      });
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });
});
