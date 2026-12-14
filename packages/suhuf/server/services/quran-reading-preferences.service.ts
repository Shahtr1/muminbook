import {
  QURAN_COLORED_DIVISIONS,
  type QuranDivisionColors,
  type QuranRecordingSetId,
} from '@muminbook/core';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { QuranReadingPreferencesModel } from '../models/quran-reading-preferences.model.js';

export async function getQuranReadingPreferences(userId: PrimaryId) {
  const preferences = await QuranReadingPreferencesModel.findOne({
    _id: { $eq: userId },
  }).lean();
  return {
    ...preferences?.colors,
    ...(preferences?.recordingSetId && {
      recordingSetId: preferences.recordingSetId,
    }),
  };
}

export async function saveQuranReadingPreferences(
  userId: PrimaryId,
  colors: Partial<QuranDivisionColors> & {
    recordingSetId?: QuranRecordingSetId;
  }
) {
  const changes = Object.fromEntries(
    QURAN_COLORED_DIVISIONS.flatMap((type) => {
      const color = colors[type];
      return color ? [[`colors.${type}`, color]] : [];
    })
  );
  if (colors.recordingSetId) changes.recordingSetId = colors.recordingSetId;
  if (!Object.keys(changes).length) return getQuranReadingPreferences(userId);
  const preferences = await QuranReadingPreferencesModel.findOneAndUpdate(
    { _id: { $eq: userId } },
    { $set: changes },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: false }
  )
    .lean()
    .orFail();
  return {
    ...preferences.colors,
    ...(preferences.recordingSetId && {
      recordingSetId: preferences.recordingSetId,
    }),
  };
}
