import { describe, expect, it } from 'vitest';
import { READING_TEXT_SCALE } from '@muminbook/core';
import { quranReadingPreferencesSchema } from '../schemas/quran-reading-preferences.schema.js';

describe('account reading text scale', () => {
  it.each([READING_TEXT_SCALE.min, READING_TEXT_SCALE.max])(
    'accepts the inclusive size limit %s for either language',
    (scale) => {
      expect(
        quranReadingPreferencesSchema.parse({ readingTextScale: { ar: scale } })
      ).toEqual({ readingTextScale: { ar: scale } });
      expect(
        quranReadingPreferencesSchema.parse({ readingTextScale: { en: scale } })
      ).toEqual({ readingTextScale: { en: scale } });
      expect(
        quranReadingPreferencesSchema.parse({
          connectionTextScale: { ar: scale, en: scale },
        })
      ).toEqual({ connectionTextScale: { ar: scale, en: scale } });
    }
  );

  it.each([
    { ar: READING_TEXT_SCALE.min - 1 },
    { en: READING_TEXT_SCALE.max + 1 },
    { ar: 100.5 },
    { ar: '110' },
    { en: null },
    { fr: 110 },
  ])('rejects invalid size patches %j', (readingTextScale) => {
    expect(
      quranReadingPreferencesSchema.safeParse({ readingTextScale }).success
    ).toBe(false);
    expect(
      quranReadingPreferencesSchema.safeParse({
        connectionTextScale: readingTextScale,
      }).success
    ).toBe(false);
  });
});
