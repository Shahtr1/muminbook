import {
  hadithSections,
  isHadithCollection,
  QURAN_AYAH_COUNT,
  validateBookComment,
} from '@muminbook/core';
import { z } from 'zod';

const passage = z.number().int().positive();
const source = z.string().min(1).max(100);

const commentSchema = z
  .string()
  .superRefine((value, context) => {
    // An exact empty string is the existing highlight and comment removal sentinel.
    if (value === '') return;
    const message = validateBookComment(value);
    if (message) context.addIssue({ code: 'custom', message });
  })
  .transform((value) => value.trim());

export const createAnnotationSchema = z
  .strictObject({
    source,
    passage,
    language: z.enum(['en', 'ar']).optional(),
    section: z.enum(hadithSections).optional(),
    selectedText: z.string().min(1).max(2000),
    textOffset: z.number().int().nonnegative().optional(),
    color: z.literal('yellow'),
    comment: commentSchema.default(''),
    requestId: z.uuid().optional(),
  })
  .refine(
    (input) =>
      isHadithCollection(input.source) ||
      (!input.section && input.passage <= QURAN_AYAH_COUNT)
  );

export const createBookmarkSchema = z
  .object({ source, passage, language: z.enum(['en', 'ar']).optional() })
  .refine(
    (input) =>
      isHadithCollection(input.source) || input.passage <= QURAN_AYAH_COUNT
  );

export const listAnnotationSchema = z.object({
  source: source.optional(),
  type: z.literal('bookmark').optional(),
  passage: z.coerce.number().int().positive().optional(),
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
    comment: commentSchema.optional(),
  })
  .strict();
