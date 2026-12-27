import { PrimaryId } from '@muminbook/server/constants/ids';
import { createNameSearch } from '@muminbook/core';
import ResourceModel, { ResourceDocument } from '../models/resource.model.js';
import ResourceType from '../resourceType.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { NOT_FOUND } from '@muminbook/server/constants/http';
import { isObjectIdOrHexString } from 'mongoose';

export type ResourcePreview = Pick<
  ResourceDocument,
  '_id' | 'name' | 'type' | 'pinned' | 'fileFormat'
> & {
  empty?: boolean;
};

export async function searchPersonalResources(
  query: string,
  userId: PrimaryId
) {
  const search = createNameSearch(query);
  const limit = 50;
  const candidateLimit = 5_000;
  const candidates = ResourceModel.find({
    userId: { $eq: userId },
    deleted: false,
    path: /^my-files\//,
    $or: [
      { type: ResourceType.Folder },
      { type: ResourceType.File, fileFormat: 'document' },
    ],
  })
    .select('_id name type path fileFormat')
    .sort({ type: -1, name: 1, _id: 1 })
    .limit(candidateLimit + 1)
    .lean()
    .cursor();
  const ranked = new Map<
    number,
    {
      _id: PrimaryId;
      name: string;
      type: ResourceType;
      path: string;
      fileFormat?: 'document';
    }[]
  >();
  let count = 0;
  let inspected = 0;
  for await (const item of candidates) {
    if (++inspected > candidateLimit) break;
    const score = search.score(item.name);
    if (!score) continue;
    count++;
    const bucket = ranked.get(score) ?? [];
    if (bucket.length < limit) bucket.push(item);
    ranked.set(score, bucket);
  }
  const visible = [...ranked.keys()]
    .sort((left, right) => right - left)
    .flatMap((score) => ranked.get(score) ?? [])
    .slice(0, limit);
  const folders = visible
    .filter(({ type }) => type === ResourceType.Folder)
    .map(({ _id }) => _id);
  const childCounts = await buildChildCountMap(folders, userId);
  return {
    matches: visible.map((item) =>
      item.type === ResourceType.Folder
        ? { ...item, empty: !childCounts.has(String(item._id)) }
        : item
    ),
    hasMore: count > limit || inspected > candidateLimit,
  };
}

export async function getOwnedFileStates(
  userId: PrimaryId,
  fileIds: readonly string[]
) {
  const ids = fileIds.filter((id) => isObjectIdOrHexString(id));
  if (!ids.length) return new Map<string, boolean>();
  const files = await ResourceModel.find({
    _id: { $in: ids },
    userId: { $eq: userId },
    type: ResourceType.File,
  })
    .select('_id deleted')
    .lean();
  const states = new Map(
    files.map((file) => [String(file._id), file.deleted === true])
  );
  const result = new Map<string, boolean>();
  for (const id of ids) {
    const deleted = states.get(id.toLowerCase());
    if (deleted !== undefined) result.set(id, deleted);
  }
  return result;
}

export async function getFileDetails(fileId: PrimaryId, userId: PrimaryId) {
  const file = await ResourceModel.findOne({
    _id: fileId,
    userId,
    type: ResourceType.File,
    deleted: false,
  });
  appAssert(file, NOT_FOUND, 'File not found');
  return {
    path: file.path,
    ...(file.fileFormat && { fileFormat: file.fileFormat }),
  };
}

export const getResourceChildren = async (
  folderPath: string | undefined,
  userId: PrimaryId
): Promise<ResourcePreview[]> => {
  const path = folderPath || 'my-files';

  const folder = await findFolder(path, userId);

  appAssert(folder, NOT_FOUND, 'Folder not found');

  const children = await ResourceModel.find(
    {
      parent: folder._id,
      userId,
      deleted: false,
    },
    { documentContent: 0, citationTargets: 0 }
  );

  if (children.length === 0) return [];

  const folderIds = children
    .filter((child) => child.type === ResourceType.Folder)
    .map((f) => f._id);

  const childCountMap = folderIds.length
    ? await buildChildCountMap(folderIds, userId)
    : new Map<string, number>();

  const formattedChildren = children.map((child) =>
    formatChild(child as ResourceDocument, childCountMap)
  );

  return sortChildrenForDisplay(formattedChildren, path);
};

async function findFolder(path: string, userId: PrimaryId) {
  return ResourceModel.findOne({
    path: { $eq: path },
    type: ResourceType.Folder,
    userId,
    deleted: false,
  });
}

async function buildChildCountMap(folderIds: PrimaryId[], userId: PrimaryId) {
  if (!folderIds || folderIds.length === 0) return new Map<string, number>();

  const childCounts = await ResourceModel.aggregate([
    { $match: { parent: { $in: folderIds }, userId, deleted: false } },
    { $group: { _id: '$parent', count: { $sum: 1 } } },
  ]);

  return new Map(
    childCounts.map((item: any) => [item._id.toString(), item.count])
  );
}

function formatChild(
  child: ResourceDocument,
  childCountMap: Map<string, number>
): ResourcePreview {
  const isFolder = child.type === ResourceType.Folder;
  const empty = isFolder
    ? !childCountMap.get((child._id as PrimaryId).toString())
    : undefined;

  return {
    _id: child._id,
    name: child.name,
    type: child.type,
    empty,
    pinned: child.pinned,
    ...(child.fileFormat && { fileFormat: child.fileFormat }),
  };
}

/**
 * Sort children for UI display:
 * - If on root ('my-files'), place the folder named 'lost+found' first
 * - Then all other folders
 * - Then files
 */
function sortChildrenForDisplay(children: ResourcePreview[], path: string) {
  const isRoot = path === 'my-files';

  // Find the special 'lost+found' folder (only relevant at root)
  const lostFound = isRoot
    ? children.find(
        (c) => c.type === ResourceType.Folder && c.name === 'lost+found'
      )
    : undefined;

  // Collect all folders except the special one
  const folders = children.filter(
    (c) => c.type === ResourceType.Folder && c !== lostFound
  );

  // Collect non-folder children (files)
  const files = children.filter((c) => c.type !== ResourceType.Folder);

  // Compose final ordering
  return lostFound ? [lostFound, ...folders, ...files] : [...folders, ...files];
}
