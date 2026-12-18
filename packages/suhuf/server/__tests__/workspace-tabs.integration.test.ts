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
import {
  detachDeletedFiles,
  resolveWorkspaceFiles,
} from '../services/workspace-files.service.js';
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

  it('preserves trashed files and removes permanently deleted files from every owned workspace', async () => {
    const userId = new mongoose.Types.ObjectId();
    const otherUserId = new mongoose.Types.ObjectId();
    const fileId = String(new mongoose.Types.ObjectId());
    const fileTabId = `file:${fileId}`;
    const positionKey = Buffer.from(JSON.stringify(['file', fileId])).toString(
      'hex'
    );
    const legacyPosition = Buffer.from(
      JSON.stringify(['left', 'file', fileId])
    ).toString('hex');
    const book = {
      id: 'book:sahih',
      source: 'sahih',
      fileType: FileType.Reading,
    };
    const config = {
      layout: {
        fileTabs: [{ id: fileId, name: 'Draft.txt' }],
        activeFileTab: fileId,
      },
      positions: {
        [positionKey]: { id: 'line-1', offset: 10 },
        [legacyPosition]: { id: 'line-2', offset: 20 },
      },
      panels: [
        {
          direction: Direction.Left,
          active: true,
          fileType: FileType.User,
          source: fileId,
          activeTabId: fileTabId,
          tabs: [
            book,
            { id: fileTabId, source: fileId, fileType: FileType.User },
          ],
        },
      ],
    };
    const [first, second, other] = await SuhufModel.create([
      { userId, config },
      { userId, config: { ...config, panels: [] } },
      { userId: otherUserId, config },
    ]);
    const trashed = await resolveWorkspaceFiles(
      first,
      async () => new Map([[fileId, true]])
    );
    expect(trashed?.unavailableFileIds).toEqual([fileId]);
    expect((await SuhufModel.findById(first._id))?.config).toEqual(config);
    const restored = await resolveWorkspaceFiles(
      first,
      async () => new Map([[fileId, false]])
    );
    expect(restored?.unavailableFileIds).toEqual([]);
    expect(restored?.config.panels[0].activeTabId).toBe(fileTabId);

    await detachDeletedFiles(userId, [fileId]);
    await detachDeletedFiles(userId, [fileId]);
    const saved = await SuhufModel.findById(first._id);
    expect(saved?.config.panels[0]).toMatchObject({
      activeTabId: book.id,
      fileType: FileType.Reading,
      source: book.source,
      tabs: [book],
    });
    expect(saved?.config.positions).toEqual({});
    expect((await SuhufModel.findById(second._id))?.config.layout).toEqual({
      fileTabs: [],
      activeFileTab: null,
    });
    expect((await SuhufModel.findById(other._id))?.config).toEqual(config);
  });

  it('repairs deleted-file entries when reopening a workspace after an interrupted cleanup', async () => {
    const fileId = String(new mongoose.Types.ObjectId());
    const workspace = await SuhufModel.create({
      userId: new mongoose.Types.ObjectId(),
      config: {
        panels: [
          {
            direction: Direction.Right,
            active: true,
            fileType: FileType.User,
            fileId,
          },
        ],
      },
    });
    const resolved = await resolveWorkspaceFiles(
      workspace,
      async () => new Map()
    );
    expect(resolved?.config.panels).toEqual([
      { direction: Direction.Right, active: true, fileType: FileType.None },
    ]);
    expect((await SuhufModel.findById(workspace._id))?.config).toEqual(
      resolved?.config
    );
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

  it('accepts five saved tabs across both panes and rejects a sixth', async () => {
    const userId = new mongoose.Types.ObjectId();
    const { _id } = await SuhufModel.create({ userId });
    const panel = (direction: Direction, size: number) => ({
      direction,
      active: direction === Direction.Left,
      fileType: FileType.User,
      tabs: Array.from({ length: size }, (_, index) => ({
        id: `${direction}-${index}`,
        fileType: FileType.User,
      })),
    });
    const panels = [panel(Direction.Left, 3), panel(Direction.Right, 2)];
    const request = {
      params: { id: String(_id) },
      body: { panels },
    } as Request;
    const json = vi.fn();
    const response = {
      status: vi.fn().mockReturnThis(),
      json,
    } as unknown as Response;
    withRequestOwner(async () => userId)(request, response, vi.fn());
    const next = vi.fn();
    await configSuhufHandler(request, response, next);
    expect(next).not.toHaveBeenCalled();
    expect(json).toHaveBeenCalledOnce();

    request.body = { panels: [panels[0], panel(Direction.Right, 3)] };
    await configSuhufHandler(request, response, next);
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 409 })
    );
    expect((await SuhufModel.findById(_id).lean())?.config.panels).toEqual(
      panels
    );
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
        recordingSetId: '174',
      }),
      saveQuranReadingPreferences(other, { juz: '#339933' }),
    ]);

    expect(await getQuranReadingPreferences(reader)).toEqual({
      juz: '#165c96',
      manzil: '#c08020',
      hizb: '#854ac0',
      recordingSetId: '174',
    });
    await deleteOwnedSuhufData(reader);
    expect(await getQuranReadingPreferences(reader)).toEqual({});
    expect(await getQuranReadingPreferences(other)).toEqual({ juz: '#339933' });
  });
});
