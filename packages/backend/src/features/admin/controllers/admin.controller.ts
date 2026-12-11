import { OK } from '@muminbook/server/constants/http';
import { Types } from 'mongoose';
import { z } from 'zod';
import {
  performAdminSupportAction,
  supportActions,
} from '../services/admin-account-action.service.js';
import { listAdminAudit } from '../services/admin-audit.service.js';
import {
  adminAccountStates,
  changeAdminAccountState,
} from '../services/admin-account-state.service.js';
import catchErrors from '@muminbook/server/utils/catchErrors';
import {
  adminUserIdSchema,
  adminUsersQuerySchema,
} from '../schemas/admin-users.schema.js';
import {
  getAdminUser,
  listAdminUsers,
} from '../services/admin-users.service.js';

export const listAdminUsersHandler = catchErrors(async (req, res) => {
  res
    .status(OK)
    .json(await listAdminUsers(adminUsersQuerySchema.parse(req.query)));
});

export const getAdminUserHandler = catchErrors(async (req, res) => {
  res
    .status(OK)
    .json(await getAdminUser(adminUserIdSchema.parse(req.params.id)));
});

export const adminSupportActionHandler = catchErrors(async (req, res) => {
  const targetId = new Types.ObjectId(adminUserIdSchema.parse(req.params.id));
  const action = z.enum(supportActions).parse(req.params.action);
  await performAdminSupportAction(req.userId!, targetId, action);
  res.status(OK).json({ message: 'Account action completed' });
});

export const getAdminAuditHandler = catchErrors(async (req, res) => {
  const targetId = new Types.ObjectId(adminUserIdSchema.parse(req.params.id));
  res.status(OK).json(await listAdminAudit(targetId));
});

export const adminAccountStateHandler = catchErrors(async (req, res) => {
  const targetId = new Types.ObjectId(adminUserIdSchema.parse(req.params.id));
  const action = z.enum(adminAccountStates).parse(req.params.action);
  const { reason, password } = z
    .object({
      reason:
        action === 'restore'
          ? z.string().trim().max(500).optional()
          : z.string().trim().min(3).max(500),
      password:
        action === 'delete'
          ? z.string().min(6).max(255)
          : z.string().optional(),
      confirm: z.literal(true),
    })
    .parse(req.body);
  res.status(OK).json(
    await changeAdminAccountState(req.userId!, targetId, {
      action,
      reason,
      password,
    })
  );
});
