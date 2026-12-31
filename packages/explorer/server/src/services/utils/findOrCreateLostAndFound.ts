import ResourceModel from '../../models/resource.model.js';
import { PrimaryId } from '@muminbook/server/constants/ids';
import ResourceType from '../../resourceType.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { NOT_FOUND } from '@muminbook/server/constants/http';

export const findOrCreateLostAndFound = async (userId: PrimaryId) => {
  const rootFolder = await ResourceModel.findOne({
    path: 'my-files',
    type: ResourceType.Folder,
    userId,
  });

  appAssert(rootFolder, NOT_FOUND, 'Root folder not found');

  const lostAndFoundPath = 'my-files/lost+found';

  return ResourceModel.findOneAndUpdate(
    {
      path: lostAndFoundPath,
      type: ResourceType.Folder,
      userId,
    },
    {
      $setOnInsert: {
        name: 'lost+found',
        parent: rootFolder._id,
        path: lostAndFoundPath,
        type: ResourceType.Folder,
        userId,
      },
    },
    {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    }
  );
};
