import type { PrimaryId } from '@muminbook/server/constants/ids';
import { productLimits, type NativeDocument } from '@muminbook/core';
import { documentSaveSchema } from '../schemas/document.schema.js';
import ResourceModel from '../models/resource.model.js';
import ResourceType from '../resourceType.js';
import { ensureRootFolder } from './root-folder.service.js';
import { saveDocument, type VerifyBookPassage } from './document.service.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { NOT_FOUND } from '@muminbook/server/constants/http';
import { resourceSchema } from '../schemas/resource.schema.js';

export async function provisionStudyResources(
  userId: PrimaryId,
  folderId: PrimaryId,
  folderName: string,
  files: readonly { id: PrimaryId; name: string; draft: NativeDocument }[],
  verifyPassage: VerifyBookPassage
) {
  await ensureRootFolder(userId);
  const root = await ResourceModel.findOne({
    userId: { $eq: userId },
    type: ResourceType.Folder,
    parent: null,
    name: 'my-files',
    deleted: false,
  });
  appAssert(root, NOT_FOUND, 'My Files is unavailable');
  const limit = productLimits.maxResourceNameLength;
  folderName = folderName.slice(0, limit).trim();
  const existing = await ResourceModel.findOne({
    userId: { $eq: userId },
    parent: root._id,
    name: { $eq: folderName },
    deleted: false,
  });
  const name =
    existing && String(existing._id) !== String(folderId)
      ? `${folderName.slice(0, limit - 9).trim()}-${String(folderId).slice(-8)}`
      : folderName;
  const folderInput = resourceSchema.parse({
    name,
    type: ResourceType.Folder,
    path: `${root.path}/${name}`,
  });
  const folder = await ResourceModel.findOneAndUpdate(
    { _id: { $eq: folderId }, userId: { $eq: userId } },
    {
      $setOnInsert: {
        ...folderInput,
        parent: root._id,
        deleted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    },
    { upsert: true, returnDocument: 'after', timestamps: false }
  );
  appAssert(
    folder && !folder.deleted,
    NOT_FOUND,
    'Example Study folder is unavailable'
  );

  // Allocate all files before writing reciprocal document references.
  for (const file of files) {
    const name = file.name.slice(0, limit).trim();
    const input = resourceSchema.parse({
      name,
      type: ResourceType.File,
      fileFormat: 'document',
      path: `${folder.path}/${name}`,
    });
    await ResourceModel.updateOne(
      { _id: { $eq: file.id }, userId: { $eq: userId } },
      {
        $setOnInsert: {
          ...input,
          parent: folderId,
          deleted: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          documentContent: documentSaveSchema.parse({
            schemaVersion: 1,
            revision: 0,
            content: {
              type: 'doc',
              content: [
                {
                  type: 'paragraph',
                  attrs: { id: '00000000-0000-4000-8000-000000000001' },
                },
              ],
            },
          }),
        },
      },
      { upsert: true, timestamps: false }
    );
  }
  for (const file of files) {
    const current = await ResourceModel.findOne({
      _id: { $eq: file.id },
      userId: { $eq: userId },
      deleted: false,
    })
      .select('documentContent.revision')
      .lean();
    appAssert(current, NOT_FOUND, 'Example Study file is unavailable');
    if (current.documentContent?.revision === 0) {
      await saveDocument(
        file.id,
        userId,
        documentSaveSchema.parse(file.draft),
        verifyPassage
      );
    }
  }
}
