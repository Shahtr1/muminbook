import mongoose, { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import SuhufModel from '../models/suhuf.model.js';
import { createSuhuf } from '../services/create-suhuf.service.js';
import { openSource } from '../services/open-source.service.js';
import { openSourceSchema } from '../schemas/suhuf.schema.js';
import { QuranDivisionType } from '@muminbook/core';

vi.mock('../models/suhuf.model.js', () => ({ default: { findOne: vi.fn() } }));
vi.mock('../services/create-suhuf.service.js', () => ({
  createSuhuf: vi.fn(),
}));
const userId = new Types.ObjectId();
const fileId = new Types.ObjectId().toHexString();
const workspaceId = new Types.ObjectId();
const createWindow = vi.fn();
const states = vi.fn();
beforeEach(() => {
  vi.resetAllMocks();
  states.mockResolvedValue(new Map([[fileId, false]]));
  vi.mocked(SuhufModel.findOne).mockResolvedValue(null);
  vi.mocked(createSuhuf).mockResolvedValue({
    suhuf: { _id: workspaceId },
  } as never);
});

it('always creates another workspace for a book, without a file ownership lookup', async () => {
  for (let attempt = 0; attempt < 2; attempt++)
    await openSource(
      userId,
      { kind: 'book', source: 'sahih' },
      createWindow,
      states
    );
  expect(createSuhuf).toHaveBeenCalledTimes(2);
  expect(states).not.toHaveBeenCalled();
  expect(SuhufModel.findOne).not.toHaveBeenCalled();
});

it('opens a Quran search result at its selected division', async () => {
  const division = { divisionType: QuranDivisionType.Surah, divisionNumber: 6 };
  const source = openSourceSchema.parse({
    kind: 'book',
    source: 'indopak',
    name: 'Al-An’aam',
    division,
  });
  await openSource(userId, source, createWindow, states);
  expect(
    vi.mocked(createSuhuf).mock.calls[0][0].config?.panels?.[0]
  ).toMatchObject({
    division,
    tabs: [{ source: 'indopak', division }],
  });
});

it('returns the existing file workspace before applying new-window limits', async () => {
  vi.mocked(SuhufModel.findOne).mockResolvedValue({
    _id: workspaceId,
  } as never);
  await expect(
    openSource(userId, { kind: 'file', source: fileId }, createWindow, states)
  ).resolves.toEqual({ suhufId: String(workspaceId), existing: true });
  expect(createSuhuf).not.toHaveBeenCalled();
  expect(SuhufModel.findOne).toHaveBeenCalledWith(
    expect.objectContaining({ userId: { $eq: userId } })
  );
});

it('saves the selected Quran ayah with the new workspace', async () => {
  const source = openSourceSchema.parse({
    kind: 'book',
    source: 'indopak',
    ayahUuid: 208,
    division: { divisionType: QuranDivisionType.Surah, divisionNumber: 2 },
  });
  await openSource(userId, source, createWindow, states);
  const positionKey = Buffer.from(
    JSON.stringify(['reading', 'indopak', 'surah', 2])
  ).toString('hex');
  expect(vi.mocked(createSuhuf).mock.calls[0][0].config?.positions).toEqual({
    [positionKey]: { id: 'ayah-208', uuid: 208, offset: 0, word: 0 },
  });
  expect(
    openSourceSchema.safeParse({
      kind: 'book',
      source: 'indopak',
      ayahUuid: 208,
    }).success
  ).toBe(false);
});

it.each([undefined, true])(
  'rejects missing, foreign, or trashed files (%s)',
  async (state) => {
    states.mockResolvedValue(
      new Map(state === undefined ? [] : [[fileId, state]])
    );
    await expect(
      openSource(userId, { kind: 'file', source: fileId }, createWindow, states)
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(SuhufModel.findOne).not.toHaveBeenCalled();
    expect(createSuhuf).not.toHaveBeenCalled();
  }
);

it('opens an unclaimed file in a new workspace with its selected tab', async () => {
  await expect(
    openSource(
      userId,
      { kind: 'file', source: fileId, name: 'Notes' },
      createWindow,
      states
    )
  ).resolves.toEqual({ suhufId: String(workspaceId), existing: false });
  expect(createSuhuf).toHaveBeenCalledWith(
    expect.objectContaining({
      userId,
      title: 'Notes',
      config: expect.objectContaining({
        panels: expect.arrayContaining([
          expect.objectContaining({
            activeTabId: `file:${fileId}`,
            source: fileId,
          }),
        ]),
      }),
    }),
    createWindow
  );
});

it('resolves a simultaneous claim to the winning workspace', async () => {
  vi.mocked(SuhufModel.findOne)
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ _id: workspaceId } as never);
  vi.mocked(createSuhuf).mockRejectedValue(
    new mongoose.mongo.MongoServerError({
      code: 11000,
      message: 'Duplicate ownership',
    })
  );
  await expect(
    openSource(userId, { kind: 'file', source: fileId }, createWindow, states)
  ).resolves.toMatchObject({ existing: true, suhufId: String(workspaceId) });
});

it('does not navigate to another request whose window creation is still pending', async () => {
  vi.mocked(SuhufModel.findOne).mockResolvedValue({
    _id: workspaceId,
    opening: true,
  } as never);
  await expect(
    openSource(userId, { kind: 'file', source: fileId }, createWindow, states)
  ).rejects.toMatchObject({ statusCode: 409 });
  expect(createSuhuf).not.toHaveBeenCalled();
});

it('surfaces limit and transport failures without retrying creation', async () => {
  const error = new Error('Window limit reached');
  vi.mocked(createSuhuf).mockRejectedValue(error);
  await expect(
    openSource(userId, { kind: 'file', source: fileId }, createWindow, states)
  ).rejects.toBe(error);
  expect(createSuhuf).toHaveBeenCalledTimes(1);
});

it.each([
  { kind: 'file', source: 'invalid' },
  { kind: 'book', source: 'unknown' },
  {
    kind: 'book',
    source: 'indopak',
    division: { divisionType: 'surah', divisionNumber: 115 },
  },
  {
    kind: 'book',
    source: 'sahih-bukhari',
    division: { divisionType: 'juz', divisionNumber: 1 },
  },
  { kind: 'file', source: fileId, userId: 'another-owner' },
])('rejects invalid source requests: %j', (input) => {
  expect(openSourceSchema.safeParse(input).success).toBe(false);
});
