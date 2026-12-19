import ResourceType from '../resourceType.js';
import { PrimaryId } from '@muminbook/server/constants/ids';
import ResourceModel from '../models/resource.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import { normalizeSlashes } from './utils/normalizeSlashes.js';
import { randomUUID } from 'node:crypto';
import { documentSaveSchema } from '../schemas/document.schema.js';

export type CreateResourceParams = {
  name: string;
  type: ResourceType;
  path: string;
  fileUrl?: string;
  contentType?: string;
  fileFormat?: 'document';
  initialText?: string;
};

export const createResource = async (
  data: CreateResourceParams,
  userId: PrimaryId
) => {
  let { name, type, path, fileUrl, contentType, fileFormat, initialText } =
    data;

  const parentPath = decodeURIComponent(path);

  const parentFolder = await ResourceModel.findOne({
    path: { $eq: parentPath },
    type: ResourceType.Folder,
    userId,
    deleted: false,
  });

  appAssert(parentFolder, NOT_FOUND, 'Parent folder not found');

  // Handle extension for file
  if (type === ResourceType.File && !fileFormat && !name.endsWith('.txt')) {
    name = `${name}.txt`;
  }

  const fullPath = normalizeSlashes(`${parentPath}/${name}`);

  // Conflict rule:
  // Same name + same parent + same type → conflict
  // Cross-type allowed
  const existing = await ResourceModel.findOne({
    parent: parentFolder._id,
    name: { $eq: name },
    type: { $eq: type },
    userId,
    deleted: false,
  });

  appAssert(
    !existing,
    CONFLICT,
    `A ${type === ResourceType.File ? 'file' : 'folder'} with this name already exists`
  );

  const resource = await ResourceModel.create({
    name,
    type,
    path: fullPath,
    parent: parentFolder._id,
    userId,
    fileUrl: type === ResourceType.File ? fileUrl : undefined,
    contentType: type === ResourceType.File ? contentType : undefined,
    ...(fileFormat === 'document' && {
      fileFormat,
      documentContent: documentSaveSchema.parse({
        schemaVersion: 1,
        revision: 0,
        content: {
          type: 'doc',
          content: (initialText ?? '').split(/\r\n|\n|\r/).map((text) => ({
            type: 'paragraph',
            attrs: { id: randomUUID() },
            ...(text && { content: [{ type: 'text', text }] }),
          })),
        },
      }),
    }),
  });

  return {
    _id: resource._id,
    name: resource.name,
    type: resource.type,
    path: resource.path,
    ...(resource.fileFormat && { fileFormat: resource.fileFormat }),
  };
};
