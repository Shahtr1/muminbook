import { OK } from '@muminbook/server/constants/http';
import { Types } from 'mongoose';
import { z } from 'zod';
import {
  performAdminSupportAction,
  supportActions,
} from '../services/admin-account-action.service.js';
import { listAdminAudit } from '../services/admin-audit.service.js';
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
