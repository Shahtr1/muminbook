import type { PrimaryId } from '@muminbook/server/constants/ids';
import FileType from '../fileType.js';
import { CONFLICT } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import SuhufModel, { type SuhufDocument } from '../models/suhuf.model.js';

export async function findBookWorkspaces(userId: PrimaryId, source: string) {
  return SuhufModel.find({
    userId: { $eq: userId },
    opening: { $ne: true },
    'config.panels.tabs': {
      $elemMatch: { fileType: FileType.Reading, source: { $eq: source } },
    },
  })
    .select('_id title')
    .sort({ updatedAt: -1 })
    .lean();
}

export function workspaceFileIds(config: Partial<SuhufDocument['config']>) {
  const ids: string[] = [];
  for (const panel of config.panels ?? []) {
    for (const tab of panel.tabs ?? [])
      if (tab.fileType === FileType.User && tab.source) ids.push(tab.source);
  }
  const normalized = ids.map((id) => id.toLowerCase());
  appAssert(
    new Set(normalized).size === normalized.length,
    CONFLICT,
    'A file can only appear once in a Suhuf.'
  );
  return normalized;
}

export async function findFileWorkspace(userId: PrimaryId, fileId: string) {
  return SuhufModel.findOne({
    userId: { $eq: userId },
    $or: [
      { fileIds: { $eq: fileId } },
      {
        'config.panels.tabs': {
          $elemMatch: { fileType: FileType.User, source: { $eq: fileId } },
        },
      },
    ],
  });
}

export function ensureWorkspaceFileOwnershipIndex() {
  return SuhufModel.createIndexes();
}
