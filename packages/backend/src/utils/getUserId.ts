import { PrimaryId } from '@muminbook/server/constants/ids';
import UserModel from '../features/account/models/user.model.js';
import appAssert from '@muminbook/server/utils/appAssert';
import { NOT_FOUND } from '@muminbook/server/constants/http';

export const getUserId = async (req: any): Promise<PrimaryId> => {
  const user = await UserModel.findById(req.userId);
  appAssert(user, NOT_FOUND, 'User not found');
  return user._id as PrimaryId;
};
