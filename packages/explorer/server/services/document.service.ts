import {
  documentCitationKey,
  documentCitations,
  documentBlock,
  documentBlockText,
  isDocumentAddress,
  documentLocationMatches,
  type DocumentCitationAddress,
  type NativeDocument,
  type DocumentAddress,
  type DocumentNode,
} from '@muminbook/core';
import {
  BAD_REQUEST,
  CONFLICT,
  NOT_FOUND,
  UNPROCESSABLE_CONTENT,
} from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import ResourceModel from '../models/resource.model.js';
import ResourceType from '../resourceType.js';
import { Types } from 'mongoose';
import {
  resourceContentBytes,
  type CheckResourceCapacity,
} from './resource-capacity.service.js';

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

function citingExcerpt(content: DocumentNode, blockId: string) {
  const block = documentBlock(content, blockId);
  return block
    ? documentBlockText(block)
        .replace(/\n/g, ' ')
        .replace(/\ufffc/g, '')
        .trim()
        .slice(0, 160)
    : '';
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
  verifyPassage?: VerifyBookPassage,
  checkCapacity?: CheckResourceCapacity
) {
  const next = { ...draft, revision: draft.revision + 1 };
  const citations = documentCitations(draft.content);
  const targets = new Map<
    string,
    { address: DocumentCitationAddress; blockId: string; excerpt: string }
  >();
  for (const {
    citation: { address },
    blockId,
  } of citations) {
    const key = documentCitationKey(address);
    const matchId = JSON.stringify([key, blockId]);
    if (!targets.has(matchId)) {
      targets.set(matchId, {
        address,
        blockId,
        excerpt: citingExcerpt(draft.content, blockId),
      });
    }
  }
  const stored = checkCapacity
    ? await ResourceModel.findOne(ownedDocument(id, userId), {
        documentContent: 1,
        citationTargets: 1,
      }).lean()
    : undefined;
  if (checkCapacity)
    appAssert(stored?.documentContent, NOT_FOUND, 'Document not found');
  if (targets.size || stored?.documentContent) {
    const current = stored?.documentContent ?? (await getDocument(id, userId));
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
    const verifiedKeys = new Set<string>();
    const savedAddresses = new Set(
      savedCitations.map(({ citation }) => JSON.stringify(citation.address))
    );
    const newAddresses = new Set(
      citations
        .map(({ citation }) => JSON.stringify(citation.address))
        .filter((address) => !savedAddresses.has(address))
    );
    appAssert(
      newAddresses.size <= 100,
      BAD_REQUEST,
      'Add up to 100 new source locations per save.'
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
    for (const { address } of targets.values()) {
      if (isDocumentAddress(address)) continue;
      const key = documentCitationKey(address);
      if (savedKeys.has(key) || verifiedKeys.has(key)) continue;
      appAssert(
        await verifyPassage?.(address),
        UNPROCESSABLE_CONTENT,
        'The cited passage has changed or is unavailable'
      );
      verifiedKeys.add(key);
    }
  }
  const citationTargets = targets.size
    ? [...targets.values()].map(({ address, blockId, excerpt }) => ({
        key: documentCitationKey(address),
        blockId,
        excerpt,
      }))
    : undefined;
  if (checkCapacity && stored) {
    await checkCapacity(
      0,
      resourceContentBytes({ documentContent: next, citationTargets }) -
        resourceContentBytes(stored)
    );
  }
  const result = await ResourceModel.updateOne(
    {
      ...ownedDocument(id, userId),
      'documentContent.revision': { $eq: draft.revision },
    },
    citationTargets
      ? {
          $set: {
            documentContent: next,
            citationTargets,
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
    { name: 1, citationTargets: 1 }
  )
    .sort({ name: 1, _id: 1 })
    .limit(201)
    .lean();
  const keys = new Set([address, ...relatedAddresses].map(documentCitationKey));
  const legacyIds = files
    .filter(({ citationTargets }) =>
      citationTargets?.some(
        (target) => keys.has(target.key) && target.excerpt === undefined
      )
    )
    .map(({ _id }) => _id);
  const legacyContents = legacyIds.length
    ? await ResourceModel.find(
        {
          _id: { $in: legacyIds },
          userId: { $eq: userId },
          deleted: false,
          type: ResourceType.File,
          fileFormat: 'document',
        },
        { documentContent: 1 }
      ).lean()
    : [];
  const legacyById = new Map(
    legacyContents.map((file) => [String(file._id), file.documentContent])
  );
  const legacyIdSet = new Set(legacyIds.map(String));
  return files
    .flatMap(({ _id, name, citationTargets }) => {
      const content = legacyById.get(String(_id))?.content;
      if (legacyIdSet.has(String(_id)) && !content) return [];
      const targets = content
        ? documentCitations(content).map(({ citation, blockId }) => ({
            key: documentCitationKey(citation.address),
            blockId,
            excerpt: citingExcerpt(content, blockId),
          }))
        : (citationTargets ?? []);
      const seen = new Set<string>();
      return targets
        .filter(({ key, blockId }) => keys.has(key) && blockId)
        .filter(({ blockId }) => {
          if (seen.has(blockId)) return false;
          seen.add(blockId);
          return true;
        })
        .map(({ blockId, excerpt }) => ({
          id: String(_id),
          name,
          blockId,
          ...(excerpt ? { excerpt } : {}),
        }));
    })
    .slice(0, 201);
}
