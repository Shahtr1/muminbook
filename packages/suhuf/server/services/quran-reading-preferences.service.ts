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
const scaleFields = ['readingTextScale', 'connectionTextScale'] as const;

function serializePreferences(
  preferences?: {
    colors?: Partial<QuranDivisionColors>;
    recordingSetId?: QuranRecordingSetId;
    readingTextScale?: Preferences['readingTextScale'];
    connectionTextScale?: Preferences['connectionTextScale'];
  } | null
) {
  const scales: Pick<Preferences, (typeof scaleFields)[number]> = {};
  for (const field of scaleFields) {
    const { ar, en } = preferences?.[field] ?? {};
    if (ar !== undefined || en !== undefined) {
      scales[field] = {
        ...(ar !== undefined && { ar }),
        ...(en !== undefined && { en }),
      };
    }
  }
  return {
    ...preferences?.colors,
    ...(preferences?.recordingSetId && {
      recordingSetId: preferences.recordingSetId,
    }),
    ...scales,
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
  for (const field of scaleFields) {
    for (const language of ['ar', 'en'] as const) {
      const scale = patch[field]?.[language];
      if (scale !== undefined) changes[`${field}.${language}`] = scale;
    }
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
