import { afterEach, expect, it, vi } from 'vitest';
import { Types } from 'mongoose';
import ResourceModel from '../../models/resource.model.js';
import {
  checkResourceCapacity,
  resourceContentBytes,
} from '../resource-capacity.service.js';

afterEach(() => vi.restoreAllMocks());

it('charges document content and the derived citation index', () => {
  const documentContent = { text: 'سَلَامٌ' };
  const citationTargets = [{ key: 'source', blockId: 'block' }];
  expect(
    resourceContentBytes({ documentContent, citationTargets })
  ).toBeGreaterThan(resourceContentBytes({ documentContent }));
});

it('rejects a copy whose complete item count would overflow the account', async () => {
  const owner = new Types.ObjectId();
  const aggregate = vi
    .spyOn(ResourceModel, 'aggregate')
    .mockResolvedValue([{ items: 2999, bytes: 0 }]);
  await expect(checkResourceCapacity(owner)(2, 0)).rejects.toMatchObject({
    statusCode: 409,
  });
  await expect(checkResourceCapacity(owner)(1, 0)).resolves.toBeUndefined();
  expect(aggregate.mock.calls[0][0]?.[0]).toEqual({
    $match: { userId: { $eq: owner } },
  });
});

it('allows an edit that reduces usage when storage is at capacity', async () => {
  const aggregate = vi
    .spyOn(ResourceModel, 'aggregate')
    .mockResolvedValue([{ items: 3000, bytes: 64 * 1024 * 1024 }]);
  const guard = checkResourceCapacity(new Types.ObjectId());
  await expect(guard(0, 1)).rejects.toMatchObject({ statusCode: 413 });
  await expect(guard(0, -1)).resolves.toBeUndefined();
  expect(aggregate).toHaveBeenCalledTimes(1);
});
