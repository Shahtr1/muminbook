import { QURAN_AYAH_COUNT } from '@muminbook/core';
import { z } from 'zod';

export const passageCitationQuery = z.object({
  source: z.string().min(1).max(100),
  uuid: z
    .string()
    .regex(/^[1-9][0-9]{0,3}$/)
    .transform(Number)
    .pipe(z.number().max(QURAN_AYAH_COUNT)),
});
