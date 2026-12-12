import mongoose from 'mongoose';
import type { QuranDivisionColors } from '@muminbook/core';

interface QuranReadingPreferences {
  _id: mongoose.Types.ObjectId;
  colors: Partial<QuranDivisionColors>;
}

const colors = new mongoose.Schema<Partial<QuranDivisionColors>>(
  { juz: String, manzil: String, hizb: String, ruku: String },
  { _id: false }
);

const schema = new mongoose.Schema<QuranReadingPreferences>({
  _id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  colors: { type: colors, default: () => ({}) },
});

export const QuranReadingPreferencesModel: mongoose.Model<QuranReadingPreferences> =
  mongoose.model<QuranReadingPreferences>('QuranReadingPreferences', schema);
