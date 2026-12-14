import type { PrimaryId } from '@muminbook/server/constants/ids';
import UserModel from '../../account/models/user.model.js';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  defaultPlayerWindow,
  playerWindowSchema,
  type PlayerWindowConfig,
  type PlayerPlaylist,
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

export async function createPlayerPlaylist(
  userId: PrimaryId,
  playlist: PlayerPlaylist
) {
  const result = await UserModel.updateOne(
    {
      _id: { $eq: userId },
      'playerWindow.playlists.id': { $ne: playlist.id },
      'playerWindow.playlists.49': { $exists: false },
    },
    { $push: { 'playerWindow.playlists': playlist } },
    { timestamps: false }
  );
  if (result.modifiedCount) return playlist;

  const existing = (await getPlayerWindow(userId)).playlists?.find(
    ({ id }) => id === playlist.id
  );
  appAssert(existing, CONFLICT, 'You can save up to 50 playlists.');
  return existing;
}

export async function updatePlayerPlaylist(
  userId: PrimaryId,
  playlist: PlayerPlaylist
) {
  const result = await UserModel.updateOne(
    { _id: { $eq: userId }, 'playerWindow.playlists.id': { $eq: playlist.id } },
    {
      $set: {
        'playerWindow.playlists.$.title': playlist.title,
        'playerWindow.playlists.$.trackIds': playlist.trackIds,
      },
    },
    { timestamps: false }
  );
  appAssert(result.matchedCount, NOT_FOUND, 'Playlist not found.');
  return playlist;
}
