/**
 * @fileoverview Create Resource Service Test Suite
 *
 * Tests:
 * - parent folder validation
 * - conflict detection
 * - path decoding and normalization
 * - file vs folder behavior
 * - returned DTO shape
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Types } from 'mongoose';
import { createResource } from '../create-resource.service.js';
import ResourceModel from '../../models/resource.model.js';
import ResourceType from '../../resourceType.js';
import { PrimaryId } from '@muminbook/server/constants/ids';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';

vi.mock('../../models/resource.model', () => {
  const MockResourceModel: any = {
    findOne: vi.fn(),
    create: vi.fn(),
    prototype: {
      _id: new Types.ObjectId(),
    },
  };

  MockResourceModel.mockImplementation = function () {
    return { _id: new Types.ObjectId() };
  };

  return {
    default: MockResourceModel,
  };
});

vi.mock('@muminbook/server/utils/appAssert', () => ({
  default: vi.fn((condition, status, message) => {
    if (!condition) {
      const err = new Error(message);
      (err as any).statusCode = status;
      throw err;
    }
  }),
}));

/* ------------------------------------------------------------------ */

describe('createResource service', () => {
  const userId = new Types.ObjectId() as PrimaryId;
  const parentId = new Types.ObjectId();
  const resourceId = new Types.ObjectId();

  const parentFolder = {
    _id: parentId,
    name: 'parent',
    type: ResourceType.Folder,
    path: '/parent',
    userId,
    deleted: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
  });

  /* ------------------------------------------------------------------ */
  /* Parent validation                                                   */
  /* ------------------------------------------------------------------ */

  it('should throw NOT_FOUND if parent folder does not exist', async () => {
    vi.mocked(ResourceModel.findOne).mockResolvedValueOnce(null);

    await expect(
      createResource(
        {
          name: 'child',
          type: ResourceType.Folder,
          path: '/parent',
        },
        userId
      )
    ).rejects.toMatchObject({
      statusCode: NOT_FOUND,
      message: 'Parent folder not found',
    });

    expect(ResourceModel.findOne).toHaveBeenCalledWith({
      path: { $eq: '/parent' },
      type: ResourceType.Folder,
      userId,
      deleted: false,
    });
  });

  /* ------------------------------------------------------------------ */
  /* Conflict detection                                                  */
  /* ------------------------------------------------------------------ */

  it.each([
    [ResourceType.File, ResourceType.Folder],
    [ResourceType.Folder, ResourceType.File],
  ])(
    'rejects creating a %s when a sibling %s owns the name',
    async (type, existingType) => {
      vi.mocked(ResourceModel.findOne)
        .mockResolvedValueOnce(parentFolder as never)
        .mockResolvedValueOnce({ type: existingType } as never);
      await expect(
        createResource({ name: 'Study', type, path: '/parent' }, userId)
      ).rejects.toMatchObject({ statusCode: CONFLICT });
      expect(ResourceModel.findOne).toHaveBeenNthCalledWith(2, {
        parent: parentId,
        name: { $eq: 'Study' },
        userId,
        deleted: false,
      });
      expect(ResourceModel.create).not.toHaveBeenCalled();
    }
  );

  it('should throw CONFLICT if resource already exists (file)', async () => {
    vi.mocked(ResourceModel.findOne)
      .mockResolvedValueOnce(parentFolder as any)
      .mockResolvedValueOnce({ type: ResourceType.File } as any);

    await expect(
      createResource(
        {
          name: 'file.txt',
          type: ResourceType.File,
          path: '/parent',
        },
        userId
      )
    ).rejects.toMatchObject({
      statusCode: CONFLICT,
    });

    expect(ResourceModel.findOne).toHaveBeenNthCalledWith(2, {
      parent: parentId,
      name: { $eq: 'file.txt' },
      userId,
      deleted: false,
    });
  });

  it('reports the shared name conflict when a folder exists', async () => {
    vi.mocked(ResourceModel.findOne)
      .mockResolvedValueOnce(parentFolder as any)
      .mockResolvedValueOnce({ type: ResourceType.Folder } as any);

    await expect(
      createResource(
        {
          name: 'docs',
          type: ResourceType.Folder,
          path: '/parent',
        },
        userId
      )
    ).rejects.toThrow('An item with this name already exists in this folder');
  });

  /* ------------------------------------------------------------------ */
  /* Path handling                                                       */
  /* ------------------------------------------------------------------ */

  it('should decode URI-encoded paths and collapse slashes', async () => {
    vi.mocked(ResourceModel.findOne)
      .mockResolvedValueOnce(parentFolder as any)
      .mockResolvedValueOnce(null);

    vi.mocked(ResourceModel.create).mockResolvedValue({
      _id: resourceId,
      name: 'child',
      type: ResourceType.Folder,
      path: '/parent/child',
    } as any);

    const result = await createResource(
      {
        name: 'child',
        type: ResourceType.Folder,
        path: '/parent%2F',
      },
      userId
    );

    expect(ResourceModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/parent/child',
      })
    );

    expect(result.path).toBe('/parent/child');
  });

  /* ------------------------------------------------------------------ */
  /* File vs Folder behavior                                             */
  /* ------------------------------------------------------------------ */

  it('creates a blank native document without appending an extension', async () => {
    vi.mocked(ResourceModel.findOne)
      .mockResolvedValueOnce(parentFolder as any)
      .mockResolvedValueOnce(null);
    vi.mocked(ResourceModel.create).mockImplementation(
      async (input: any) => ({ ...input, _id: resourceId }) as never
    );
    const result = await createResource(
      { name: 'Study notes', type: ResourceType.File, path: '/parent' },
      userId
    );
    expect(result).toMatchObject({
      name: 'Study notes',
      path: '/parent/Study notes',
      fileFormat: 'document',
    });
    const stored = vi.mocked(ResourceModel.create).mock.calls[0][0] as any;
    expect(stored.documentContent).toMatchObject({
      schemaVersion: 1,
      revision: 0,
      content: {
        type: 'doc',
        content: [{ type: 'paragraph', attrs: { id: expect.any(String) } }],
      },
    });
    expect(stored).not.toHaveProperty('fileUrl');
    expect(stored).not.toHaveProperty('contentType');
  });

  it('creates a folder without document content', async () => {
    vi.mocked(ResourceModel.findOne)
      .mockResolvedValueOnce(parentFolder as any)
      .mockResolvedValueOnce(null);
    vi.mocked(ResourceModel.create).mockImplementation(
      async (input: any) => ({ ...input, _id: resourceId }) as never
    );
    await createResource(
      { name: 'Study', type: ResourceType.Folder, path: '/parent' },
      userId
    );
    const stored = vi.mocked(ResourceModel.create).mock.calls[0][0];
    expect(stored).not.toHaveProperty('documentContent');
    expect(stored).not.toHaveProperty('fileFormat');
  });

  /* ------------------------------------------------------------------ */
  /* Return shape                                                        */
  /* ------------------------------------------------------------------ */

  it('should return only public fields', async () => {
    vi.mocked(ResourceModel.findOne)
      .mockResolvedValueOnce(parentFolder as any)
      .mockResolvedValueOnce(null);

    vi.mocked(ResourceModel.create).mockResolvedValue({
      _id: resourceId,
      name: 'docs',
      type: ResourceType.Folder,
      path: '/parent/docs',
      parent: parentId,
      userId,
    } as any);

    const result = await createResource(
      {
        name: 'docs',
        type: ResourceType.Folder,
        path: '/parent',
      },
      userId
    );

    expect(result).toEqual({
      _id: resourceId,
      name: 'docs',
      type: ResourceType.Folder,
      path: '/parent/docs',
    });
  });
});
