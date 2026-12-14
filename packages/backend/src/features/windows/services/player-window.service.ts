import type { PrimaryId } from '@muminbook/server/constants/ids';
import UserModel from '../../account/models/user.model.js';
import {
  defaultPlayerWindow,
  playerWindowSchema,
  type PlayerWindowConfig,
} from '../schemas/player-window.schema.js';

export async function getPlayerWindow(userId: PrimaryId) {
  const user = await UserModel.findOne({ _id: { $eq: userId } })
    .select('playerWindow')
    .lean();
  return { ...defaultPlayerWindow, ...user?.playerWindow };
}

export async function savePlayerWindow(
  userId: PrimaryId,
  patch: Partial<PlayerWindowConfig>
) {
  const updates = Object.fromEntries(
    playerWindowSchema
      .keyof()
      .options.filter((field) => patch[field] !== undefined)
      .map((field) => [`playerWindow.${field}`, patch[field]])
  );
  if (!Object.keys(updates).length) return getPlayerWindow(userId);
  const user = await UserModel.findOneAndUpdate(
    { _id: { $eq: userId } },
    { $set: updates },
    {
      returnDocument: 'after',
      projection: { playerWindow: 1 },
      timestamps: false,
    }
  ).lean();
  return { ...defaultPlayerWindow, ...user?.playerWindow };
}
