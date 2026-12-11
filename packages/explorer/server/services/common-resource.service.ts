import { BAD_REQUEST } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import ResourceModel, { ResourceDocument } from '../models/resource.model.js';
import { PrimaryId } from '@muminbook/server/constants/ids';

export const assertNotRootFolder = (
  resource: ResourceDocument,
  message = 'Cannot modify root folder'
) => {
  const isRoot = resource.path === 'my-files' || resource.parent === null;
  appAssert(!isRoot, BAD_REQUEST, message);
};

export const findDescendantsByPath = async (
  parentPath: string,
  userId: PrimaryId,
  includeTrashed = true,
  limit = 0
) => {
  const escapedPath = parentPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const filter: any = {
    path: new RegExp(`^${escapedPath}/`),
    userId,
  };

  if (!includeTrashed) {
    filter.deleted = false;
  }

  const query = ResourceModel.find(filter);
  return limit > 0 ? query.limit(limit) : query;
};
