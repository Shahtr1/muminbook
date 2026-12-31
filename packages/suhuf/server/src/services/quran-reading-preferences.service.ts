import { QURAN_COLORED_DIVISIONS } from '@muminbook/core';
import { NOT_FOUND } from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import type { z } from 'zod';
import SuhufModel from '../models/suhuf.model.js';
import type { quranReadingPreferencesSchema } from '../schemas/quran-reading-preferences.schema.js';

type Preferences = z.infer<typeof quranReadingPreferencesSchema>;
const scaleFields = ['readingTextScale', 'connectionTextScale'] as const;

export async function getQuranReadingPreferences(
  userId: PrimaryId,
  workspaceId: string
) {
  const workspace = await SuhufModel.findOne({
    _id: { $eq: workspaceId },
    userId: { $eq: userId },
  })
    .select('readingPreferences')
    .lean();
  appAssert(workspace, NOT_FOUND, 'Suhuf not found');
  return workspace.readingPreferences ?? {};
}

export async function saveQuranReadingPreferences(
  userId: PrimaryId,
  workspaceId: string,
  patch: Preferences
) {
  const changes: Record<string, string | number> = Object.fromEntries(
    QURAN_COLORED_DIVISIONS.flatMap((type) => {
      const color = patch[type];
      return color ? [[`readingPreferences.${type}`, color]] : [];
    })
  );
  if (patch.recordingSetId)
    changes['readingPreferences.recordingSetId'] = patch.recordingSetId;
  for (const field of scaleFields) {
    for (const language of ['ar', 'en'] as const) {
      const scale = patch[field]?.[language];
      if (scale !== undefined)
        changes[`readingPreferences.${field}.${language}`] = scale;
    }
  }
  if (!Object.keys(changes).length)
    return getQuranReadingPreferences(userId, workspaceId);
  const workspace = await SuhufModel.findOneAndUpdate(
    { _id: { $eq: workspaceId }, userId: { $eq: userId } },
    { $set: changes },
    { returnDocument: 'after', projection: 'readingPreferences' }
  ).lean();
  appAssert(workspace, NOT_FOUND, 'Suhuf not found');
  return workspace.readingPreferences ?? {};
}
