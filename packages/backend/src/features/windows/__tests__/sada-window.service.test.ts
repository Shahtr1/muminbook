import { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import UserModel from '../../account/models/user.model.js';
import WindowModel from '../models/window.model.js';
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
vi.mock('../models/window.model.js', () => ({
  default: { countDocuments: vi.fn() },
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
    sadaWindow: { open: true, category: 'Reciters' },
  });
  await expect(saveSadaWindow(owner, { open: true })).resolves.toMatchObject({
    open: true,
    category: 'Reciters',
  });
  expect(UserModel.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: { $eq: owner } },
    { $set: { 'sadaWindow.open': true } },
    {
      returnDocument: 'after',
      projection: { sadaWindow: 1 },
      timestamps: false,
    }
  );
});

it('rejects opening Sada as a sixth window and allows opening it as the fifth', async () => {
  lean
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({
      sadaWindow: { open: true },
    });
  vi.mocked(WindowModel.countDocuments)
    .mockResolvedValueOnce(5)
    .mockResolvedValueOnce(4);
  await expect(saveSadaWindow(owner, { open: true })).rejects.toMatchObject({
    statusCode: 409,
  });
  expect(UserModel.findOneAndUpdate).not.toHaveBeenCalled();
  await expect(saveSadaWindow(owner, { open: true })).resolves.toMatchObject({
    open: true,
  });
  expect(WindowModel.countDocuments).toHaveBeenCalledWith({
    userId: { $eq: owner },
  });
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
  trackIds: ['1:112', '1:1'],
};

it('removes window fields on close and preserves playlists', async () => {
  lean.mockResolvedValue({ sadaWindow: { playlists: [playlist] } });
  await expect(saveSadaWindow(owner, { open: false })).resolves.toEqual({
    ...defaultSadaWindow,
    playlists: [playlist],
  });
  expect(UserModel.findOneAndUpdate).toHaveBeenCalledWith(
    { _id: { $eq: owner }, 'sadaWindow.instanceId': { $exists: false } },
    {
      $unset: {
        'sadaWindow.instanceId': 1,
        'sadaWindow.open': 1,
        'sadaWindow.view': 1,
        'sadaWindow.category': 1,
        'sadaWindow.reciter': 1,
        'sadaWindow.search': 1,
      },
    },
    expect.objectContaining({ returnDocument: 'after' })
  );
});

it('accepts only selected sample recitations and keeps their order', () => {
  expect(sadaPlaylistSchema.parse(playlist)).toEqual(playlist);
  const fullCatalog = Array.from({ length: 114 }, (_, index) =>
    Array.from({ length: 5 }, (_, reciter) => `${reciter + 1}:${index + 1}`)
  ).flat();
  expect(
    sadaPlaylistSchema.parse({ ...playlist, trackIds: fullCatalog }).trackIds
  ).toEqual(fullCatalog);
  for (const trackIds of [[], ['1:0'], ['1:115'], ['0:114'], ['1:1', '1:1']]) {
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

it.each([{ search: 'old search' }, { open: false }, { open: true }])(
  'cannot overwrite a reopened window with a previous instance request (%j)',
  async (patch) => {
    const oldInstance = 'd18abe64-2359-4fe4-a22a-a33227bf6e83';
    const currentInstance = '4bcf7aca-a8e8-4cc2-89c2-4614c70c50ed';
    lean.mockResolvedValue({
      sadaWindow: {
        open: true,
        instanceId: currentInstance,
        search: 'New search',
      },
    });
    vi.mocked(UserModel.findOneAndUpdate).mockReturnValue({
      lean: async () => null,
    } as never);
    await expect(
      saveSadaWindow(owner, { ...patch, instanceId: oldInstance })
    ).resolves.toMatchObject({
      open: true,
      instanceId: currentInstance,
      search: 'New search',
    });
    expect(UserModel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        'sadaWindow.instanceId': { $eq: oldInstance },
      }),
      expect.anything(),
      expect.anything()
    );
  }
);

it('assigns a server-generated instance when opening a closed Sada window', async () => {
  lean
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce({ sadaWindow: { open: true } });
  vi.mocked(WindowModel.countDocuments).mockResolvedValue(0);
  await saveSadaWindow(owner, { open: true });
  expect(UserModel.findOneAndUpdate).toHaveBeenCalledWith(
    expect.anything(),
    {
      $set: {
        'sadaWindow.open': true,
        'sadaWindow.instanceId': expect.stringMatching(/^[a-f0-9-]{36}$/),
      },
    },
    expect.anything()
  );
});
