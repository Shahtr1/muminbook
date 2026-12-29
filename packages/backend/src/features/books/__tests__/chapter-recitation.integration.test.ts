import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { QuranRecitationCatalogModel } from '../models/quran-recitation-catalog.model.js';
import { getChapterRecitation } from '../services/chapter-recitation.service.js';
import {
  refreshRecitationsIfDue,
  requireRecitationCatalog,
} from '../services/quran-recitation-catalog.service.js';

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;
describe.skipIf(!mongoUri)('shared chapter recordings', () => {
  const dbName = `muminbook_recitation_test_${randomUUID().replace(/-/g, '')}`;

  beforeAll(async () => {
    await mongoose.connect(mongoUri!, { dbName });
    vi.stubEnv('QF_CLIENT_ID', 'test-id');
    vi.stubEnv('QF_CLIENT_SECRET', 'test-secret');
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ access_token: 'test-token' }))
        .mockResolvedValueOnce(
          Response.json({
            reciters: [
              { id: 7, name: 'Mishary Rashid Alafasy', beta: false },
              { id: 174, name: 'Yasser ad-Dussary', beta: true },
            ].map((entry) => ({
              ...entry,
              style: { name: 'Murattal' },
              qirat: { name: 'Hafs' },
            })),
          })
        )
    );
    try {
      await expect(requireRecitationCatalog()).rejects.toMatchObject({
        statusCode: 503,
      });
      await refreshRecitationsIfDue();
      await expect(requireRecitationCatalog()).resolves.toMatchObject({
        sets: [{ id: '7' }, { id: '174', beta: true }],
      });
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });

  afterAll(async () => {
    if (mongoose.connection.name === dbName)
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it('caches recordings per set and keeps timings tied to their source', async () => {
    const read = vi.fn(async (reciter: number) => ({
      wordCounts: new Map([
        [1, 2],
        [2, 2],
      ]),
      response: {
        audio_file: {
          id: reciter,
          chapter_id: 1,
          audio_url: `https://audio.example.test/${reciter}.mp3`,
          timestamps: [
            {
              verse_key: '1:1',
              timestamp_from: 100,
              timestamp_to: 500,
              segments: [
                [1, 100, 200],
                [2, 200, 500],
              ],
            },
            {
              verse_key: '1:2',
              timestamp_from: 500,
              timestamp_to: 900,
              segments: [[2, 500, 900]],
            },
            { verse_key: '2:1', timestamp_from: 900, timestamp_to: 1500 },
          ],
        },
      },
    }));
    await expect(
      Promise.all([
        getChapterRecitation('7', 1, read),
        getChapterRecitation('7', 1, read),
      ])
    ).resolves.toMatchObject([
      {
        providerFileId: 7,
        timings: [
          {
            ayah: 1,
            words: [
              [1, 100, 200],
              [2, 200, 500],
            ],
          },
          { ayah: 2 },
        ],
      },
      { providerFileId: 7 },
    ]);
    expect(read).toHaveBeenCalledTimes(1);
    expect(
      (await getChapterRecitation('7', 1, read))?.timings[1].words
    ).toBeUndefined();
    expect(read).toHaveBeenCalledTimes(1);
    await expect(getChapterRecitation('174', 1, read)).resolves.toMatchObject({
      providerFileId: 174,
    });
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('does not cache a failed lookup and retries for the same recording', async () => {
    const read = vi
      .fn()
      .mockResolvedValueOnce({
        wordCounts: new Map(),
        response: {
          audio_file: {
            id: 1,
            chapter_id: 3,
            audio_url: 'http://audio.example.test/3.mp3',
          },
        },
      })
      .mockResolvedValueOnce({
        wordCounts: new Map(),
        response: {
          audio_file: {
            id: 1,
            chapter_id: 3,
            audio_url: 'https://audio.example.test/3.mp3',
          },
        },
      });
    await expect(getChapterRecitation('7', 3, read)).rejects.toThrow(
      'invalid audio URL'
    );
    await expect(getChapterRecitation('7', 3, read)).resolves.toMatchObject({
      providerFileId: 1,
      timings: [],
    });
  });
  it('refreshes catalog entries and reloads chapter metadata after publishing', async () => {
    const read = vi.fn(async () => ({
      wordCounts: new Map<number, number>(),
      response: {
        audio_file: {
          id: 7,
          chapter_id: 114,
          audio_url: 'https://audio.example.test/current.mp3',
        },
      },
    }));
    await getChapterRecitation('7', 114, read);
    const response = (
      entries: { id: number; name: string; beta: boolean; style?: string }[]
    ) =>
      Response.json({
        reciters: entries.map((entry) => ({
          ...entry,
          style: { name: entry.style ?? 'Murattal' },
          qirat: { name: 'Hafs' },
        })),
      });
    const token = () => Response.json({ access_token: 'quran-test-token' });
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(token())
      .mockResolvedValueOnce(
        response([
          { id: 7, name: 'Mishary Rashid Alafasy', beta: false },
          { id: 158, name: 'Abdullah Ali Jabir', beta: true },
          {
            id: 168,
            name: 'Al-Minshawi with kids',
            beta: false,
            style: 'Kids repeat',
          },
          { id: 12, name: 'Al-Husary', beta: false, style: 'Muallim' },
          { id: 173, name: 'Mishari Rashid al-`Afasy Streaming', beta: false },
          { id: 999, name: 'Another reciter Streaming', beta: false },
          { id: 1, name: 'Abdul Basit', beta: false, style: 'Mujawwad' },
        ])
      )
      .mockResolvedValueOnce(token())
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(token())
      .mockResolvedValueOnce(
        response([{ id: 158, name: 'Abdullah Ali Jabir', beta: false }])
      );
    vi.stubEnv('QF_CLIENT_ID', 'test-id');
    vi.stubEnv('QF_CLIENT_SECRET', 'test-secret');
    vi.stubGlobal('fetch', fetch);
    try {
      await refreshRecitationsIfDue();
      expect(fetch).not.toHaveBeenCalled();
      await QuranRecitationCatalogModel.updateOne(
        { _id: 'quran-foundation' },
        { $set: { syncedAt: new Date('2020-01-01') } }
      );
      await refreshRecitationsIfDue();
      const stored =
        await QuranRecitationCatalogModel.findById('quran-foundation').lean();
      expect(stored?.sets?.map(({ id }) => id)).toEqual(['7', '158', '1']);
      // Previously synced editions must also be excluded when serving the catalog.
      await QuranRecitationCatalogModel.updateOne(
        { _id: 'quran-foundation' },
        {
          $push: {
            sets: {
              id: '173',
              name: 'Alafasy Streaming',
              style: 'Murattal',
              beta: false,
            },
          },
        }
      );
      await expect(requireRecitationCatalog()).resolves.toMatchObject({
        sets: [
          { id: '7' },
          { id: '158', beta: true },
          { id: '1', style: 'Mujawwad' },
        ],
      });
      await expect(
        getChapterRecitation('168', 114, read)
      ).rejects.toMatchObject({ statusCode: 404 });
      await expect(
        getChapterRecitation('173', 114, read)
      ).rejects.toMatchObject({ statusCode: 404 });
      await expect(
        getChapterRecitation('174', 114, read)
      ).rejects.toMatchObject({ statusCode: 404 });
      await getChapterRecitation('7', 114, read);
      expect(read).toHaveBeenCalledTimes(2);
      await QuranRecitationCatalogModel.updateOne(
        { _id: 'quran-foundation' },
        { $set: { syncedAt: new Date('2020-01-01') } }
      );
      await expect(refreshRecitationsIfDue()).rejects.toThrow();
      await expect(requireRecitationCatalog()).resolves.toMatchObject({
        sets: [{ id: '7' }, { id: '158' }, { id: '1' }],
      });
      expect(fetch).toHaveBeenCalledTimes(4);
      await refreshRecitationsIfDue();
      await expect(requireRecitationCatalog()).resolves.toMatchObject({
        sets: [{ id: '158', beta: false }],
      });
    } finally {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    }
  });
});
