import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { withRequestOwner } from '@muminbook/server/requestOwner';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import Direction from '../direction.js';
import FileType from '../fileType.js';
import SuhufModel from '../models/suhuf.model.js';
import {
  configSuhufHandler,
  getSuhufHandler,
} from '../controllers/suhuf.controller.js';
import { detachReadingSource } from '../services/workspace.service.js';
import { deleteOwnedSuhufData } from '../services/account-workspaces.service.js';
import { getChapterRecitation } from '../services/chapter-recitation.service.js';
import {
  getQuranReadingPreferences,
  saveQuranReadingPreferences,
} from '../services/quran-reading-preferences.service.js';

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;

describe.skipIf(!mongoUri)('book retirement with pane tabs', () => {
  beforeAll(async () => {
    await mongoose.connect(mongoUri!, {
      dbName: `muminbook_suhuf_test_${randomUUID().replace(/-/g, '')}`,
    });
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('drops a legacy toolbar value from workspace reads and the next config save', async () => {
    const userId = new mongoose.Types.ObjectId();
    const { _id } = await SuhufModel.create({
      userId,
      config: { layout: { isSplit: true, showReadingToolbars: false } },
    });
    const request = { params: { id: String(_id) } } as Request;
    const json = vi.fn();
    const response = {
      status: vi.fn().mockReturnThis(),
      json,
    } as unknown as Response;
    const next = vi.fn();
    withRequestOwner(async () => userId)(request, response, next);

    await getSuhufHandler(request, response, next);
    expect(json.mock.lastCall?.[0].config.layout).toEqual({ isSplit: true });

    request.body = {
      layout: { showReadingToolbars: false, sidebarWidth: 240 },
    };
    await configSuhufHandler(request, response, next);
    expect(json.mock.lastCall?.[0].config.layout).toEqual({
      isSplit: true,
      sidebarWidth: 240,
    });
    expect((await SuhufModel.findById(_id).lean())?.config.layout).toEqual({
      isSplit: true,
      sidebarWidth: 240,
    });
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('rejects workspace reads and config updates from a different owner', async () => {
    const { _id } = await SuhufModel.create({
      userId: new mongoose.Types.ObjectId(),
      config: { layout: { isSplit: true } },
    });
    const request = {
      params: { id: String(_id) },
      body: { layout: { isSplit: false } },
    } as Request;
    const status = vi.fn();
    const response = { status } as unknown as Response;
    const owner = new mongoose.Types.ObjectId();
    withRequestOwner(async () => owner)(request, response, vi.fn());

    for (const handler of [getSuhufHandler, configSuhufHandler]) {
      const next = vi.fn();
      await handler(request, response, next);
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 404 })
      );
    }
    expect(status).not.toHaveBeenCalled();
    expect((await SuhufModel.findById(_id).lean())?.config.layout).toEqual({
      isSplit: true,
    });
  });

  it('stores folder changes independently and restores closed and open states on read', async () => {
    const userId = new mongoose.Types.ObjectId();
    const { _id } = await SuhufModel.create({ userId });
    const parent = new mongoose.Types.ObjectId().toHexString();
    const child = new mongoose.Types.ObjectId().toHexString();
    const request = { params: { id: String(_id) } } as Request;
    const json = vi.fn();
    const response = {
      status: vi.fn().mockReturnThis(),
      json,
    } as unknown as Response;
    const next = vi.fn();
    withRequestOwner(async () => userId)(request, response, next);

    for (const fileTreeFolders of [
      { [parent]: true },
      { [child]: true },
      { [parent]: false },
    ]) {
      request.body = { fileTreeFolders };
      await configSuhufHandler(request, response, next);
    }
    await getSuhufHandler(request, response, next);
    expect(json).toHaveBeenCalledTimes(4);
    expect(json.mock.lastCall?.[0].config.fileTreeFolders).toEqual({
      [parent]: false,
      [child]: true,
    });
    expect(json.mock.lastCall?.[0].config.panels).toHaveLength(2);
  });

  it('clears old active readings and removes retired book tabs while preserving personal files', async () => {
    const book = {
      id: 'book:retired',
      source: 'retired',
      fileType: FileType.Reading,
    };
    const file = {
      id: 'file:retired',
      source: 'retired',
      fileType: FileType.User,
      name: 'Retired notes.txt',
    };
    const retained = {
      id: 'book:retained',
      source: 'retained',
      fileType: FileType.Reading,
    };
    const { _id } = await SuhufModel.create({
      userId: new mongoose.Types.ObjectId(),
      config: {
        panels: [
          {
            direction: Direction.Left,
            active: true,
            fileType: FileType.Reading,
            source: 'retired',
            scrollPosition: 100,
          },
          {
            direction: Direction.Right,
            active: false,
            ...retained,
            activeTabId: retained.id,
            tabs: [book, file, retained],
          },
        ],
      },
    });

    await detachReadingSource('retired');
    await detachReadingSource('retired');

    const result = await SuhufModel.findById(_id).lean();
    expect(result?.config.panels[0]).toEqual({
      direction: Direction.Left,
      active: true,
      fileType: FileType.None,
    });
    expect(result?.config.panels[1]).toMatchObject({
      direction: Direction.Right,
      activeTabId: retained.id,
      tabs: [file, retained],
    });
  });

  it('merges Quran colors per reader and removes them when the account is deleted', async () => {
    const reader = new mongoose.Types.ObjectId();
    const other = new mongoose.Types.ObjectId();
    expect(await getQuranReadingPreferences(reader)).toEqual({});

    await saveQuranReadingPreferences(reader, { juz: '#165c96' });
    await Promise.all([
      saveQuranReadingPreferences(reader, { manzil: '#c08020' }),
      saveQuranReadingPreferences(reader, { hizb: '#854ac0' }),
      saveQuranReadingPreferences(reader, {
        recordingSetId: 'al-husary-murattal',
      }),
      saveQuranReadingPreferences(other, { juz: '#339933' }),
    ]);

    expect(await getQuranReadingPreferences(reader)).toEqual({
      juz: '#165c96',
      manzil: '#c08020',
      hizb: '#854ac0',
      recordingSetId: 'al-husary-murattal',
    });
    await deleteOwnedSuhufData(reader);
    expect(await getQuranReadingPreferences(reader)).toEqual({});
    expect(await getQuranReadingPreferences(other)).toEqual({ juz: '#339933' });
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
        getChapterRecitation('alafasy-murattal', 1, read),
        getChapterRecitation('alafasy-murattal', 1, read),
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
      (await getChapterRecitation('alafasy-murattal', 1, read))?.timings[1]
        .words
    ).toBeUndefined();
    expect(read).toHaveBeenCalledTimes(1);
    await expect(
      getChapterRecitation('al-husary-murattal', 1, read)
    ).resolves.toMatchObject({ providerFileId: 6 });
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
    await expect(
      getChapterRecitation('alafasy-murattal', 3, read)
    ).rejects.toThrow('Invalid recitation audio URL');
    await expect(
      getChapterRecitation('alafasy-murattal', 3, read)
    ).resolves.toMatchObject({ providerFileId: 1, timings: [] });
  });
});
