import { z } from 'zod';
import { nameSchema } from '@muminbook/server/schemas/name.schema';
import { QuranDivisionType } from '@muminbook/core';

export const createSuhufSchema = z.object({
  title: z.string().min(1).max(100).optional(),
});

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
    }),
  z.strictObject({
    kind: z.literal('file'),
    source: z
      .string()
      .regex(/^[a-fA-F0-9]{24}$/)
      .transform((id) => id.toLowerCase()),
    name: z.string().trim().min(1).max(100).optional(),
  }),
]);
