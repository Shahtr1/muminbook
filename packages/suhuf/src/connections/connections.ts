import type { BookCatalogEntry } from '@muminbook/web/reading/types';
import { isHadithCollection } from '@muminbook/core';
import { isQuranReadingSource } from '@muminbook/web/reading/api/readingPagesOptions';
import type { ConnectionSource, SuhufLayout, SuhufPanel } from '../types';

export const maxConnectionTabs = 5;

export function connectionId(tab: ConnectionSource) {
  return `${tab.kind}:${tab.source}`;
}

export function activeConnectionSource(layout?: SuhufLayout) {
  const tabs = layout?.connectionTabs ?? [];
  return tabs.find((tab) => connectionId(tab) === layout?.bottomTab) ?? tabs[0];
}

export function mergeConnectionTabs(
  current: ConnectionSource[],
  selected: ConnectionSource[],
  closeIds: string[] = []
) {
  const tabs = new Map<string, ConnectionSource>();
  for (const tab of current) {
    const id = connectionId(tab);
    if (!closeIds.includes(id)) tabs.set(id, tab);
  }
  for (const tab of selected) {
    const id = connectionId(tab);
    if (!tabs.has(id)) tabs.set(id, tab);
  }
  return [...tabs.values()];
}

export function eligibleConnectionBooks(books: readonly BookCatalogEntry[]) {
  return books
    .filter(
      (book) =>
        (isQuranReadingSource(book.uuid) || isHadithCollection(book.uuid)) &&
        book.readingStatus !== 'unavailable' &&
        book.readingStatus !== 'unsupported'
    )
    .sort((a, b) => a.order - b.order);
}

export function defaultConnectionTabs(
  books: readonly BookCatalogEntry[],
  panels: readonly SuhufPanel[]
): ConnectionSource[] {
  const open = new Set(
    panels.flatMap((panel) =>
      panel.tabs
        ? panel.tabs
            .filter((tab) => tab.fileType === 'reading')
            .map((tab) => tab.source)
        : panel.fileType === 'reading'
          ? [panel.source]
          : []
    )
  );
  return eligibleConnectionBooks(books)
    .filter((book) => !open.has(book.uuid))
    .slice(0, 2)
    .map((book) => ({ kind: 'book', source: book.uuid, name: book.label }));
}
