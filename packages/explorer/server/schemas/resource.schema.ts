import { productLimits } from '@muminbook/core';
import { z } from 'zod';
import { createNameSchema } from '@muminbook/server/schemas/name.schema';

const nameSchema = createNameSchema(() => productLimits.maxResourceNameLength);
export const renameResourceSchema = z.object({ name: nameSchema });
export const resourceSearchSchema = z.string().trim().min(1).max(255);

export const resourceSchema = z
  .strictObject({
    name: nameSchema,
    type: z.enum(['file', 'folder'], {
      message: "Type must be 'file' or 'folder'",
    }),
    path: z.string(),
    fileFormat: z.literal('document').optional(),
  })
  .refine(
    ({ type, fileFormat }) => type === 'file' || fileFormat === undefined,
    {
      message: 'Only files can be documents',
    }
  );

export const dstPathSchema = z.object({
  destinationPath: z.string().min(1, 'Destination path is required'),
});
