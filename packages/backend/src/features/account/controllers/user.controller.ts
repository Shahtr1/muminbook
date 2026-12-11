import catchErrors from '@muminbook/server/utils/catchErrors';
import UserModel from '../models/user.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { NOT_FOUND, OK } from '@muminbook/server/constants/http';
import UserRoleModel from '../../auth/models/user-role.model.js';
import { RoleDocument } from '../../auth/models/role.model.js';
import { profileSchema } from '../schemas/profile.schema.js';

export const getUserHandler = catchErrors(async (req, res) => {
  const user = await UserModel.findById(req.userId);
  appAssert(user, NOT_FOUND, 'User not found');

  const userId = user._id;

  const userRoles = await UserRoleModel.find({ userId }).populate<{
    roleId: RoleDocument;
  }>('roleId');

  appAssert(userRoles.length > 0, NOT_FOUND, 'User has no assigned roles');

  const roles = userRoles
    .map((userRole) => userRole.roleId?.type)
    .filter(Boolean);

  return res.status(OK).json({ ...user.omitPassword(), roles });
});

export const updateProfileHandler = catchErrors(async (req, res) => {
  const changes = profileSchema.parse(req.body);
  const user = await UserModel.findOneAndUpdate(
    { _id: req.userId, accountStatus: { $in: ['active', null] } },
    { $set: changes },
    { returnDocument: 'after' }
  );
  appAssert(user, NOT_FOUND, 'User not found');
  res.status(OK).json(user.omitPassword());
});
