import { z } from 'zod';
import { recordingSetIdSchema } from './chapter-recitation.schema.js';

const color = z.string().regex(/^#[0-9a-f]{6}$/i);

export const quranReadingPreferencesSchema = z
  .strictObject({
    juz: color,
    manzil: color,
    hizb: color,
    ruku: color,
    recordingSetId: recordingSetIdSchema,
  })
  .partial();
