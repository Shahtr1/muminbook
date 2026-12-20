import { describe, expect, it } from 'vitest';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { defaultConnectionTabs, eligibleConnectionBooks } from '../connections';

const books = [
  { uuid: 'indopak', label: 'Arabic Quran', order: 1 },
  { uuid: 'sahih', label: 'Saheeh International', order: 2 },
  { uuid: 'ibn-kathir', label: 'Ibn Kathir', order: 3 },
  { uuid: 'bukhari', label: 'Bukhari', order: 4 },
] as BookCatalogEntry[];

describe('Connections defaults', () => {
  it('starts with at most two readable books in catalog order', () => {
    expect(
      defaultConnectionTabs([...books].reverse(), []).map((tab) => tab.source)
    ).toEqual(['indopak', 'sahih']);
  });
  it('excludes every work-pane book, including inactive tabs', () => {
    expect(
      defaultConnectionTabs(books, [
        {
          direction: 'left',
          active: true,
          fileType: 'reading',
          source: 'indopak',
          tabs: [
            { id: 'a', fileType: 'reading', source: 'indopak' },
            { id: 'b', fileType: 'reading', source: 'sahih' },
          ],
        },
      ]).map((tab) => tab.source)
    ).toEqual(['ibn-kathir']);
  });
  it('excludes unavailable and unsupported sources and permits empty defaults', () => {
    expect(
      eligibleConnectionBooks(
        books.map((book) => ({ ...book, readingStatus: 'unavailable' }))
      )
    ).toEqual([]);
    expect(defaultConnectionTabs([], [])).toEqual([]);
  });
});
