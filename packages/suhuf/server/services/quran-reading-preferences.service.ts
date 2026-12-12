import {
  QURAN_COLORED_DIVISIONS,
  type QuranDivisionColors,
} from '@muminbook/core';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import { QuranReadingPreferencesModel } from '../models/quran-reading-preferences.model.js';

export async function getQuranReadingPreferences(userId: PrimaryId) {
  return (
    (
      await QuranReadingPreferencesModel.findOne({
        _id: { $eq: userId },
      }).lean()
    )?.colors ?? {}
  );
}

export async function saveQuranReadingPreferences(
  userId: PrimaryId,
  colors: Partial<QuranDivisionColors>
) {
  const changes = Object.fromEntries(
    QURAN_COLORED_DIVISIONS.flatMap((type) => {
      const color = colors[type];
      return color ? [[`colors.${type}`, color]] : [];
    })
  );
  if (!Object.keys(changes).length) return getQuranReadingPreferences(userId);
  const preferences = await QuranReadingPreferencesModel.findOneAndUpdate(
    { _id: { $eq: userId } },
    { $set: changes },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: false }
  )
    .lean()
    .orFail();
  return preferences.colors;
}
