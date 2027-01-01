import { findBookWorkspaces } from '../services/file-ownership.service.js';
import { randomUUID } from 'node:crypto';
import { openSource } from '../services/open-source.service.js';
import AppError from '@muminbook/server/utils/AppError';
import { CONFLICT } from '@muminbook/server/constants/http';
import type { Request, Response } from 'express';
import { withRequestOwner } from '@muminbook/server/requestOwner';
import { createPassageCitationHandler } from '../controllers/citation.controller.js';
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

  it('limits passage backlinks to the current Suhuf and rejects foreign workspace IDs', async () => {
    const owner = new mongoose.Types.ObjectId();
    const other = new mongoose.Types.ObjectId();
    const fileId = new mongoose.Types.ObjectId().toHexString();
    const first = await SuhufModel.create({
      userId: owner,
      studyFileIds: [fileId],
    });
    const second = await SuhufModel.create({ userId: owner });
    const address = {
      kind: 'ayah',
      source: 'indopak',
      edition: 'fixture:1',
      passage: '1',
    };
    const item = { id: fileId, name: 'Notes', blockId: 'opening' };
    const findBacklinks = vi.fn(async () => [item]);
    const handle = createPassageCitationHandler({
      findBacklinks,
      resolvePassage: async () => ({
        citation: { address, label: 'Quran 1:1' },
        uuid: 1,
        title: 'Quran',
      }),
    });
    async function lookup(
      reader: mongoose.Types.ObjectId,
      workspaceId: mongoose.Types.ObjectId
    ) {
      const request = {
        query: {
          workspaceId: String(workspaceId),
          source: 'indopak',
          uuid: '1',
        },
      } as unknown as Request;
      const json = vi.fn();
      const next = vi.fn();
      const response = {
        status: vi.fn().mockReturnThis(),
        json,
        set: vi.fn(),
      } as unknown as Response;
      withRequestOwner(async () => reader)(request, response, vi.fn());
      await handle(request, response, next);
      return { json, next };
    }
    expect((await lookup(owner, first._id)).json).toHaveBeenCalledWith(
      expect.objectContaining({ files: [item] })
    );
    expect(findBacklinks).toHaveBeenCalledWith(owner, address, undefined, [
      fileId,
    ]);
    expect((await lookup(owner, second._id)).json).toHaveBeenCalledWith(
      expect.objectContaining({ files: [] })
    );
    expect((await lookup(other, first._id)).next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404 })
    );
    expect(findBacklinks).toHaveBeenCalledTimes(1);
  });

  it('preserves trashed files and removes permanently deleted files from every owned workspace', async () => {
    const userId = new mongoose.Types.ObjectId();
    const otherUserId = new mongoose.Types.ObjectId();
    const fileId = String(new mongoose.Types.ObjectId());
    const fileTabId = `file:${fileId}`;
    const positionKey = Buffer.from(JSON.stringify(['file', fileId])).toString(
      'hex'
    );
    const connectionPosition = Buffer.from(
      JSON.stringify(['connections', 'file', fileId])
    ).toString('hex');
    const book = {
      id: 'book:sahih',
      source: 'sahih',
      fileType: FileType.Reading,
    };
    const config = {
      positions: {
        [positionKey]: { id: 'line-1', offset: 10 },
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
    expect((await SuhufModel.findById(second._id))?.config.positions).toEqual(
      {}
    );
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
            source: fileId,
            activeTabId: `file:${fileId}`,
            tabs: [
              { id: `file:${fileId}`, source: fileId, fileType: FileType.User },
            ],
          },
        ],
      },
    });
    const resolved = await resolveWorkspaceFiles(
      workspace,
      async () => new Map()
    );
    expect(resolved?.config.panels).toEqual([
      {
        direction: Direction.Right,
        active: true,
        fileType: FileType.None,
        tabs: [],
        activeTabId: null,
      },
    ]);
    expect((await SuhufModel.findById(workspace._id))?.config).toEqual(
      resolved?.config
    );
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

  it('clears the selected reading and removes retired book tabs while preserving personal files', async () => {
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
            activeTabId: book.id,
            tabs: [book],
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
      activeTabId: book.id,
      tabs: [],
    });
    expect(result?.config.panels[1]).toMatchObject({
      direction: Direction.Right,
      activeTabId: retained.id,
      tabs: [file, retained],
    });
  });

  it('persists independent bookmarks in each Suhuf and prevents cross-workspace edits', async () => {
    await SuhufAnnotationModel.init();
    const reader = new mongoose.Types.ObjectId();
    const other = new mongoose.Types.ObjectId();
    const first = await SuhufModel.create({ userId: reader });
    const second = await SuhufModel.create({ userId: reader });
    const foreign = await SuhufModel.create({ userId: other });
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
    const save = async (
      owner: mongoose.Types.ObjectId,
      workspaceId: string
    ) => {
      const { request, response, next, json } = context(owner, {
        body: { source: 'indopak', passage: 1 },
        query: { workspaceId },
      });
      await createBookmarkHandler(resolvePassage)(request, response, next);
      expect(next).not.toHaveBeenCalled();
      return String(json.mock.lastCall?.[0]._id);
    };
    const id = await save(reader, String(first._id));
    expect(await save(reader, String(first._id))).toBe(id);
    const secondId = await save(reader, String(second._id));
    expect(secondId).not.toBe(id);
    const list = context(other, {
      query: { type: 'bookmark', workspaceId: String(foreign._id) },
    });
    await listAnnotationsHandler(resolvePassage)(
      list.request,
      list.response,
      list.next
    );
    expect(list.json).toHaveBeenCalledWith({ items: [], nextCursor: null });
    expect(await save(other, String(foreign._id))).not.toBe(id);

    for (const [owner, workspace] of [
      [other, first],
      [reader, second],
      [reader, first],
    ] as const) {
      const remove = context(owner, {
        params: { id },
        query: { workspaceId: String(workspace._id) },
      });
      await deleteAnnotationHandler(
        remove.request,
        remove.response,
        remove.next
      );
      if (owner === other || workspace === second)
        expect(remove.next).toHaveBeenCalled();
      else expect(remove.json).toHaveBeenCalledWith({ deleted: true });
    }
    expect(await SuhufAnnotationModel.findById(id)).toBeNull();
    expect(await SuhufAnnotationModel.findById(secondId)).not.toBeNull();
  });

  it('merges reading preferences within a Suhuf and removes them on account deletion', async () => {
    const reader = new mongoose.Types.ObjectId();
    const other = new mongoose.Types.ObjectId();
    const first = await SuhufModel.create({ userId: reader });
    const second = await SuhufModel.create({ userId: reader });
    const foreign = await SuhufModel.create({ userId: other });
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
      { owner: reader, workspaceId: first._id, ...annotation },
      { owner: other, workspaceId: foreign._id, ...annotation },
    ]);
    expect(await getQuranReadingPreferences(reader, String(first._id))).toEqual(
      {}
    );

    await saveQuranReadingPreferences(reader, String(first._id), {
      juz: '#165c96',
    });
    await Promise.all([
      saveQuranReadingPreferences(reader, String(first._id), {
        manzil: '#c08020',
        readingTextScale: { ar: 120 },
      }),
      saveQuranReadingPreferences(reader, String(first._id), {
        hizb: '#854ac0',
        readingTextScale: { en: 90 },
      }),
      saveQuranReadingPreferences(reader, String(first._id), {
        recordingSetId: '174',
      }),
      saveQuranReadingPreferences(reader, String(first._id), {
        connectionTextScale: { ar: 80 },
      }),
      saveQuranReadingPreferences(reader, String(first._id), {
        connectionTextScale: { en: 130 },
      }),
      saveQuranReadingPreferences(other, String(foreign._id), {
        juz: '#339933',
      }),
    ]);

    expect(await getQuranReadingPreferences(reader, String(first._id))).toEqual(
      {
        juz: '#165c96',
        manzil: '#c08020',
        hizb: '#854ac0',
        recordingSetId: '174',
        readingTextScale: { ar: 120, en: 90 },
        connectionTextScale: { ar: 80, en: 130 },
      }
    );
    expect(
      await getQuranReadingPreferences(reader, String(second._id))
    ).toEqual({});
    await deleteOwnedSuhufData(reader);
    expect(await SuhufAnnotationModel.countDocuments({ owner: reader })).toBe(
      0
    );
    expect(await SuhufAnnotationModel.countDocuments({ owner: other })).toBe(1);
    await expect(
      getQuranReadingPreferences(reader, String(first._id))
    ).rejects.toThrow('Suhuf not found');
    expect(
      await getQuranReadingPreferences(other, String(foreign._id))
    ).toEqual({ juz: '#339933' });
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
