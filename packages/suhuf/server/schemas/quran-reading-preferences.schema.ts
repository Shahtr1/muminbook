import { z } from 'zod';
const recordingSetIdSchema = z.string().regex(/^[1-9][0-9]{0,14}$/u);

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
