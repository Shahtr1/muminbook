import { randomUUID } from 'node:crypto';
import mongoose, { Types } from 'mongoose';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import ResourceModel from '../../../models/resource.model.js';
import ResourceType from '../../../resourceType.js';
import { createRootFolder } from '../../root-folder.service.js';
import { findOrCreateLostAndFound } from '../../utils/findOrCreateLostAndFound.js';
import { restoreAllResources } from '../restore-resource.service.js';

const mongoUri = process.env.MUMINBOOK_ACCOUNT_TEST_MONGO_URI;

describe.skipIf(!mongoUri)(
  'restore all with a Lost & Found name conflict',
  () => {
    beforeAll(async () => {
      await mongoose.connect(mongoUri!, {
        dbName: `muminbook_restore_test_${randomUUID().replaceAll('-', '')}`,
      });
    });

    afterAll(async () => {
      if (mongoose.connection.readyState === 1)
        await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    });

    it('keeps the existing document, leaves its namesake in Trash, and recovers the other orphan', async () => {
      const userId = new Types.ObjectId();
      await createRootFolder(userId);
      const lostAndFound = await findOrCreateLostAndFound(userId);
      const type = ResourceType.File;
      const [existing, conflicting, recoverable] = await ResourceModel.create([
        {
          userId,
          type,
          name: 'Notes',
          path: `${lostAndFound.path}/Notes`,
          parent: lostAndFound._id,
        },
        {
          userId,
          type,
          name: 'Notes',
          path: 'my-files/deleted/Notes',
          deleted: true,
        },
        {
          userId,
          type,
          name: 'Study plan',
          path: 'my-files/deleted/Study plan',
          deleted: true,
        },
      ]);

      await restoreAllResources(userId);

      await expect(
        ResourceModel.findById(existing._id).lean()
      ).resolves.toMatchObject({
        deleted: false,
        path: `${lostAndFound.path}/Notes`,
      });
      await expect(
        ResourceModel.findById(conflicting._id).lean()
      ).resolves.toMatchObject({
        deleted: true,
        path: 'my-files/deleted/Notes',
      });
      await expect(
        ResourceModel.findById(recoverable._id).lean()
      ).resolves.toMatchObject({
        deleted: false,
        parent: lostAndFound._id,
        path: `${lostAndFound.path}/Study plan`,
      });
    });
  }
);
