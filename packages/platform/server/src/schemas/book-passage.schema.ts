import { z } from 'zod';

export const bookPassageAddressSchema = z.strictObject({
  source: z.string().min(1).max(100),
  edition: z.string().min(1).max(180),
  kind: z.string().min(1).max(50),
  passage: z.string().min(1).max(100),
});
