import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  configureProductLimits,
  defaultProductLimits,
  maxDocumentLines,
  productLimits,
} from '@muminbook/core';
import { Types } from 'mongoose';
import ProductConfigModel from '../../models/product-config.model.js';
import { auditAdminAction } from '../admin-audit.service.js';
import {
  getProductConfig,
  refreshProductLimits,
  updateProductConfig,
} from '../product-config.service.js';

vi.mock('../../models/product-config.model.js', () => ({
  default: { findById: vi.fn(), findOneAndUpdate: vi.fn() },
}));
vi.mock('../admin-audit.service.js', () => ({
  auditAdminAction: vi.fn(async (_entry, perform) => perform()),
}));
const actor = new Types.ObjectId();
const record = (lines = 300, revision = 0) => ({
  limits: { ...defaultProductLimits, maxDocumentLines: lines },
  revision,
});

describe('database product configuration', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => configureProductLimits());

  it('initializes the singleton with defaults only when missing', async () => {
    vi.mocked(ProductConfigModel.findById).mockReturnValue({
      lean: async () => null,
    } as never);
    vi.mocked(ProductConfigModel.findOneAndUpdate).mockReturnValue({
      lean: async () => record(),
    } as never);
    expect(await getProductConfig()).toEqual(record());
    expect(ProductConfigModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: { $eq: 'product-limits' } },
      { $setOnInsert: { limits: defaultProductLimits, revision: 0 } },
      expect.objectContaining({ upsert: true, returnDocument: 'after' })
    );
  });

  it('loads changed persisted limits on each refresh without overwriting them', async () => {
    vi.mocked(ProductConfigModel.findById)
      .mockReturnValueOnce({ lean: async () => record(120, 1) } as never)
      .mockReturnValueOnce({ lean: async () => record(180, 2) } as never);
    await refreshProductLimits();
    expect(maxDocumentLines).toBe(120);
    await refreshProductLimits();
    expect(maxDocumentLines).toBe(180);
    expect(ProductConfigModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('saves validated values with an audit entry and a conditional revision', async () => {
    vi.mocked(ProductConfigModel.findOneAndUpdate).mockReturnValue({
      lean: async () => record(250, 4),
    } as never);
    expect(await updateProductConfig(actor, record(250, 3))).toEqual(
      record(250, 4)
    );
    expect(auditAdminAction).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: actor,
        action: 'update-product-limits',
      }),
      expect.any(Function)
    );
    expect(ProductConfigModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: { $eq: 'product-limits' }, revision: { $eq: 3 } },
      {
        $set: {
          limits: record(250).limits,
          updatedBy: actor,
          updatedAt: expect.any(Date),
        },
        $inc: { revision: 1 },
      },
      { returnDocument: 'after', runValidators: true }
    );
    expect(productLimits.maxDocumentLines).toBe(250);
  });

  it('rejects a stale save without changing effective limits', async () => {
    configureProductLimits({ maxDocumentLines: 180 });
    vi.mocked(ProductConfigModel.findOneAndUpdate).mockReturnValue({
      lean: async () => null,
    } as never);
    await expect(
      updateProductConfig(actor, record(250, 3))
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(maxDocumentLines).toBe(180);
  });

  it.each([0, 1001, 2.5, '300', { $gt: 0 }])(
    'rejects invalid line limit %j before auditing or writing',
    async (value) => {
      await expect(
        updateProductConfig(actor, {
          ...record(),
          limits: { ...defaultProductLimits, maxDocumentLines: value },
        })
      ).rejects.toThrow();
      expect(ProductConfigModel.findOneAndUpdate).not.toHaveBeenCalled();
      expect(auditAdminAction).not.toHaveBeenCalled();
    }
  );

  it('rejects unknown keys and revision operators', async () => {
    await expect(
      updateProductConfig(actor, { ...record(), revision: { $ne: -1 } })
    ).rejects.toThrow();
    await expect(
      updateProductConfig(actor, {
        ...record(),
        limits: { ...defaultProductLimits, other: 1 },
      })
    ).rejects.toThrow();
    expect(ProductConfigModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('forwards read failures and rejects malformed stored configuration without resetting effective limits', async () => {
    configureProductLimits({ maxDocumentLines: 180 });
    vi.mocked(ProductConfigModel.findById)
      .mockReturnValueOnce({
        lean: async () => {
          throw new Error('Database unavailable');
        },
      } as never)
      .mockReturnValueOnce({ lean: async () => record(0) } as never);
    await expect(refreshProductLimits()).rejects.toThrow(
      'Database unavailable'
    );
    await expect(refreshProductLimits()).rejects.toThrow();
    expect(maxDocumentLines).toBe(180);
  });
});
