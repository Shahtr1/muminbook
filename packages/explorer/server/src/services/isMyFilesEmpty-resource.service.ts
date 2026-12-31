import { PrimaryId } from '@muminbook/server/constants/ids';
import ResourceModel from '../models/resource.model.js';
import ResourceType from '../resourceType.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { NOT_FOUND } from '@muminbook/server/constants/http';

export const isMyFilesEmpty = async (userId: PrimaryId) => {
  const myFilesFolder = await ResourceModel.findOne({
    path: 'my-files',
    type: ResourceType.Folder,
    userId,
    deleted: false,
  });

  appAssert(myFilesFolder, NOT_FOUND, 'MyFiles folder not found');

  const hasChildren = await ResourceModel.exists({
    parent: myFilesFolder._id,
    userId,
    deleted: false,
  });

  return { empty: !hasChildren };
};
