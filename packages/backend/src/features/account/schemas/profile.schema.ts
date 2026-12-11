import { z } from 'zod';
import { genderSchema } from '../../auth/schemas/auth.schema.js';

const name = z.string().trim().min(2).max(50);

export const profileSchema = z.strictObject({
  firstname: name,
  lastname: name,
  dateOfBirth: z.iso
    .date()
    .refine((value) => new Date(value) < new Date(), 'Enter a past date')
    .transform((value) => new Date(value)),
  gender: genderSchema,
});
