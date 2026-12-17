import mongoose, { Schema } from 'mongoose';
import type { TranslationFootnote } from '@muminbook/core';

export interface SyncedQuranTranslation {
  uuid: number;
  text: string;
  sourceText: string;
  footnotes: TranslationFootnote[];
}

interface StoredTranslation extends SyncedQuranTranslation {
  generation: string;
  expiresAt?: Date;
}

const footnoteSchema = new Schema<TranslationFootnote>(
  { id: Number, text: String, offset: Number, marker: String },
  { _id: false }
);

const translationSchema = new Schema<StoredTranslation>({
  uuid: { type: Number, required: true },
  generation: { type: String, required: true },
  text: { type: String, required: true },
  sourceText: { type: String, required: true },
  footnotes: { type: [footnoteSchema], required: true },
  expiresAt: Date,
});
translationSchema.index({ generation: 1, uuid: 1 }, { unique: true });
translationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SyncedQuranTranslationModel = mongoose.model(
  'SyncedQuranTranslation',
  translationSchema,
  'quran_synced_translations'
);
