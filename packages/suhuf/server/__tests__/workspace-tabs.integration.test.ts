import { findBookWorkspaces } from '../services/file-ownership.service.js';
import { randomUUID } from 'node:crypto';
import { openSource } from '../services/open-source.service.js';
import { initializeFileOwnership } from '../services/initialize-file-ownership.service.js';
import AppError from '@muminbook/server/utils/AppError';
import { CONFLICT } from '@muminbook/server/constants/http';
import type { Request, Response } from 'express';
import { withRequestOwner } from '@muminbook/server/requestOwner';
import mongoose from 'mongoose';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import Direction from '../direction.js';
import FileType from '../fileType.js';
import SuhufModel from '../models/suhuf.model.js';
import { SuhufAnnotationModel } from '../models/annotation.model.js';
import {
  createBookmarkHandler,
  deleteAnnotationHandler,
  listAnnotationsHandler,
} from '../controllers/annotation.controller.js';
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
    await SuhufModel.init();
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
    const connectionPosition = Buffer.from(
      JSON.stringify(['connections', 'file', fileId])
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
      connectionTargets: {
        [connectionPosition]: {
          kind: 'file' as const,
          blockId: '00000000-0000-4000-8000-000000000001',
        },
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
    expect(saved?.config.connectionTargets).toEqual({});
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

  it('persists one bookmark per owner and passage and protects it from other accounts', async () => {
    await SuhufAnnotationModel.init();
    const reader = new mongoose.Types.ObjectId();
    const other = new mongoose.Types.ObjectId();
    const resolvePassage = async () => ({
      citation: {
        address: {
          source: 'indopak',
          edition: 'fixture:1',
          kind: 'ayah',
          passage: '1',
        },
        label: 'Quran 1:1',
      },
    });
    function context(owner: mongoose.Types.ObjectId, fields: Partial<Request>) {
      const request = fields as Request;
      const json = vi.fn();
      const response = {
        status: vi.fn().mockReturnThis(),
        set: vi.fn(),
        json,
      } as unknown as Response;
      const next = vi.fn();
      withRequestOwner(async () => owner)(request, response, vi.fn());
      return { request, response, next, json };
    }
    const save = async (owner: mongoose.Types.ObjectId) => {
      const { request, response, next, json } = context(owner, {
        body: { source: 'indopak', passage: 1 },
      });
      await createBookmarkHandler(resolvePassage)(request, response, next);
      expect(next).not.toHaveBeenCalled();
      return String(json.mock.lastCall?.[0]._id);
    };
    const id = await save(reader);
    expect(await save(reader)).toBe(id);
    const list = context(other, { query: { type: 'bookmark' } });
    await listAnnotationsHandler(resolvePassage)(
      list.request,
      list.response,
      list.next
    );
    expect(list.json).toHaveBeenCalledWith({ items: [], nextCursor: null });
    expect(await save(other)).not.toBe(id);

    for (const owner of [other, reader]) {
      const remove = context(owner, { params: { id } });
      await deleteAnnotationHandler(
        remove.request,
        remove.response,
        remove.next
      );
      if (owner === other) expect(remove.next).toHaveBeenCalled();
      else expect(remove.json).toHaveBeenCalledWith({ deleted: true });
    }
    expect(await SuhufAnnotationModel.findById(id)).toBeNull();
  });

  it('merges reading preferences per account and removes them on account deletion', async () => {
    const reader = new mongoose.Types.ObjectId();
    const other = new mongoose.Types.ObjectId();
    const annotation = {
      source: 'sahih',
      edition: 'fixture:1',
      kind: 'ayah',
      passage: '1',
      uuid: 1,
      label: 'Saheeh International · 1:1',
      selectedText: 'In the name',
      offset: 0,
      color: 'yellow',
      comment: 'A private question',
    } as const;
    await SuhufAnnotationModel.create([
      { owner: reader, ...annotation },
      { owner: other, ...annotation },
    ]);
    expect(await getQuranReadingPreferences(reader)).toEqual({});

    await saveQuranReadingPreferences(reader, { juz: '#165c96' });
    await Promise.all([
      saveQuranReadingPreferences(reader, {
        manzil: '#c08020',
        readingTextScale: { ar: 120 },
      }),
      saveQuranReadingPreferences(reader, {
        hizb: '#854ac0',
        readingTextScale: { en: 90 },
      }),
      saveQuranReadingPreferences(reader, {
        recordingSetId: '174',
      }),
      saveQuranReadingPreferences(reader, { connectionTextScale: { ar: 80 } }),
      saveQuranReadingPreferences(reader, { connectionTextScale: { en: 130 } }),
      saveQuranReadingPreferences(other, { juz: '#339933' }),
    ]);

    expect(await getQuranReadingPreferences(reader)).toEqual({
      juz: '#165c96',
      manzil: '#c08020',
      hizb: '#854ac0',
      recordingSetId: '174',
      readingTextScale: { ar: 120, en: 90 },
      connectionTextScale: { ar: 80, en: 130 },
    });
    await deleteOwnedSuhufData(reader);
    expect(await SuhufAnnotationModel.countDocuments({ owner: reader })).toBe(
      0
    );
    expect(await SuhufAnnotationModel.countDocuments({ owner: other })).toBe(1);
    expect(await getQuranReadingPreferences(reader)).toEqual({});
    expect(await getQuranReadingPreferences(other)).toEqual({ juz: '#339933' });
  });
  it('atomically permits one account workspace per file across simultaneous requests', async () => {
    const userId = new mongoose.Types.ObjectId();
    const fileId = new mongoose.Types.ObjectId().toHexString();
    const states = async () => new Map([[fileId, false]]);
    const createWindow = vi.fn(async () => new mongoose.Types.ObjectId());
    const results = await Promise.allSettled(
      Array.from({ length: 4 }, () =>
        openSource(
          userId,
          { kind: 'file', source: fileId },
          createWindow,
          states
        )
      )
    );
    const winners = results.flatMap((result) =>
      result.status === 'fulfilled' ? [result.value.suhufId] : []
    );
    expect(winners.length).toBeGreaterThan(0);
    expect(new Set(winners).size).toBe(1);
    for (const result of results)
      if (result.status === 'rejected')
        expect(result.reason).toMatchObject({ statusCode: 409 });
    expect(await SuhufModel.countDocuments({ userId, fileIds: fileId })).toBe(
      1
    );
    expect(createWindow).toHaveBeenCalledTimes(1);
    const other = await openSource(
      new mongoose.Types.ObjectId(),
      { kind: 'file', source: fileId },
      createWindow,
      states
    );
    expect(other.suhufId).not.toBe(winners[0]);
  });

  it('releases claims on tab close and workspace deletion, and cannot resurrect a deleted workspace', async () => {
    const userId = new mongoose.Types.ObjectId();
    const fileId = new mongoose.Types.ObjectId().toHexString();
    const open = () =>
      openSource(
        userId,
        { kind: 'file', source: fileId },
        async () => new mongoose.Types.ObjectId(),
        async () => new Map([[fileId, false]])
      );
    const first = await open();
    await SuhufModel.updateOne(
      { _id: first.suhufId },
      { $set: { 'config.panels': [], fileIds: [] } }
    );
    const second = await open();
    expect(second.suhufId).not.toBe(first.suhufId);
    await SuhufModel.deleteOne({ _id: second.suhufId, userId });
    const request = {
      params: { id: second.suhufId },
      body: { panels: [] },
    } as unknown as Request;
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;
    withRequestOwner(async () => userId)(request, response, vi.fn());
    const next = vi.fn();
    await configSuhufHandler(request, response, next);
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404 })
    );
    expect(await SuhufModel.findById(second.suhufId)).toBeNull();
    const third = await open();
    expect(third.existing).toBe(false);
    expect(await SuhufModel.findById(first.suhufId)).not.toBeNull();
  });

  it('cleans up a new claim if the window limit rejects its window', async () => {
    const userId = new mongoose.Types.ObjectId();
    const fileId = new mongoose.Types.ObjectId().toHexString();
    await expect(
      openSource(
        userId,
        { kind: 'file', source: fileId },
        async () => {
          throw new AppError(CONFLICT, 'Window limit');
        },
        async () => new Map([[fileId, false]])
      )
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(await SuhufModel.countDocuments({ userId })).toBe(0);
  });
  it('rejects a delayed pane save after another device has closed the file tab', async () => {
    const userId = new mongoose.Types.ObjectId();
    const fileId = new mongoose.Types.ObjectId().toHexString();
    const opened = await openSource(
      userId,
      { kind: 'file', source: fileId },
      async () => new mongoose.Types.ObjectId(),
      async () => new Map([[fileId, false]])
    );
    const original = await SuhufModel.findById(opened.suhufId).orFail();
    const request = {
      params: { id: opened.suhufId },
      body: { panels: [], tabsRevision: original.tabsRevision },
    } as unknown as Request;
    const response = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;
    withRequestOwner(async () => userId)(request, response, vi.fn());
    const next = vi.fn();
    await configSuhufHandler(request, response, next);
    expect(next).not.toHaveBeenCalled();
    request.body = {
      panels: original.config.panels,
      tabsRevision: original.tabsRevision,
    };
    await configSuhufHandler(request, response, next);
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 409 })
    );
    const current = await SuhufModel.findById(opened.suhufId).orFail();
    expect(current.config.panels).toEqual([]);
    expect(current.fileIds).toEqual([]);
    expect(current.tabsRevision).toBe(1);
  });

  it('establishes saved file claims at startup without deleting documents or their saved cursors', async () => {
    const userId = new mongoose.Types.ObjectId();
    const fileId = new mongoose.Types.ObjectId().toHexString();
    const config = {
      panels: [
        {
          direction: Direction.Left,
          active: true,
          fileType: FileType.User,
          source: fileId,
          activeTabId: `file:${fileId}`,
          tabs: [
            { id: `file:${fileId}`, source: fileId, fileType: FileType.User },
          ],
        },
      ],
      positions: { saved: { id: 'paragraph', offset: 2 } },
    };
    const first = await SuhufModel.create({ userId, config });
    const targetKey = Buffer.from(
      JSON.stringify(['connections', 'file', fileId])
    ).toString('hex');
    const connectionTargets = {
      [targetKey]: {
        kind: 'file' as const,
        blockId: '00000000-0000-4000-8000-000000000001',
      },
    };
    const second = await SuhufModel.create({
      userId,
      config: { ...config, connectionTargets },
    });
    await SuhufModel.collection.updateMany(
      { _id: { $in: [first._id, second._id] } },
      { $unset: { ownershipVersion: '' } }
    );
    await initializeFileOwnership();
    expect((await SuhufModel.findById(first._id))?.fileIds).toEqual([fileId]);
    const duplicate = await SuhufModel.findById(second._id).orFail();
    expect(duplicate.fileIds).toEqual([]);
    expect(duplicate.config.panels[0].tabs).toEqual([]);
    expect(duplicate.config.positions).toEqual(config.positions);
    expect(duplicate.config.connectionTargets).toEqual(connectionTargets);
    await initializeFileOwnership();
    expect((await SuhufModel.findById(first._id))?.config).toEqual(config);
    expect(await SuhufModel.countDocuments({ userId })).toBe(2);
  });
  it('lists only owned, ready workspaces with the selected book, across both panes', async () => {
    const userId = new mongoose.Types.ObjectId();
    const panel = (direction: Direction, fileType = FileType.Reading) => ({
      direction,
      active: false,
      fileType,
      source: 'sahih',
      tabs: [{ id: `${direction}:sahih`, fileType, source: 'sahih' }],
    });
    const left = await SuhufModel.create({
      userId,
      title: 'Left study',
      config: { panels: [panel(Direction.Left)] },
    });
    const right = await SuhufModel.create({
      userId,
      title: 'Right study',
      config: { panels: [panel(Direction.Right)] },
    });
    await SuhufModel.create({
      userId: new mongoose.Types.ObjectId(),
      config: { panels: [panel(Direction.Left)] },
    });
    await SuhufModel.create({
      userId,
      opening: true,
      config: { panels: [panel(Direction.Left)] },
    });
    await SuhufModel.create({
      userId,
      config: { panels: [panel(Direction.Left, FileType.User)] },
    });
    await SuhufModel.create({
      userId,
      config: { panels: [{ ...panel(Direction.Left), tabs: [] }] },
    });
    const listed = await findBookWorkspaces(userId, 'sahih');
    expect(new Set(listed.map(({ _id }) => String(_id)))).toEqual(
      new Set([String(left._id), String(right._id)])
    );
    expect(
      listed.every((item) =>
        Object.keys(item).every((key) => ['_id', 'title'].includes(key))
      )
    ).toBe(true);
  });
});
