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

it('accepts hadith reader preferences for both workspace areas', () => {
  const readingFiles = {
    ab: {
      hadith: {
        language: 'ar',
        sidebar: 'topics',
        search: 'prayer',
        grade: 'sahih',
        order: 'number-desc',
        sections: { explanation: false, benefits: true, references: true },
      },
    },
    cd: { hadith: { language: 'en', sidebar: null } },
  };
  expect(suhufConfigSchema.parse({ readingFiles }).readingFiles).toEqual(
    readingFiles
  );
  expect(
    suhufConfigSchema.safeParse({
      readingFiles: { ab: { hadith: { language: 'fr' } } },
    }).success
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

it.each([' ', '\u200b\u200f\u200c', '\u0000test', 'x'.repeat(4_001)])(
  'rejects invalid text on both comment write paths',
  (comment) => {
    expect(
      createAnnotationSchema.safeParse({ ...valid, comment }).success
    ).toBe(false);
    expect(updateAnnotationSchema.safeParse({ comment }).success).toBe(false);
  }
);

it('preserves Arabic, spacing inside the comment, and literal markup', () => {
  const comment = 'سَلَامٌ\n\t<a>citation</a>';
  expect(
    createAnnotationSchema.parse({ ...valid, comment: `  ${comment}  ` })
      .comment
  ).toBe(comment);
  expect(updateAnnotationSchema.parse({ comment }).comment).toBe(comment);
  expect(updateAnnotationSchema.parse({ comment: '' }).comment).toBe('');
  expect(
    createAnnotationSchema.parse({ ...valid, comment: undefined }).comment
  ).toBe('');
  expect(
    createAnnotationSchema.parse({ ...valid, comment: 'x'.repeat(4_000) })
      .comment
  ).toHaveLength(4_000);
});
