import ResourceType from '../resourceType.js';
import { PrimaryId } from '@muminbook/server/constants/ids';
import ResourceModel from '../models/resource.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import { normalizeSlashes } from './utils/normalizeSlashes.js';
import { randomUUID } from 'node:crypto';
import { documentSaveSchema } from '../schemas/document.schema.js';
import {
  checkResourcePath,
  normalizeResourcePath,
} from '../schemas/resource.schema.js';
import {
  resourceContentBytes,
  type CheckResourceCapacity,
} from './resource-capacity.service.js';

export type CreateResourceParams = {
  name: string;
  type: ResourceType;
  path: string;
  fileFormat?: 'document';
};

export const createResource = async (
  data: CreateResourceParams,
  userId: PrimaryId,
  checkCapacity?: CheckResourceCapacity
) => {
  const { name, type, path } = data;
  const parentPath = normalizeResourcePath(path);

  const parentFolder = await ResourceModel.findOne({
    path: { $eq: parentPath },
    type: ResourceType.Folder,
    userId,
    deleted: false,
  });

  appAssert(parentFolder, NOT_FOUND, 'Parent folder not found');

  const fullPath = checkResourcePath(normalizeSlashes(`${parentPath}/${name}`));

  // Documents and folders share one name space within their parent folder.
  const existing = await ResourceModel.findOne({
    parent: parentFolder._id,
    name: { $eq: name },
    userId,
    deleted: false,
  });

  appAssert(
    !existing,
    CONFLICT,
    'An item with this name already exists in this folder'
  );

  const fields = {
    name,
    type,
    path: fullPath,
    parent: parentFolder._id,
    userId,
    ...(type === ResourceType.File && {
      fileFormat: 'document' as const,
      documentContent: documentSaveSchema.parse({
        schemaVersion: 1,
        revision: 0,
        content: {
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              attrs: { id: randomUUID() },
            },
          ],
        },
      }),
    }),
  };
  await checkCapacity?.(1, resourceContentBytes(fields));
  const resource = await ResourceModel.create(fields);

  return {
    _id: resource._id,
    name: resource.name,
    type: resource.type,
    path: resource.path,
    ...(resource.fileFormat && { fileFormat: resource.fileFormat }),
  };
};
