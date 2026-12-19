import type { PrimaryId } from '@muminbook/server/constants/ids';
import FileType from '../fileType.js';
import { CONFLICT } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import SuhufModel, { type SuhufDocument } from '../models/suhuf.model.js';

export async function findBookWorkspaces(userId: PrimaryId, source: string) {
  return SuhufModel.find({
    userId: { $eq: userId },
    opening: { $ne: true },
    $or: [
      {
        'config.panels.tabs': {
          $elemMatch: { fileType: FileType.Reading, source: { $eq: source } },
        },
      },
      {
        'config.panels': {
          $elemMatch: {
            fileType: FileType.Reading,
            source: { $eq: source },
            tabs: { $exists: false },
          },
        },
      },
    ],
  })
    .select('_id title')
    .sort({ updatedAt: -1 })
    .lean();
}

export function workspaceFileIds(config: Partial<SuhufDocument['config']>) {
  const ids: string[] = [];
  for (const panel of config.panels ?? []) {
    if (panel.tabs) {
      for (const tab of panel.tabs)
        if (tab.fileType === 'user' && tab.source) ids.push(tab.source);
    } else if (panel.fileType === 'user' && (panel.source || panel.fileId))
      ids.push(panel.source ?? panel.fileId!);
  }
  if (!config.panels?.some((panel) => panel.tabs)) {
    for (const tab of config.layout?.fileTabs ?? [])
      if (!ids.includes(tab.id)) ids.push(tab.id);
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
      { 'config.layout.fileTabs.id': { $eq: fileId } },
      {
        'config.panels': {
          $elemMatch: {
            fileType: FileType.User,
            tabs: { $exists: false },
            source: { $eq: fileId },
          },
        },
      },
    ],
  });
}
