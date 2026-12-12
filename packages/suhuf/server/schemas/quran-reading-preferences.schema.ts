import { z } from 'zod';

const color = z.string().regex(/^#[0-9a-f]{6}$/i);

export const quranReadingPreferencesSchema = z
  .strictObject({
    juz: color,
    manzil: color,
    hizb: color,
    ruku: color,
  })
  .partial();
