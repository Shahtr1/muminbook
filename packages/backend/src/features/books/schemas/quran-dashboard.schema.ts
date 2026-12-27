import { z } from 'zod';

export const quranDashboardQuery = z.strictObject({
  day: z
    .string()
    .regex(/^\d{1,6}$/u)
    .transform(Number),
});
