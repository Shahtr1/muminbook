import z from 'zod';
import { QURAN_AYAH_COUNT, QuranDivisionType } from '@muminbook/core';
import QuranCategoryType from '../quranCategoryType.js';

export const bookPageSchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(40),

    category: z.nativeEnum(QuranCategoryType).optional(),

    divisionType: z.nativeEnum(QuranDivisionType).optional(),

    // Anchor for Surah/Juz/etc
    divisionNumber: z.coerce.number().int().optional(),

    // Forward cursor
    afterUuid: z.coerce.number().int().optional(),

    // Backward cursor
    beforeUuid: z.coerce.number().int().optional(),

    context: z.enum(['true']).optional(),
    atUuid: z.coerce.number().int().min(1).max(QURAN_AYAH_COUNT).optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.atUuid !== undefined &&
      (data.context !== 'true' ||
        data.divisionNumber !== undefined ||
        data.afterUuid !== undefined ||
        data.beforeUuid !== undefined)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'atUuid requires context and a standalone ayah ID',
        path: ['atUuid'],
      });
    }
    if (data.divisionNumber !== undefined && !data.divisionType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'divisionType is required when divisionNumber is provided',
        path: ['divisionType'],
      });
    }

    if (data.afterUuid !== undefined && data.beforeUuid !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cannot use afterUuid and beforeUuid together',
        path: ['afterUuid'],
      });
    }

    if (
      data.divisionNumber !== undefined &&
      (data.afterUuid !== undefined || data.beforeUuid !== undefined)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Cannot use divisionNumber together with afterUuid/beforeUuid',
        path: ['divisionNumber'],
      });
    }
  });

export type BookPageQuery = z.infer<typeof bookPageSchema>;
