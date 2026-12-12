import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import Direction from '../direction.js';
import FileType from '../fileType.js';
import SuhufModel from '../models/suhuf.model.js';
import { detachReadingSource } from '../services/workspace.service.js';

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
});
