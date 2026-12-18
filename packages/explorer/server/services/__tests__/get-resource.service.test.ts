import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import mongoose from 'mongoose';

import * as svc from '../get-resource.service.js';
import ResourceModel from '../../models/resource.model.js';
import ResourceType from '../../resourceType.js';
import { NOT_FOUND } from '@muminbook/server/constants/http';
import { ResourcePreview } from '../get-resource.service.js';

const oid = () => new mongoose.Types.ObjectId();

it('distinguishes owned live and trashed files while leaving absent files out', async () => {
  const userId = oid();
  const activeId = oid();
  const trashedId = oid();
  const missingId = oid();
  const select = vi.fn().mockReturnValue({
    lean: vi.fn().mockResolvedValue([
      { _id: activeId, deleted: false },
      { _id: trashedId, deleted: true },
    ]),
  });
  const find = vi
    .spyOn(ResourceModel, 'find')
    .mockReturnValue({ select } as never);
  try {
    const ids = [activeId, trashedId, missingId].map(String);
    await expect(
      svc.getOwnedFileStates(userId, [...ids, 'invalid'])
    ).resolves.toEqual(
      new Map([
        [String(activeId), false],
        [String(trashedId), true],
      ])
    );
    expect(find).toHaveBeenCalledWith({
      _id: { $in: ids },
      userId: { $eq: userId },
      type: ResourceType.File,
    });
    expect(select).toHaveBeenCalledWith('_id deleted');
  } finally {
    find.mockRestore();
  }
});

describe('getFileDetails', () => {
  afterEach(() => vi.restoreAllMocks());

  it('returns the preview metadata and path of a live file owned by the requester', async () => {
    const fileId = oid();
    const userId = oid();
    const details = {
      fileUrl: 'https://files.example.test/notes.txt',
      contentType: 'text/plain',
      path: 'my-files/Study notes/notes.txt',
    };
    const find = vi
      .spyOn(ResourceModel, 'findOne')
      .mockResolvedValue(new ResourceModel({ ...details, userId }));
    await expect(svc.getFileDetails(fileId, userId)).resolves.toEqual(details);
    expect(find).toHaveBeenCalledWith({
      _id: fileId,
      userId,
      type: ResourceType.File,
      deleted: false,
    });
  });

  it('returns a 404 for a file outside the lookup scope', async () => {
    vi.spyOn(ResourceModel, 'findOne').mockResolvedValue(null);
    await expect(svc.getFileDetails(oid(), oid())).rejects.toMatchObject({
      statusCode: NOT_FOUND,
    });
  });
});

describe('getResourceChildren', () => {
  let findOneSpy: any;
  let findSpy: any;
  let aggregateSpy: any;

  beforeEach(() => {
    findOneSpy = vi.spyOn(ResourceModel, 'findOne');
    findSpy = vi.spyOn(ResourceModel, 'find');
    aggregateSpy = vi.spyOn(ResourceModel, 'aggregate');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns [] for an empty folder (early return)', async () => {
    const folderId = oid();
    findOneSpy.mockResolvedValue({ _id: folderId });
    findSpy.mockResolvedValue([]);

    const res = await svc.getResourceChildren('some-path', folderId as any);
    expect(res).toEqual([]);
    expect(aggregateSpy).not.toHaveBeenCalled();
  });

  it('returns children with empty flag computed; lost+found ordered first (happy path)', async () => {
    const folderId = oid();
    findOneSpy.mockResolvedValue({ _id: folderId });

    const lostFound: ResourcePreview = {
      _id: oid(),
      name: 'lost+found',
      type: ResourceType.Folder,
      pinned: false,
    };
    const otherFolder: ResourcePreview = {
      _id: oid(),
      name: 'z-folder',
      type: ResourceType.Folder,
      pinned: false,
    };
    const file: ResourcePreview = {
      _id: oid(),
      name: 'a.txt',
      type: ResourceType.File,
      pinned: false,
    };

    // find returns children in mixed order
    findSpy.mockResolvedValue([file, otherFolder, lostFound]);

    // aggregate should return child counts for folders: only otherFolder has children (count 2)
    aggregateSpy.mockResolvedValue([
      { _id: otherFolder._id, count: 2 },
      // lostFound absent => treated as empty
    ]);

    const res = await svc.getResourceChildren('my-files', folderId as any);

    // lost+found should come first
    expect(res[0].name).toBe('lost+found');

    // otherFolder should have empty = false
    const other = res.find((r) => r.name === 'z-folder')!;
    expect(other.empty).toBe(false);

    // lostFound (since not present in aggregate) should be empty === true
    const lf = res.find((r) => r.name === 'lost+found')!;
    expect(lf.empty).toBe(true);
  });

  it('throws NOT_FOUND when folder missing', async () => {
    findOneSpy.mockResolvedValue(null);

    // AppError exposes `statusCode` (not `status`), assert accordingly
    await expect(
      svc.getResourceChildren('nope', oid() as any)
    ).rejects.toMatchObject({ statusCode: NOT_FOUND });
  });
});
