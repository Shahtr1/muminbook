import { z } from 'zod';
import { nameSchema } from '@muminbook/server/schemas/name.schema';

export const resourceSchema = z
  .object({
    name: nameSchema,
    type: z.enum(['file', 'folder'], {
      message: "Type must be 'file' or 'folder'",
    }),
    path: z.string(),
    fileUrl: z.string().url('Invalid file URL').optional(),
    contentType: z.string().optional(),
    fileFormat: z.literal('document').optional(),
    initialText: z.string().max(20_000).optional(),
  })
  .refine(
    ({ type, fileFormat, fileUrl, contentType, initialText }) =>
      fileFormat === 'document'
        ? type === 'file' && !fileUrl && !contentType
        : initialText === undefined,
    { message: 'Invalid document creation options' }
  );

export const dstPathSchema = z.object({
  destinationPath: z.string().min(1, 'Destination path is required'),
});
