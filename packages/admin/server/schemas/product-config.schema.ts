import {
  defaultProductLimits,
  productLimitRanges,
  type ProductLimits,
} from '@muminbook/core';
import { z } from 'zod';

const fields = Object.fromEntries(
  Object.keys(defaultProductLimits).map((key) => {
    const [min, max] = productLimitRanges[key as keyof ProductLimits];
    return [key, z.number().int().min(min).max(max)];
  })
) as Record<keyof ProductLimits, z.ZodNumber>;

export const productLimitsSchema = z.object(fields).strict();
export const updateProductConfigSchema = z
  .object({
    limits: productLimitsSchema,
    revision: z
      .number()
      .int()
      .min(0)
      .max(Number.MAX_SAFE_INTEGER - 1),
  })
  .strict();
