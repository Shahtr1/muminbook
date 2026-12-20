import {
  QURAN_COLORED_DIVISIONS,
  type QuranDivisionColors,
  type QuranRecordingSetId,
} from '@muminbook/core';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { QuranReadingPreferencesModel } from '../models/quran-reading-preferences.model.js';
import type { z } from 'zod';
import type { quranReadingPreferencesSchema } from '../schemas/quran-reading-preferences.schema.js';

type Preferences = z.infer<typeof quranReadingPreferencesSchema>;

function serializePreferences(
  preferences?: {
    colors?: Partial<QuranDivisionColors>;
    recordingSetId?: QuranRecordingSetId;
    readingTextScale?: Preferences['readingTextScale'];
  } | null
) {
  const { ar, en } = preferences?.readingTextScale ?? {};
  return {
    ...preferences?.colors,
    ...(preferences?.recordingSetId && {
      recordingSetId: preferences.recordingSetId,
    }),
    ...((ar !== undefined || en !== undefined) && {
      readingTextScale: {
        ...(ar !== undefined && { ar }),
        ...(en !== undefined && { en }),
      },
    }),
  };
}

export async function getQuranReadingPreferences(userId: PrimaryId) {
  const preferences = await QuranReadingPreferencesModel.findOne({
    _id: { $eq: userId },
  }).lean();
  return serializePreferences(preferences);
}

export async function saveQuranReadingPreferences(
  userId: PrimaryId,
  patch: Preferences
) {
  const changes: Record<string, string | number> = Object.fromEntries(
    QURAN_COLORED_DIVISIONS.flatMap((type) => {
      const color = patch[type];
      return color ? [[`colors.${type}`, color]] : [];
    })
  );
  if (patch.recordingSetId) changes.recordingSetId = patch.recordingSetId;
  for (const language of ['ar', 'en'] as const) {
    const scale = patch.readingTextScale?.[language];
    if (scale !== undefined) changes[`readingTextScale.${language}`] = scale;
  }
  if (!Object.keys(changes).length) return getQuranReadingPreferences(userId);
  const preferences = await QuranReadingPreferencesModel.findOneAndUpdate(
    { _id: { $eq: userId } },
    { $set: changes },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: false }
  )
    .lean()
    .orFail();
  return serializePreferences(preferences);
}
