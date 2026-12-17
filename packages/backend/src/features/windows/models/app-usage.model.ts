import mongoose from 'mongoose';
import { analyticsApps } from '@muminbook/core';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true },
  app: { type: String, enum: Object.keys(analyticsApps), required: true },
  day: { type: Date, required: true },
});

schema.index({ userId: 1, app: 1, day: 1 }, { unique: true });
schema.index({ day: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export const AppUsage = mongoose.model('AppUsage', schema);
