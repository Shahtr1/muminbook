import mongoose, { Schema } from 'mongoose';
import type { TafsirCoverage } from '@muminbook/core';

export interface TafsirSection extends TafsirCoverage {
  uuid: number;
  text: string;
}

interface StoredTafsirSection extends TafsirSection {
  generation: string;
  expiresAt?: Date;
}

const schema = new Schema<StoredTafsirSection>({
  generation: { type: String, required: true },
  uuid: { type: Number, required: true },
  endUuid: { type: Number, required: true },
  passageId: Number,
  from: { type: String, required: true },
  to: { type: String, required: true },
  text: { type: String, default: '' },
  expiresAt: Date,
});
schema.index({ generation: 1, uuid: 1 }, { unique: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SyncedTafsirModel = mongoose.model('SyncedTafsir', schema);
