import { z } from 'zod';

export const adminUserIdSchema = z.string().regex(/^[a-f0-9]{24}$/i);

export const createAdminUsersQuerySchema = <
  const Role extends string,
  const Status extends string,
>(
  roles: readonly Role[],
  statuses: readonly Status[]
) =>
  z.object({
    search: z.string().trim().max(120).optional(),
    searchField: z
      .enum(['access', 'createdAt', 'lastSignInAt', 'accountStatusChangedAt'])
      .optional(),
    role: z.enum(roles).optional(),
    verification: z.enum(['verified', 'unverified']).optional(),
    status: z.enum(statuses).optional(),
    sort: z
      .enum([
        'name',
        'access',
        'createdAt',
        'lastSignInAt',
        'accountStatusChangedAt',
      ])
      .optional(),
    direction: z.enum(['asc', 'desc']).optional(),
    page: z
      .string()
      .regex(/^[1-9][0-9]{0,4}$/)
      .transform(Number)
      .optional(),
  });
