import { describe, expect, it } from 'vitest';
import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import {
  defaultConnectionTabs,
  eligibleConnectionBooks,
  mergeConnectionTabs,
} from '../connections';
import type { ConnectionSource } from '../../types';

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

it('retains existing positions in the Connections tab order and replaces only tabs chosen for removal', () => {
  const quran: ConnectionSource = {
    kind: 'book',
    source: 'indopak',
    name: 'Quran',
  };
  const notes: ConnectionSource = {
    kind: 'file',
    source: 'sahih',
    name: 'Notes',
  };
  const translation: ConnectionSource = {
    kind: 'book',
    source: 'sahih',
    name: 'Saheeh International',
  };
  const commentary: ConnectionSource = {
    kind: 'book',
    source: 'ibn-kathir',
    name: 'Ibn Kathir',
  };
  expect(
    mergeConnectionTabs(
      [quran, notes, translation],
      [commentary, { ...translation, name: 'Catalog title' }, commentary],
      ['book:indopak']
    )
  ).toEqual([notes, translation, commentary]);
});
