import { z } from 'zod';
import { nameSchema } from '@muminbook/server/schemas/name.schema';

export const createSuhufSchema = z.object({
  title: z.string().min(1).max(100).optional(),
});

export const titleSchema = z.object({
  title: nameSchema,
});

export const openSourceSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('book'),
    source: z.enum([
      'indopak',
      'sahih',
      'ibn-kathir',
      'sahih-bukhari',
      'sahih-muslim',
    ]),
    name: z.string().trim().min(1).max(100).optional(),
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
