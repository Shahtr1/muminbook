import {
  documentCitationKey,
  documentCitations,
  isDocumentAddress,
  documentLocationMatches,
  type DocumentCitationAddress,
  type NativeDocument,
  type DocumentAddress,
  type DocumentNode,
} from '@muminbook/core';
import {
  CONFLICT,
  NOT_FOUND,
  UNPROCESSABLE_CONTENT,
} from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import ResourceModel from '../models/resource.model.js';
import ResourceType from '../resourceType.js';
import { Types } from 'mongoose';

export type VerifyBookPassage = (
  address: DocumentCitationAddress
) => Promise<boolean>;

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
  draft: NativeDocument,
  verifyPassage?: VerifyBookPassage
) {
  const next = { ...draft, revision: draft.revision + 1 };
  const citations = documentCitations(draft.content);
  const targets = new Map<
    string,
    { address: DocumentCitationAddress; blockId: string }
  >();
  for (const {
    citation: { address },
    blockId,
  } of citations) {
    const key = documentCitationKey(address);
    if (!targets.has(key)) targets.set(key, { address, blockId });
  }
  if (targets.size) {
    const current = await getDocument(id, userId);
    if (current.revision !== draft.revision) {
      if (
        current.revision === next.revision &&
        JSON.stringify(current.content) === JSON.stringify(draft.content)
      )
        return current;
      appAssert(
        false,
        CONFLICT,
        'A newer version of this document has been saved'
      );
    }
    const savedCitations = documentCitations(current.content);
    const savedKeys = new Set(
      savedCitations.map(({ citation }) =>
        documentCitationKey(citation.address)
      )
    );
    const savedAddresses = new Set(
      savedCitations.map(({ citation }) => JSON.stringify(citation.address))
    );
    const destinations = new Map<string, NativeDocument>([[String(id), draft]]);
    for (const {
      citation: { address },
    } of citations) {
      if (
        !isDocumentAddress(address) ||
        savedAddresses.has(JSON.stringify(address))
      )
        continue;
      const destination =
        destinations.get(address.fileId) ??
        (await getDocument(new Types.ObjectId(address.fileId), userId));
      destinations.set(address.fileId, destination);
      appAssert(
        !address.location ||
          documentLocationMatches(destination.content, address.location),
        UNPROCESSABLE_CONTENT,
        'The Document location has changed. Choose the location again.'
      );
      savedAddresses.add(JSON.stringify(address));
    }
    for (const [key, { address }] of targets) {
      if (isDocumentAddress(address)) continue;
      if (savedKeys.has(key)) continue;
      appAssert(
        await verifyPassage?.(address),
        UNPROCESSABLE_CONTENT,
        'The cited passage has changed or is unavailable'
      );
    }
  }
  const result = await ResourceModel.updateOne(
    {
      ...ownedDocument(id, userId),
      'documentContent.revision': { $eq: draft.revision },
    },
    targets.size
      ? {
          $set: {
            documentContent: next,
            citationTargets: [...targets].map(([key, { blockId }]) => ({
              key,
              blockId,
            })),
          },
        }
      : { $set: { documentContent: next }, $unset: { citationTargets: 1 } }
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

export async function getDocumentBacklinks(id: PrimaryId, userId: PrimaryId) {
  const document = await getDocument(id, userId);
  const related: DocumentAddress[] = [];
  function visit(node: DocumentNode) {
    if (
      (node.type === 'paragraph' || node.type === 'heading') &&
      typeof node.attrs?.id === 'string'
    )
      related.push({
        kind: 'document',
        fileId: String(id),
        location: { blockId: node.attrs.id, offset: 0, before: '', after: '' },
      });
    node.content?.forEach(visit);
  }
  visit(document.content);
  return findDocumentBacklinks(
    userId,
    { kind: 'document', fileId: String(id) },
    related
  );
}

export async function findDocumentBacklinks(
  userId: PrimaryId,
  address: DocumentCitationAddress,
  relatedAddresses: readonly DocumentCitationAddress[] = []
) {
  const key = documentCitationKey(address);
  const matchKey = relatedAddresses.length
    ? { $in: [key, ...relatedAddresses.map(documentCitationKey)] }
    : { $eq: key };
  const files = await ResourceModel.find(
    {
      userId: { $eq: userId },
      deleted: false,
      type: ResourceType.File,
      fileFormat: 'document',
      'citationTargets.key': matchKey,
    },
    { name: 1, citationTargets: { $elemMatch: { key: matchKey } } }
  )
    .sort({ name: 1, _id: 1 })
    .limit(50)
    .lean();
  return files.flatMap(({ _id, name, citationTargets }) => {
    const match = citationTargets?.[0];
    return match?.blockId
      ? [{ id: String(_id), name, blockId: match.blockId }]
      : [];
  });
}
