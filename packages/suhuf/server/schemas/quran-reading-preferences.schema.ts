import { z } from 'zod';
import { READING_TEXT_SCALE } from '@muminbook/core';
const recordingSetIdSchema = z.string().regex(/^[1-9][0-9]{0,14}$/u);

const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const textScale = z
  .number()
  .int()
  .min(READING_TEXT_SCALE.min)
  .max(READING_TEXT_SCALE.max);
const languageScales = z
  .strictObject({ ar: textScale, en: textScale })
  .partial();

export const quranReadingPreferencesSchema = z
  .strictObject({
    juz: color,
    manzil: color,
    hizb: color,
    ruku: color,
    recordingSetId: recordingSetIdSchema,
    readingTextScale: languageScales,
    connectionTextScale: languageScales,
  })
  .partial();
