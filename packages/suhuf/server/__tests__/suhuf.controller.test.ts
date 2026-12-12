import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { configSuhufHandler } from '../controllers/suhuf.controller.js';
import SuhufModel from '../models/suhuf.model.js';
import * as getUserIdUtil from '@muminbook/server/requestOwner';
import { OK } from '@muminbook/server/constants/http';
import FileType from '../fileType.js';
import Direction from '../direction.js';

vi.mock('../models/suhuf.model');
vi.mock('@muminbook/server/requestOwner');

describe('configSuhufHandler', () => {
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
  });

  it('should update suhuf layout configuration (dot notation)', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };

    mockRequest.body = {
      layout: {
        leftTab: 'notes',
        isLeftTabOpen: true,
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
          'config.layout.splitRatio': [60, 40],
        },
      },
      { new: true }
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
      { _id: { $eq: mockSuhufId.toString() }, userId: mockUserId },
      {
        $set: {
          'config.panels': mockRequest.body.panels,
        },
      },
      { new: true }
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
      { _id: { $eq: mockSuhufId.toString() }, userId: mockUserId },
      {
        $set: {
          'config.layout.isSplit': true,
          'config.panels': mockRequest.body.panels,
        },
      },
      { new: true }
    );

    expect(mockResponse.status).toHaveBeenCalledWith(OK);
  });

  it('should not update anything if body empty', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };
    mockRequest.body = {};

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
      { $set: {} },
      { new: true }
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

  it('merges positions and layout fields on the authenticated owner’s workspace', async () => {
    mockRequest.params = { id: mockSuhufId.toString() };
    mockRequest.body = {
      layout: {
        sidebarWidth: 240,
        bottomPanelSize: 35,
        mobileSplitRatio: [38, 62],
        fileTabs: [{ id: 'note', name: 'Notes.txt' }],
        activeFileTab: null,
      },
      positions: { '6162': { id: 'verse-44', word: 2, offset: 4 } },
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
      { _id: { $eq: mockSuhufId.toString() }, userId: mockUserId },
      {
        $set: {
          'config.layout.sidebarWidth': 240,
          'config.layout.bottomPanelSize': 35,
          'config.layout.mobileSplitRatio': [38, 62],
          'config.layout.fileTabs': [{ id: 'note', name: 'Notes.txt' }],
          'config.layout.activeFileTab': null,
          'config.positions.6162': { id: 'verse-44', word: 2, offset: 4 },
        },
      },
      { new: true }
    );
  });

  it.each([
    { layout: { sidebarWidth: 481 } },
    { layout: { bottomPanelSize: 14 } },
    { layout: { mobileSplitRatio: [50] } },
    { layout: { fileTabs: [{ id: '', name: 'Invalid' }] } },
    { positions: { 'aa.$set': { id: 'verse', offset: 0 } } },
    { positions: { aa: { id: 'verse', word: -1, offset: 0 } } },
    { positions: { aa: { id: 'verse', offset: -1 } } },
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
});
