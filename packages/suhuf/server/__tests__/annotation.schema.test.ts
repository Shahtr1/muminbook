import { expect, it } from 'vitest';
import {
  createAnnotationSchema,
  createBookmarkSchema,
  listAnnotationSchema,
  updateAnnotationSchema,
} from '../schemas/annotation.schema.js';
import { suhufConfigSchema } from '../schemas/suhuf-config.schema.js';

it.each([0, 6237, 1.5, '1', { $gt: 0 }])(
  'rejects an invalid bookmark passage %j',
  (passage) => {
    expect(
      createBookmarkSchema.safeParse({ source: 'indopak', passage }).success
    ).toBe(false);
  }
);

it('accepts bookmark sidebar settings and rejects object filters', () => {
  const readingFiles = { ab: { sidebar: 'bookmarks', sidebarOpen: true } };
  expect(suhufConfigSchema.parse({ readingFiles }).readingFiles).toEqual(
    readingFiles
  );
  expect(
    listAnnotationSchema.safeParse({ type: { $ne: 'bookmark' } }).success
  ).toBe(false);
});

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
