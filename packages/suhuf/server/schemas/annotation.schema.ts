import { QURAN_AYAH_COUNT } from '@muminbook/core';
import { z } from 'zod';

const passage = z.number().int().min(1).max(QURAN_AYAH_COUNT);
const source = z.string().min(1).max(100);

export const createAnnotationSchema = z.object({
  source,
  passage,
  selectedText: z.string().min(1).max(2000),
  textOffset: z.number().int().nonnegative().optional(),
  color: z.literal('yellow'),
  comment: z.string().max(4000).default(''),
});

export const createBookmarkSchema = z.object({ source, passage });

export const listAnnotationSchema = z.object({
  source: source.optional(),
  type: z.literal('bookmark').optional(),
  passage: z.coerce.number().int().min(1).max(QURAN_AYAH_COUNT).optional(),
  cursor: z
    .string()
    .regex(/^[0-9a-f]{24}$/i)
    .optional(),
});

export const annotationIdSchema = z.object({
  id: z.string().regex(/^[0-9a-f]{24}$/i),
});

export const updateAnnotationSchema = z
  .object({
    color: z.literal('yellow').optional(),
    comment: z.string().max(4000).optional(),
  })
  .strict();
