import { z } from 'zod';
import {
  accountNameSchema,
  genderSchema,
} from '../../auth/schemas/auth.schema.js';

export const profileSchema = z.strictObject({
  firstname: accountNameSchema('First name'),
  lastname: accountNameSchema('Last name'),
  dateOfBirth: z.iso
    .date()
    .refine((value) => new Date(value) < new Date(), 'Enter a past date')
    .transform((value) => new Date(value)),
  gender: genderSchema,
});
