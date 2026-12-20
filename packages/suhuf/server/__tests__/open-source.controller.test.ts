import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { beforeEach, expect, it, vi } from 'vitest';
import { getUserId } from '@muminbook/server/requestOwner';
import { findBookWorkspaces } from '../services/file-ownership.service.js';
import { createGetBookWorkspacesHandler } from '../controllers/open-source.controller.js';

vi.mock('@muminbook/server/requestOwner', () => ({ getUserId: vi.fn() }));
vi.mock('../services/file-ownership.service.js', () => ({
  findBookWorkspaces: vi.fn(),
  findFileWorkspace: vi.fn(),
}));
const owner = new Types.ObjectId();
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getUserId).mockResolvedValue(owner);
});
function setup(source = 'sahih') {
  const request = { params: { source } } as unknown as Request;
  const response = {
    set: vi.fn().mockReturnThis(),
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
  };
  return { request, response, next: vi.fn() };
}

it('lists owned workspaces with actual saved windows and avoids caching private titles', async () => {
  const kept = new Types.ObjectId(),
    orphan = new Types.ObjectId();
  vi.mocked(findBookWorkspaces).mockResolvedValue([
    { _id: kept, title: 'Study' },
    { _id: orphan, title: 'Orphan' },
  ] as never);
  const hasWindow = vi.fn(
    async (_userId: Types.ObjectId, id: Types.ObjectId) =>
      String(id) === String(kept)
  );
  const { request, response, next } = setup();
  await createGetBookWorkspacesHandler(hasWindow)(
    request,
    response as unknown as Response,
    next
  );
  expect(findBookWorkspaces).toHaveBeenCalledWith(owner, 'sahih');
  expect(hasWindow).toHaveBeenCalledWith(owner, kept);
  expect(response.json).toHaveBeenCalledWith([
    { id: String(kept), title: 'Study' },
  ]);
  expect(response.set).toHaveBeenCalledWith(
    'Cache-Control',
    'private, no-store'
  );
  expect(next).not.toHaveBeenCalled();
});

it('does not turn a failed window lookup into an empty chooser result', async () => {
  vi.mocked(findBookWorkspaces).mockResolvedValue([
    { _id: new Types.ObjectId(), title: 'Study' },
  ] as never);
  const failure = new Error('Database unavailable');
  const { request, response, next } = setup();
  await createGetBookWorkspacesHandler(vi.fn().mockRejectedValue(failure))(
    request,
    response as unknown as Response,
    next
  );
  expect(response.json).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledWith(failure);
});

it('rejects an invalid book source before looking up any workspace', async () => {
  const { request, response, next } = setup('unknown');
  await createGetBookWorkspacesHandler()(
    request,
    response as unknown as Response,
    next
  );
  expect(findBookWorkspaces).not.toHaveBeenCalled();
  expect(response.json).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledOnce();
});
