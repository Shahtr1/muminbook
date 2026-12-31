import { productLimits } from '@muminbook/core';
import { z } from 'zod';
import { createNameSchema } from '@muminbook/server/schemas/name.schema';
import { normalizeSlashes } from '../services/utils/normalizeSlashes.js';

const nameSchema = createNameSchema(() => productLimits.maxResourceNameLength);
export const renameResourceSchema = z.object({ name: nameSchema });
export const resourceSearchSchema = z.string().trim().min(1).max(255);

const maxPathLength = 2048;
const maxPathSegments = 40;
const folderPath = z
  .string()
  .max(maxPathLength)
  .refine((value) => {
    const parts = value.split('/');
    return (
      parts.length <= maxPathSegments &&
      parts.every((part, index) => {
        if (part === '') return index === 0 || index === parts.length - 1;
        return part !== '.' && part !== '..' && !/[\\\p{Cc}]/u.test(part);
      })
    );
  }, 'Choose a valid folder path.');

export const folderQueryPath = folderPath.optional();
export const resourceIdSchema = z.string().regex(/^[a-f\d]{24}$/i);

const bodyPath = z.string().max(maxPathLength);

export const resourceSchema = z
  .strictObject({
    name: nameSchema,
    type: z.enum(['file', 'folder'], {
      message: "Type must be 'file' or 'folder'",
    }),
    path: bodyPath,
    fileFormat: z.literal('document').optional(),
  })
  .refine(
    ({ type, fileFormat }) => type === 'file' || fileFormat === undefined,
    {
      message: 'Only files can be documents',
    }
  );

export const dstPathSchema = z.strictObject({
  destinationPath: bodyPath.min(1, 'Destination path is required'),
});

export function normalizeResourcePath(path: string) {
  return folderPath.parse(normalizeSlashes(path));
}

export function checkResourcePath(path: string) {
  return folderPath.parse(path);
}
