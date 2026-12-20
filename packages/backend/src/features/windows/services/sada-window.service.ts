import { randomUUID } from 'node:crypto';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import UserModel from '../../account/models/user.model.js';
import { CONFLICT, NOT_FOUND } from '@muminbook/server/constants/http';
import appAssert from '@muminbook/server/utils/appAssert';
import {
  defaultSadaWindow,
  sadaWindowSchema,
  type SadaWindowConfig,
  type SadaPlaylist,
} from '../schemas/sada-window.schema.js';
import { assertWindowSlot, withWindowOpening } from './window-limit.service.js';

export async function getSadaWindow(userId: PrimaryId) {
  const user = await UserModel.findOne({ _id: { $eq: userId } })
    .select('sadaWindow')
    .lean();
  return { ...defaultSadaWindow, ...user?.sadaWindow };
}

export async function saveSadaWindow(
  userId: PrimaryId,
  patch: Partial<SadaWindowConfig>
) {
  if (patch.open === undefined) return updateSadaWindow(userId, patch);
  return withWindowOpening(userId, async () => {
    const current = await getSadaWindow(userId);
    if (patch.open && !current.open) await assertWindowSlot(userId, false);
    return updateSadaWindow(
      userId,
      patch,
      patch.open && !current.open ? randomUUID() : undefined
    );
  });
}

async function updateSadaWindow(
  userId: PrimaryId,
  patch: Partial<SadaWindowConfig>,
  newInstanceId?: string
) {
  const fields = sadaWindowSchema.keyof().options;
  const supplied = fields.filter(
    (field) => field !== 'instanceId' && patch[field] !== undefined
  );
  if (!supplied.length) return getSadaWindow(userId);
  const updates =
    patch.open === false
      ? {
          $unset: Object.fromEntries(
            fields.map((field) => [`sadaWindow.${field}`, 1])
          ),
        }
      : {
          $set: Object.fromEntries([
            ...supplied.map((field) => [`sadaWindow.${field}`, patch[field]]),
            ...(newInstanceId
              ? [['sadaWindow.instanceId', newInstanceId]]
              : []),
          ]),
        };
  const user = await UserModel.findOneAndUpdate(
    {
      _id: { $eq: userId },
      ...(patch.open === undefined && { 'sadaWindow.open': { $eq: true } }),
      ...(patch.instanceId && {
        'sadaWindow.instanceId': { $eq: patch.instanceId },
      }),
      ...(!patch.instanceId &&
        patch.open !== true && { 'sadaWindow.instanceId': { $exists: false } }),
    },
    updates,
    {
      returnDocument: 'after',
      projection: { sadaWindow: 1 },
      timestamps: false,
    }
  ).lean();
  if (!user) return getSadaWindow(userId);
  return { ...defaultSadaWindow, ...user?.sadaWindow };
}

export async function createSadaPlaylist(
  userId: PrimaryId,
  playlist: SadaPlaylist
) {
  const result = await UserModel.updateOne(
    {
      _id: { $eq: userId },
      'sadaWindow.playlists.id': { $ne: playlist.id },
      'sadaWindow.playlists.49': { $exists: false },
    },
    { $push: { 'sadaWindow.playlists': playlist } },
    { timestamps: false }
  );
  if (result.modifiedCount) return playlist;

  const existing = (await getSadaWindow(userId)).playlists?.find(
    ({ id }) => id === playlist.id
  );
  appAssert(existing, CONFLICT, 'You can save up to 50 playlists.');
  return existing;
}

export async function updateSadaPlaylist(
  userId: PrimaryId,
  playlist: SadaPlaylist
) {
  const result = await UserModel.updateOne(
    { _id: { $eq: userId }, 'sadaWindow.playlists.id': { $eq: playlist.id } },
    {
      $set: {
        'sadaWindow.playlists.$.title': playlist.title,
        'sadaWindow.playlists.$.trackIds': playlist.trackIds,
      },
    },
    { timestamps: false }
  );
  appAssert(result.matchedCount, NOT_FOUND, 'Playlist not found.');
  return playlist;
}
