import catchErrors from '@muminbook/server/utils/catchErrors';
import UserModel from '../models/user.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { NOT_FOUND, OK } from '@muminbook/server/constants/http';
import UserRoleModel from '../../auth/models/user-role.model.js';
import { RoleDocument } from '../../auth/models/role.model.js';
import { profileSchema } from '../schemas/profile.schema.js';
import AccountChallengeModel from '../models/account-challenge.model.js';
import { defaultAppsDashboard, productLimits } from '@muminbook/core';
import { appsDashboardSchema } from '../schemas/apps-dashboard.schema.js';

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

  const backupPending =
    !user.backupEmail &&
    Boolean(
      await AccountChallengeModel.exists({
        userId,
        purpose: 'verify-backup-email',
        sessionVersion: user.sessionVersion ?? null,
        expiresAt: { $gt: new Date() },
        remainingAttempts: { $gt: 0 },
      })
    );
  return res
    .status(OK)
    .json({ ...user.omitPassword(), roles, backupPending, productLimits });
});

export const updateProfileHandler = catchErrors(async (req, res) => {
  const { firstname, lastname, dateOfBirth, gender } = profileSchema.parse(
    req.body
  );
  const user = await UserModel.findOneAndUpdate(
    { _id: { $eq: req.userId }, accountStatus: { $in: ['active', null] } },
    { $set: { firstname, lastname, dateOfBirth, gender } },
    { returnDocument: 'after' }
  );
  appAssert(user, NOT_FOUND, 'User not found');
  res.status(OK).json(user.omitPassword());
});

export const updateAppsDashboardHandler = catchErrors(async (req, res) => {
  const { view, sort } = appsDashboardSchema.parse(req.body);
  const user = await UserModel.findOneAndUpdate(
    { _id: { $eq: req.userId }, accountStatus: { $in: ['active', null] } },
    {
      $set: {
        ...(view !== undefined && { 'appsDashboard.view': view }),
        ...(sort !== undefined && { 'appsDashboard.sort': sort }),
      },
    },
    { returnDocument: 'after', timestamps: false }
  ).lean();
  appAssert(user, NOT_FOUND, 'User not found');
  res.status(OK).json({ ...defaultAppsDashboard, ...user.appsDashboard });
});
