import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import {
  configSuhufHandler,
  createConfigSuhufHandler,
  createSuhufHandler,
  getSuhufHandler,
} from '../controllers/suhuf.controller.js';
import SuhufModel from '../models/suhuf.model.js';
import * as getUserIdUtil from '@muminbook/server/requestOwner';
import { CREATED, OK } from '@muminbook/server/constants/http';
import FileType from '../fileType.js';
import Direction from '../direction.js';

vi.mock('../models/suhuf.model');
vi.mock('@muminbook/server/requestOwner');

describe('workspace configuration', () => {
  const emptyTabGuard = {
    tabsRevision: { $eq: 0 },
    'config.panels': { $exists: false },
  };
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: any;
  let mockUserId: mongoose.Types.ObjectId;
  let mockSuhufId: mongoose.Types.ObjectId;

  beforeEach(() => {
    vi.clearAllMocks();

    mockUserId = new mongoose.Types.ObjectId();
    mockSuhufId = new mongoose.Types.ObjectId();

    mockRequest = {
      body: {},
      params: {},
    };

    mockResponse = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };

    mockNext = vi.fn();

    vi.mocked(getUserIdUtil.getUserId).mockResolvedValue(mockUserId);
    vi.mocked(SuhufModel.findOne).mockReturnValue({
      select: () => ({ lean: async () => ({ config: {} }) }),
    } as never);
  });

  it('creates a workspace with the numbered title sent by the launcher', async () => {
    mockRequest.body = { title: '  (1) Untitled Suhuf  ' };
    vi.mocked(SuhufModel.create).mockResolvedValue({
      _id: mockSuhufId,
    } as never);
    const windowId = new mongoose.Types.ObjectId();
    await createSuhufHandler(async () => windowId)(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(SuhufModel.create).toHaveBeenCalledWith({
      userId: mockUserId,
      title: '(1) Untitled Suhuf',
    });
    expect(mockResponse.status).toHaveBeenCalledWith(CREATED);
    expect(mockResponse.json).toHaveBeenCalledWith({
      suhufId: mockSuhufId,
      windowId,
    });
  });

  it.each(['\u200b', 'Title\u0000', 'x'.repeat(101)])(
    'rejects invalid workspace titles before creating a record',
    async (title) => {
      mockRequest.body = { title };
      await createSuhufHandler(vi.fn())(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );
      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
      expect(SuhufModel.create).not.toHaveBeenCalled();
    }
  );

  it('omits the old toolbar preference from an owned workspace response', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };
    const workspace = {
      _id: mockSuhufId,
      config: { layout: { isSplit: true } },
    };
    vi.mocked(SuhufModel.findOne).mockResolvedValue(workspace as any);

    await getSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(SuhufModel.findOne).toHaveBeenCalledWith({
      _id: { $eq: mockSuhufId },
      userId: mockUserId,
    });
    expect(mockResponse.json).toHaveBeenCalledWith(workspace);
  });

  it('should update suhuf layout configuration (dot notation)', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };

    mockRequest.body = {
      layout: {
        leftTab: 'notes',
        isLeftTabOpen: true,
        followRecitation: false,
        splitRatio: [60, 40],
      },
    };

    const updatedSuhuf = {
      _id: mockSuhufId,
      userId: mockUserId,
      config: {
        layout: mockRequest.body.layout,
        panels: [],
      },
    };

    vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue(
      updatedSuhuf as any
    );

    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(SuhufModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: { $eq: mockSuhufId.toString() }, userId: mockUserId },
      {
        $set: {
          'config.layout.leftTab': 'notes',
          'config.layout.isLeftTabOpen': true,
          'config.layout.followRecitation': false,
          'config.layout.splitRatio': [60, 40],
        },
      },
      { returnDocument: 'after' }
    );

    expect(mockResponse.status).toHaveBeenCalledWith(OK);
    expect(mockResponse.json).toHaveBeenCalledWith(updatedSuhuf);
  });

  it('saves a closed main reader footnotes setting without replacing other book settings', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };
    mockRequest.body = { readingFiles: { ab12: { footnotesOpen: false } } };
    const updatedSuhuf = {
      _id: mockSuhufId,
      config: {
        readingFiles: { ab12: { footnotesOpen: false, sidebarOpen: true } },
      },
    };
    vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue(
      updatedSuhuf as any
    );

    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(SuhufModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: { $eq: mockSuhufId.toString() }, userId: mockUserId },
      {
        $set: { 'config.readingFiles.ab12.footnotesOpen': false },
      },
      { returnDocument: 'after' }
    );
    expect(mockResponse.status).toHaveBeenCalledWith(OK);
    expect(mockResponse.json).toHaveBeenCalledWith(updatedSuhuf);
  });

  it('should update panels configuration', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };

    mockRequest.body = {
      panels: [
        {
          fileType: FileType.Reading,
          active: true,
          direction: Direction.Right,
        },
      ],
    };

    const updatedSuhuf = {
      _id: mockSuhufId,
      userId: mockUserId,
      config: {
        panels: mockRequest.body.panels,
        layout: {},
      },
    };

    vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue(
      updatedSuhuf as any
    );

    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(SuhufModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: { $eq: mockSuhufId.toString() },
        userId: mockUserId,
        ...emptyTabGuard,
      },
      {
        $set: {
          'config.panels': mockRequest.body.panels,
          fileIds: [],
        },
        $inc: { tabsRevision: 1 },
      },
      { returnDocument: 'after' }
    );

    expect(mockResponse.status).toHaveBeenCalledWith(OK);
  });

  it('should update both layout and panels', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };

    mockRequest.body = {
      layout: {
        isSplit: true,
      },
      panels: [
        {
          fileType: FileType.Reading,
          active: true,
          direction: Direction.Right,
        },
      ],
    };

    const updatedSuhuf = {
      _id: mockSuhufId,
      userId: mockUserId,
      config: mockRequest.body,
    };

    vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue(
      updatedSuhuf as any
    );

    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(SuhufModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: { $eq: mockSuhufId.toString() },
        userId: mockUserId,
        ...emptyTabGuard,
      },
      {
        $set: {
          'config.layout.isSplit': true,
          'config.panels': mockRequest.body.panels,
          fileIds: [],
        },
        $inc: { tabsRevision: 1 },
      },
      { returnDocument: 'after' }
    );

    expect(mockResponse.status).toHaveBeenCalledWith(OK);
  });

  it('should call next if suhuf not found', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };
    mockRequest.body = { layout: { isSplit: true } };

    vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue(null);

    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockNext).toHaveBeenCalled();
  });

  it('saves the selected recitation ayah in the owned Suhuf config', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };
    mockRequest.body = { recitationAyah: 255 };
    vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue({
      _id: mockSuhufId,
    } as any);

    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(SuhufModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: { $eq: mockSuhufId.toString() }, userId: mockUserId },
      {
        $set: { 'config.recitationAyah': 255 },
      },
      { returnDocument: 'after' }
    );
  });

  it('merges positions and layout fields on the authenticated owner’s workspace', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };
    mockRequest.body = {
      layout: {
        sidebarWidth: 240,
        bottomPanelSize: 35,
        bottomTab: 'code',
        mobileSplitRatio: [38, 62],
      },
      positions: { '6162': { id: 'verse-44', word: 2, offset: 4 } },
      connectionTargets: { '6162': { kind: 'book', uuid: 44 } },
    };
    vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue({
      _id: mockSuhufId,
    } as any);
    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );
    expect(SuhufModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: { $eq: mockSuhufId.toString() },
        userId: mockUserId,
      },
      {
        $set: {
          'config.layout.sidebarWidth': 240,
          'config.layout.bottomPanelSize': 35,
          'config.layout.bottomTab': 'code',
          'config.layout.mobileSplitRatio': [38, 62],
          'config.positions.6162': { id: 'verse-44', word: 2, offset: 4 },
          'config.connectionTargets.6162': { kind: 'book', uuid: 44 },
        },
      },
      { returnDocument: 'after' }
    );
  });

  it('saves ordered pane tabs, their selection and a book sidebar setting in the same write', async () => {
    const tabs = [
      { id: 'book:indopak', source: 'indopak', fileType: FileType.Reading },
      {
        id: 'file:notes',
        source: 'notes',
        name: 'Notes.txt',
        fileType: FileType.User,
      },
    ];
    const panels = [
      {
        direction: Direction.Right,
        active: true,
        fileType: FileType.User,
        source: 'notes',
        activeTabId: 'file:notes',
        tabs,
      },
    ];
    const key = '6162';
    const sidebar = { sidebar: 'list', sidebarOpen: true };
    mockRequest.params = { id: mockSuhufId.toString() };
    mockRequest.body = {
      panels,
      layout: { isSplit: true },
      readingFiles: { [key]: sidebar },
    };
    vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue({
      _id: mockSuhufId,
    } as any);
    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );
    expect(SuhufModel.findOneAndUpdate).toHaveBeenCalledExactlyOnceWith(
      {
        _id: { $eq: mockSuhufId.toString() },
        userId: mockUserId,
        ...emptyTabGuard,
      },
      {
        $set: {
          'config.panels': panels,
          fileIds: ['notes'],
          'config.layout.isSplit': true,
          [`config.readingFiles.${key}.sidebar`]: 'list',
          [`config.readingFiles.${key}.sidebarOpen`]: true,
        },
        $inc: { tabsRevision: 1 },
      },
      { returnDocument: 'after' }
    );
  });

  it.each([
    { tabs: [{ id: 'book:missing', fileType: FileType.Reading }] },
    { tabs: [{ id: 'none', fileType: FileType.None }] },
    {
      tabs: [
        { id: 'same', fileType: FileType.User },
        { id: 'same', fileType: FileType.User },
      ],
    },
    {
      tabs: Array.from({ length: 51 }, (_, id) => ({
        id: String(id),
        fileType: FileType.User,
      })),
    },
  ])(
    'rejects malformed, duplicate, or oversized pane tabs (%j)',
    async ({ tabs }) => {
      mockRequest.params = { id: mockSuhufId.toString() };
      mockRequest.body = {
        panels: [
          {
            direction: Direction.Left,
            fileType: FileType.None,
            active: true,
            tabs,
          },
        ],
      };
      await configSuhufHandler(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );
      expect(mockNext).toHaveBeenCalled();
      expect(SuhufModel.findOneAndUpdate).not.toHaveBeenCalled();
    }
  );
  it.each([
    { layout: { sidebarWidth: 481 } },
    { layout: { bottomPanelSize: 14 } },
    { layout: { mobileSplitRatio: [50] } },
    { fileTreeFolders: { 'aa.$set': true } },
    { fileTreeFolders: { '0123456789abcdef01234567': 'false' } },
    { positions: { 'aa.$set': { id: 'verse', offset: 0 } } },
    { positions: { aa: { id: 'verse', word: -1, offset: 0 } } },
    { positions: { aa: { id: 'verse', offset: -1 } } },
    { connectionTargets: { 'aa.$set': { kind: 'book', uuid: 1 } } },
    { connectionTargets: { aa: { kind: 'book', uuid: 0 } } },
    { connectionTargets: { aa: { kind: 'file', blockId: 'invalid' } } },
  ])(
    'rejects invalid preferences or positions before touching storage (%j)',
    async (body) => {
      mockRequest.params = { id: mockSuhufId.toString() };
      mockRequest.body = body;
      await configSuhufHandler(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );
      expect(mockNext).toHaveBeenCalled();
      expect(SuhufModel.findOneAndUpdate).not.toHaveBeenCalled();
    }
  );

  it('should validate invalid layout (splitRatio invalid)', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };

    mockRequest.body = {
      layout: {
        splitRatio: [150, 50],
      },
    };

    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockNext).toHaveBeenCalled();
    expect(SuhufModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('rejects two saved panels with the same direction', async () => {
    const panel = {
      direction: Direction.Left,
      fileType: FileType.None,
      active: true,
    };
    mockRequest.params = { id: mockSuhufId.toString() };
    mockRequest.body = { panels: [panel, { ...panel, active: false }] };
    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );
    expect(mockNext).toHaveBeenCalled();
    expect(SuhufModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('guards Connections tab edits with the same revision while leaving file claims unchanged', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };
    mockRequest.body = { tabsRevision: 7, layout: { connectionTabs: [] } };
    vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue({
      _id: mockSuhufId,
      tabsRevision: 8,
    } as any);
    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );
    expect(SuhufModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ tabsRevision: { $eq: 7 } }),
      expect.objectContaining({
        $set: { 'config.layout.connectionTabs': [] },
        $inc: { tabsRevision: 1 },
      }),
      { returnDocument: 'after' }
    );
    expect(mockResponse.status).toHaveBeenCalledWith(OK);
  });

  it('rejects a stale Connections update', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };
    mockRequest.body = { tabsRevision: 7, layout: { connectionTabs: [] } };
    vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue(null);
    await configSuhufHandler(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );
    expect(mockNext).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 409 })
    );
  });

  it.each([undefined, true, false])(
    'checks ownership and Trash before adding a Connections file (%s)',
    async (deleted) => {
      const fileId = new mongoose.Types.ObjectId().toString();
      mockRequest.params = { id: mockSuhufId.toString() };
      mockRequest.body = {
        layout: {
          connectionTabs: [
            { kind: 'file', source: fileId, name: 'Private note' },
          ],
        },
      };
      const states = vi
        .fn()
        .mockResolvedValue(
          new Map(deleted === undefined ? [] : [[fileId, deleted]])
        );
      vi.mocked(SuhufModel.findOneAndUpdate).mockResolvedValue({
        _id: mockSuhufId,
        config: {},
        toObject: () => ({ _id: mockSuhufId, config: {} }),
      } as any);
      await createConfigSuhufHandler(states)(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );
      expect(states).toHaveBeenCalledWith(mockUserId, [fileId]);
      if (deleted === false) {
        expect(mockResponse.status).toHaveBeenCalledWith(OK);
        expect(SuhufModel.findOneAndUpdate).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            $set: {
              'config.layout.connectionTabs':
                mockRequest.body.layout.connectionTabs,
            },
          }),
          { returnDocument: 'after' }
        );
      } else {
        expect(mockNext).toHaveBeenCalledWith(
          expect.objectContaining({ statusCode: 404 })
        );
        expect(SuhufModel.findOneAndUpdate).not.toHaveBeenCalled();
      }
    }
  );
});
