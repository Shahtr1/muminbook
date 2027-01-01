import { isHadithCollection, QURAN_AYAH_COUNT } from '@muminbook/core';
import { z } from 'zod';

export const passageCitationQuery = z
  .object({
    source: z.string().min(1).max(100),
    uuid: z
      .string()
      .regex(/^[1-9][0-9]{0,9}$/)
      .transform(Number)
      .pipe(z.number().int()),
    language: z.enum(['en', 'ar']).optional(),
    workspaceId: z
      .string()
      .regex(/^[a-f0-9]{24}$/i)
      .optional(),
  })
  .refine(
    ({ source, uuid }) => isHadithCollection(source) || uuid <= QURAN_AYAH_COUNT
  );
