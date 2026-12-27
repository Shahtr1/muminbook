import { z } from 'zod';
import { nameSchema } from '@muminbook/server/schemas/name.schema';
import { QURAN_AYAH_COUNT, QuranDivisionType } from '@muminbook/core';

export const createSuhufSchema = z.strictObject({
  title: nameSchema.optional(),
});

export const workspaceIdSchema = z.string().regex(/^[a-f\d]{24}$/i);

export const titleSchema = z.object({
  title: nameSchema,
});

export const openSourceSchema = z.discriminatedUnion('kind', [
  z
    .strictObject({
      kind: z.literal('book'),
      source: z.enum([
        'indopak',
        'sahih',
        'ibn-kathir',
        'sahih-bukhari',
        'sahih-muslim',
      ]),
      name: z.string().trim().min(1).max(100).optional(),
      ayahUuid: z.number().int().min(1).max(QURAN_AYAH_COUNT).optional(),
      division: z
        .discriminatedUnion('divisionType', [
          z.strictObject({
            divisionType: z.literal(QuranDivisionType.Surah),
            divisionNumber: z.number().int().min(1).max(114),
          }),
          z.strictObject({
            divisionType: z.literal(QuranDivisionType.Juz),
            divisionNumber: z.number().int().min(1).max(30),
          }),
        ])
        .optional(),
    })
    .refine(({ source, division }) => !division || source === 'indopak', {
      path: ['division'],
      message: 'Choose the Arabic Quran to open a Quran division.',
    })
    .refine(
      ({ division, ayahUuid }) =>
        ayahUuid === undefined ||
        division?.divisionType === QuranDivisionType.Surah,
      {
        path: ['ayahUuid'],
        message: 'Choose a surah to open at an ayah.',
      }
    ),
  z.strictObject({
    kind: z.literal('file'),
    source: z
      .string()
      .regex(/^[a-fA-F0-9]{24}$/)
      .transform((id) => id.toLowerCase()),
    name: z.string().trim().min(1).max(100).optional(),
  }),
]);
