import { expect, it } from 'vitest';
import {
  createAnnotationSchema,
  listAnnotationSchema,
  updateAnnotationSchema,
} from '../schemas/annotation.schema.js';

const valid = {
  source: 'sahih',
  passage: 1,
  selectedText: 'Entirely Merciful',
  color: 'yellow',
  comment: '',
};

it.each([
  { ...valid, passage: 0 },
  { ...valid, passage: 6237 },
  { ...valid, selectedText: '' },
  { ...valid, selectedText: 'x'.repeat(2001) },
  { ...valid, comment: 'x'.repeat(4001) },
  { ...valid, color: 'red' },
])('rejects an invalid annotation payload', (input) => {
  expect(createAnnotationSchema.safeParse(input).success).toBe(false);
});

it('rejects an unvalidated pagination cursor and extra update fields', () => {
  expect(listAnnotationSchema.safeParse({ cursor: '{ $gt: 1 }' }).success).toBe(
    false
  );
  expect(updateAnnotationSchema.safeParse({ owner: 'other' }).success).toBe(
    false
  );
});
