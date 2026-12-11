import { z } from 'zod';
import { accountStatuses } from '../../account/models/user.model.js';
import RoleType from '../../auth/roleType.js';

export const adminUserIdSchema = z.string().regex(/^[a-f0-9]{24}$/i);

export const adminUsersQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  role: z.enum(RoleType).optional(),
  verification: z.enum(['verified', 'unverified']).optional(),
  status: z.enum(accountStatuses).optional(),
  page: z
    .string()
    .regex(/^[1-9][0-9]{0,4}$/)
    .transform(Number)
    .optional(),
});
