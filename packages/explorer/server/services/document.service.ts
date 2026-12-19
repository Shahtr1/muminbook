import type { NativeDocument } from '@muminbook/core';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import ResourceModel from '../models/resource.model.js';
import ResourceType from '../resourceType.js';

function ownedDocument(id: PrimaryId, userId: PrimaryId) {
  return {
    _id: { $eq: id },
    userId: { $eq: userId },
    type: ResourceType.File,
    fileFormat: 'document' as const,
    deleted: false,
  };
}

export async function getDocument(id: PrimaryId, userId: PrimaryId) {
  const resource = await ResourceModel.findOne(ownedDocument(id, userId), {
    documentContent: 1,
  }).lean();
  appAssert(resource?.documentContent, NOT_FOUND, 'Document not found');
  return resource.documentContent;
}

export async function saveDocument(
  id: PrimaryId,
  userId: PrimaryId,
  draft: NativeDocument
) {
  const next = { ...draft, revision: draft.revision + 1 };
  const result = await ResourceModel.updateOne(
    {
      ...ownedDocument(id, userId),
      'documentContent.revision': { $eq: draft.revision },
    },
    { $set: { documentContent: next } }
  );
  if (result.matchedCount) return next;

  const current = await getDocument(id, userId);
  // A retry can arrive after the write succeeded but its response was lost.
  if (
    current.revision === next.revision &&
    JSON.stringify(current.content) === JSON.stringify(draft.content)
  ) {
    return current;
  }
  appAssert(false, CONFLICT, 'A newer version of this document has been saved');
}
