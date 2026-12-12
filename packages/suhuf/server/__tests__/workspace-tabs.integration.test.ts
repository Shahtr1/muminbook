import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import Direction from '../direction.js';
import FileType from '../fileType.js';
import SuhufModel from '../models/suhuf.model.js';
import { detachReadingSource } from '../services/workspace.service.js';
import { deleteOwnedSuhufData } from '../services/account-workspaces.service.js';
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
      saveQuranReadingPreferences(other, { juz: '#339933' }),
    ]);

    expect(await getQuranReadingPreferences(reader)).toEqual({
      juz: '#165c96',
      manzil: '#c08020',
      hizb: '#854ac0',
    });
    await deleteOwnedSuhufData(reader);
    expect(await getQuranReadingPreferences(reader)).toEqual({});
    expect(await getQuranReadingPreferences(other)).toEqual({ juz: '#339933' });
  });
});
