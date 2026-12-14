import { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import UserModel from '../../account/models/user.model.js';
import {
  defaultPlayerWindow,
  playerPlaylistSchema,
  playerWindowPatchSchema,
} from '../schemas/player-window.schema.js';
import {
  getPlayerWindow,
  savePlayerWindow,
  createPlayerPlaylist,
  updatePlayerPlaylist,
} from '../services/player-window.service.js';

vi.mock('../../account/models/user.model.js', () => ({
  default: { findOne: vi.fn(), findOneAndUpdate: vi.fn(), updateOne: vi.fn() },
}));

const owner = new Types.ObjectId();
const select = vi.fn();
const lean = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  select.mockReturnValue({ lean });
  vi.mocked(UserModel.findOne).mockReturnValue({ select } as never);
  vi.mocked(UserModel.findOneAndUpdate).mockReturnValue({ lean } as never);
});

it('loads the signed-in account settings and supplies defaults for existing accounts', async () => {
  lean.mockResolvedValue({});
  await expect(getPlayerWindow(owner)).resolves.toEqual(defaultPlayerWindow);
  expect(UserModel.findOne).toHaveBeenCalledWith({ _id: { $eq: owner } });
  expect(select).toHaveBeenCalledWith('playerWindow');
  expect(UserModel.findOneAndUpdate).not.toHaveBeenCalled();
});

it('updates only supplied window settings without inserting another record', async () => {
  lean.mockResolvedValue({
    playerWindow: { open: false, category: 'Reciters' },
  });
  await expect(savePlayerWindow(owner, { open: false })).resolves.toMatchObject(
    {
      open: false,
      category: 'Reciters',
    }
  );
  expect(UserModel.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: { $eq: owner } },
    { $set: { 'playerWindow.open': false } },
    {
      returnDocument: 'after',
      projection: { playerWindow: 1 },
      timestamps: false,
    }
  );
});

it('rejects invalid config and unexpected request fields', () => {
  expect(playerWindowPatchSchema.safeParse({ open: 'true' }).success).toBe(
    false
  );
  expect(playerWindowPatchSchema.safeParse({ view: 'other' }).success).toBe(
    false
  );
  expect(
    playerWindowPatchSchema.safeParse({ accountStatus: 'active' }).success
  ).toBe(false);
});

const playlist = {
  id: '92a405e6-7b6e-4351-9d23-b2ab7375bdc2',
  title: 'Study recitations',
  trackIds: ['sample-112-1', 'sample-1-1'],
};

it('accepts only selected sample recitations and keeps their order', () => {
  expect(playerPlaylistSchema.parse(playlist)).toEqual(playlist);
  const fullCatalog = Array.from({ length: 114 }, (_, index) =>
    Array.from(
      { length: 5 },
      (_, reciter) => `sample-${index + 1}-${reciter + 1}`
    )
  ).flat();
  expect(
    playerPlaylistSchema.parse({ ...playlist, trackIds: fullCatalog }).trackIds
  ).toEqual(fullCatalog);
  for (const trackIds of [
    [],
    ['sample-0-1'],
    ['sample-115-1'],
    ['sample-114-6'],
    ['sample-1-1', 'sample-1-1'],
  ]) {
    expect(
      playerPlaylistSchema.safeParse({ ...playlist, trackIds }).success
    ).toBe(false);
  }
});

it('creates once and returns the saved playlist when a request is retried', async () => {
  vi.mocked(UserModel.updateOne)
    .mockResolvedValueOnce({ modifiedCount: 1 } as never)
    .mockResolvedValueOnce({ modifiedCount: 0 } as never);
  lean.mockResolvedValue({ playerWindow: { playlists: [playlist] } });
  await expect(createPlayerPlaylist(owner, playlist)).resolves.toEqual(
    playlist
  );
  await expect(createPlayerPlaylist(owner, playlist)).resolves.toEqual(
    playlist
  );
  expect(UserModel.updateOne).toHaveBeenCalledWith(
    {
      _id: { $eq: owner },
      'playerWindow.playlists.id': { $ne: playlist.id },
      'playerWindow.playlists.49': { $exists: false },
    },
    { $push: { 'playerWindow.playlists': playlist } },
    { timestamps: false }
  );
});

it('scopes a reorder to the account and playlist and rejects an absent playlist', async () => {
  vi.mocked(UserModel.updateOne)
    .mockResolvedValueOnce({ matchedCount: 1 } as never)
    .mockResolvedValueOnce({ matchedCount: 0 } as never);
  await expect(updatePlayerPlaylist(owner, playlist)).resolves.toEqual(
    playlist
  );
  expect(UserModel.updateOne).toHaveBeenCalledWith(
    { _id: { $eq: owner }, 'playerWindow.playlists.id': { $eq: playlist.id } },
    {
      $set: {
        'playerWindow.playlists.$.title': playlist.title,
        'playerWindow.playlists.$.trackIds': playlist.trackIds,
      },
    },
    { timestamps: false }
  );
  await expect(updatePlayerPlaylist(owner, playlist)).rejects.toThrow(
    'Playlist not found'
  );
});
