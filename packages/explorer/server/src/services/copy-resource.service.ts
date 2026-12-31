import { productLimits } from '@muminbook/core';
import { PrimaryId } from '@muminbook/server/constants/ids';
import ResourceModel from '../models/resource.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { BAD_REQUEST, NOT_FOUND } from '@muminbook/server/constants/http';
import ResourceType from '../resourceType.js';
import {
  buildClonedDescendants,
  buildClonedRootResource,
  generateCopyName,
} from './utils/copyUtils.js';
import {
  assertNotRootFolder,
  findDescendantsByPath,
} from './common-resource.service.js';
import { normalizeSlashes } from './utils/normalizeSlashes.js';
import {
  checkResourcePath,
  normalizeResourcePath,
} from '../schemas/resource.schema.js';
import {
  resourceContentBytes,
  type CheckResourceCapacity,
} from './resource-capacity.service.js';

function removeTrailingSlash(path: string) {
  let end = path.length;
  while (end > 0 && path[end - 1] === '/') end--;
  return path.slice(0, end);
}

export const copyResource = async (
  resourceId: PrimaryId,
  destinationPath: string,
  userId: PrimaryId,
  checkCapacity?: CheckResourceCapacity
) => {
  destinationPath = normalizeResourcePath(destinationPath);
  const resource = await ResourceModel.findOne({ _id: resourceId, userId });
  appAssert(resource, NOT_FOUND, 'Resource not found');

  assertNotRootFolder(resource, 'Cannot copy root folder');

  const destinationFolder = await ResourceModel.findOne({
    path: { $eq: destinationPath },
    type: ResourceType.Folder,
    userId,
    deleted: false,
  });
  appAssert(destinationFolder, NOT_FOUND, 'Destination folder not found');

  // Define and normalize both paths before comparison
  const sourcePath = removeTrailingSlash(resource.path);
  const normDestPath = removeTrailingSlash(destinationPath);

  appAssert(
    !(
      resource.type === ResourceType.Folder &&
      (normDestPath === sourcePath || normDestPath.startsWith(sourcePath + '/'))
    ),
    BAD_REQUEST,
    'Cannot copy a folder into itself or its subfolders.'
  );

  // Reserve one slot for the root and fetch at most one item beyond the limit.
  const descendants =
    resource.type === ResourceType.Folder
      ? await findDescendantsByPath(
          resource.path,
          userId,
          false,
          productLimits.maxResourceCopyItems
        )
      : [];
  appAssert(
    descendants.length < productLimits.maxResourceCopyItems,
    BAD_REQUEST,
    `A copy can include at most ${productLimits.maxResourceCopyItems} items. Copy smaller folders separately.`
  );

  const copyName = await generateCopyName(
    resource.name,
    destinationPath,
    userId
  );
  const baseNewPath = checkResourcePath(
    normalizeSlashes(`${destinationPath}/${copyName}`)
  );

  const ops: any[] = [];

  const { newId: rootNewId, op: rootInsertOp } = buildClonedRootResource(
    resource,
    copyName,
    baseNewPath,
    destinationFolder._id as PrimaryId,
    userId
  );
  ops.push(rootInsertOp);

  if (descendants.length > 0) {
    const descendantOps = buildClonedDescendants(
      descendants,
      resource.path,
      baseNewPath,
      userId,
      destinationFolder._id as PrimaryId,
      rootNewId as PrimaryId
    );
    ops.push(...descendantOps);
  }

  if (checkCapacity)
    await checkCapacity(
      ops.length,
      ops.reduce(
        (bytes, { insertOne }) =>
          bytes + resourceContentBytes(insertOne.document),
        0
      )
    );
  await ResourceModel.bulkWrite(ops);
  return {
    message: 'Copied successfully',
    copiedResource: {
      _id: rootNewId,
      name: copyName,
      type: resource.type,
      ...(resource.fileFormat && { fileFormat: resource.fileFormat }),
    },
  };
};
