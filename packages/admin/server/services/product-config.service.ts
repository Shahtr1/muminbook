import {
  configureProductLimits,
  defaultProductLimits,
  type ProductLimits,
} from '@muminbook/core';
import { CONFLICT } from '@muminbook/server/constants/http';
import type { PrimaryId } from '@muminbook/server/constants/ids';
import appAssert from '@muminbook/server/utils/appAssert';
import ProductConfigModel from '../models/product-config.model.js';
import {
  productLimitsSchema,
  updateProductConfigSchema,
} from '../schemas/product-config.schema.js';
import { auditAdminAction } from './admin-audit.service.js';

const configId = 'product-limits';

function snapshot(record: { limits: unknown; revision: number }) {
  const limits = productLimitsSchema.parse(record.limits);
  configureProductLimits(limits);
  return { limits, revision: record.revision };
}

export async function getProductConfig() {
  const record =
    (await ProductConfigModel.findById(configId).lean()) ??
    (await ProductConfigModel.findOneAndUpdate(
      { _id: { $eq: configId } },
      { $setOnInsert: { limits: defaultProductLimits, revision: 0 } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    ).lean());
  if (!record) throw new Error('Could not initialize product configuration');
  return snapshot(record);
}

export async function updateProductConfig(actorId: PrimaryId, input: unknown) {
  const { limits, revision } = updateProductConfigSchema.parse(input);
  return auditAdminAction(
    {
      actorId,
      action: 'update-product-limits',
      reason: JSON.stringify({ revision, limits }),
    },
    async () => {
      const record = await ProductConfigModel.findOneAndUpdate(
        { _id: { $eq: configId }, revision: { $eq: revision } },
        {
          $set: { limits, updatedBy: actorId, updatedAt: new Date() },
          $inc: { revision: 1 },
        },
        { returnDocument: 'after', runValidators: true }
      ).lean();
      appAssert(
        record,
        CONFLICT,
        'Configuration changed in another session. Reload the settings before saving.'
      );
      return snapshot(record);
    }
  );
}

/** Refresh before app requests so each server process observes persisted changes. */
export async function refreshProductLimits(): Promise<ProductLimits> {
  return (await getProductConfig()).limits;
}
