import { OK } from '@muminbook/server/constants/http';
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
