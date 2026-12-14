import { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import UserModel from '../../account/models/user.model.js';
import {
  defaultSadaWindow,
  sadaPlaylistSchema,
  sadaWindowPatchSchema,
} from '../schemas/sada-window.schema.js';
import {
  getSadaWindow,
  saveSadaWindow,
  createSadaPlaylist,
  updateSadaPlaylist,
} from '../services/sada-window.service.js';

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
  await expect(getSadaWindow(owner)).resolves.toEqual(defaultSadaWindow);
  expect(UserModel.findOne).toHaveBeenCalledWith({ _id: { $eq: owner } });
  expect(select).toHaveBeenCalledWith('sadaWindow');
  expect(UserModel.findOneAndUpdate).not.toHaveBeenCalled();
});

it('updates only supplied window settings without inserting another record', async () => {
  lean.mockResolvedValue({
    sadaWindow: { open: false, category: 'Reciters' },
  });
  await expect(saveSadaWindow(owner, { open: false })).resolves.toMatchObject({
    open: false,
    category: 'Reciters',
  });
  expect(UserModel.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: { $eq: owner } },
    { $set: { 'sadaWindow.open': false } },
    {
      returnDocument: 'after',
      projection: { sadaWindow: 1 },
      timestamps: false,
    }
  );
});

it('rejects invalid config and unexpected request fields', () => {
  expect(sadaWindowPatchSchema.safeParse({ open: 'true' }).success).toBe(false);
  expect(sadaWindowPatchSchema.safeParse({ view: 'other' }).success).toBe(
    false
  );
  expect(
    sadaWindowPatchSchema.safeParse({ accountStatus: 'active' }).success
  ).toBe(false);
});

const playlist = {
  id: '92a405e6-7b6e-4351-9d23-b2ab7375bdc2',
  title: 'Study recitations',
  trackIds: ['sample-112-1', 'sample-1-1'],
};

it('accepts only selected sample recitations and keeps their order', () => {
  expect(sadaPlaylistSchema.parse(playlist)).toEqual(playlist);
  const fullCatalog = Array.from({ length: 114 }, (_, index) =>
    Array.from(
      { length: 5 },
      (_, reciter) => `sample-${index + 1}-${reciter + 1}`
    )
  ).flat();
  expect(
    sadaPlaylistSchema.parse({ ...playlist, trackIds: fullCatalog }).trackIds
  ).toEqual(fullCatalog);
  for (const trackIds of [
    [],
    ['sample-0-1'],
    ['sample-115-1'],
    ['sample-114-6'],
    ['sample-1-1', 'sample-1-1'],
  ]) {
    expect(
      sadaPlaylistSchema.safeParse({ ...playlist, trackIds }).success
    ).toBe(false);
  }
});

it('creates once and returns the saved playlist when a request is retried', async () => {
  vi.mocked(UserModel.updateOne)
    .mockResolvedValueOnce({ modifiedCount: 1 } as never)
    .mockResolvedValueOnce({ modifiedCount: 0 } as never);
  lean.mockResolvedValue({ sadaWindow: { playlists: [playlist] } });
  await expect(createSadaPlaylist(owner, playlist)).resolves.toEqual(playlist);
  await expect(createSadaPlaylist(owner, playlist)).resolves.toEqual(playlist);
  expect(UserModel.updateOne).toHaveBeenCalledWith(
    {
      _id: { $eq: owner },
      'sadaWindow.playlists.id': { $ne: playlist.id },
      'sadaWindow.playlists.49': { $exists: false },
    },
    { $push: { 'sadaWindow.playlists': playlist } },
    { timestamps: false }
  );
});

it('scopes a reorder to the account and playlist and rejects an absent playlist', async () => {
  vi.mocked(UserModel.updateOne)
    .mockResolvedValueOnce({ matchedCount: 1 } as never)
    .mockResolvedValueOnce({ matchedCount: 0 } as never);
  await expect(updateSadaPlaylist(owner, playlist)).resolves.toEqual(playlist);
  expect(UserModel.updateOne).toHaveBeenCalledWith(
    { _id: { $eq: owner }, 'sadaWindow.playlists.id': { $eq: playlist.id } },
    {
      $set: {
        'sadaWindow.playlists.$.title': playlist.title,
        'sadaWindow.playlists.$.trackIds': playlist.trackIds,
      },
    },
    { timestamps: false }
  );
  await expect(updateSadaPlaylist(owner, playlist)).rejects.toThrow(
    'Playlist not found'
  );
});
