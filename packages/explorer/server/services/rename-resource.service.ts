import { PrimaryId } from '@muminbook/server/constants/ids';
import ResourceModel from '../models/resource.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  BAD_REQUEST,
  CONFLICT,
  NOT_FOUND,
} from '@muminbook/server/constants/http';
import ResourceType from '../resourceType.js';
import {
  assertNotRootFolder,
  findDescendantsByPath,
} from './common-resource.service.js';
import { normalizeSlashes } from './utils/normalizeSlashes.js';

export const renameResource = async (
  resourceId: PrimaryId,
  newName: string,
  userId: PrimaryId
) => {
  const resource = await ResourceModel.findOne({
    _id: resourceId,
    userId,
  });

  appAssert(resource, NOT_FOUND, 'Resource not found');
  appAssert(!resource.deleted, BAD_REQUEST, 'Cannot rename a trashed resource');

  assertNotRootFolder(resource);

  if (
    resource.type === ResourceType.File &&
    !resource.fileFormat &&
    !newName.endsWith('.txt')
  ) {
    newName = `${newName}.txt`;
  }

  const oldPath = resource.path;
  const parentPath = oldPath.split('/').slice(0, -1).join('/');
  const newPath = normalizeSlashes(`${parentPath}/${newName}`);

  const conflict = await ResourceModel.findOne({
    path: newPath,
    userId,
  });

  appAssert(
    !conflict,
    CONFLICT,
    `A ${conflict?.type === 'file' ? 'file' : 'folder'} with this name already exists in the destination path`
  );

  const ops: any[] = [];

  // Rename all descendants if it's a folder
  if (resource.type === ResourceType.Folder) {
    const descendants = await findDescendantsByPath(oldPath, userId, false);

    for (const desc of descendants) {
      const updatedPath = normalizeSlashes(desc.path.replace(oldPath, newPath));
      ops.push({
        updateOne: {
          filter: { _id: desc._id },
          update: { $set: { path: updatedPath } },
        },
      });
    }
  }

  // Rename the resource itself
  ops.push({
    updateOne: {
      filter: { _id: resource._id },
      update: { $set: { name: newName, path: newPath } },
    },
  });

  await ResourceModel.bulkWrite(ops);

  return { message: 'Renamed successfully' };
};
