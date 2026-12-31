import { type HadithEntry, type HadithSortOrder } from '@muminbook/core';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type HadithGradeFilter } from '../../../sidebar/HadithSidebarList';
import {
  hadithEntryOptions,
  hadithListOptions,
} from '../api/hadithReaderQueries';
import type {
  HadithReaderProps,
  HadithTurnDirection,
} from '../hadithReaderTypes';

function uniqueHadithRows(items: HadithEntry[]) {
  const seen = new Set<number>();
  return items.filter((item) => {
    const group = item.sourceEntries?.[0]?.id ?? item.id;
    if (seen.has(group)) return false;
    seen.add(group);
    return true;
  });
}

function findHadithRowIndex(items: HadithEntry[], entryId: number | undefined) {
  return items.findIndex(
    (item) =>
      item.id === entryId ||
      item.sourceEntries?.some(({ id }) => id === entryId)
  );
}

export function useHadithNavigation({
  source,
  position,
  settings,
  onSettingsChange,
  onChoose,
  showNavigation = true,
}: Pick<
  HadithReaderProps,
  'source' | 'position' | 'settings' | 'onSettingsChange'
> & {
  onChoose: () => void;
  showNavigation?: boolean;
}) {
  const [searchInput, setSearchInput] = useState(settings?.search ?? '');
  const [search, setSearch] = useState(settings?.search ?? '');
  const [grade, setGrade] = useState<HadithGradeFilter>(
    settings?.grade ?? 'all'
  );
  const [order, setOrder] = useState<HadithSortOrder>(
    settings?.order ?? 'number'
  );
  const [selection, setSelection] = useState<HadithEntry>();
  const [sourceEntryId, setSourceEntryId] = useState<number>();
  const [turning, setTurning] = useState<HadithTurnDirection>();
  const [restoredId] = useState(position?.uuid);
  const passages = useInfiniteQuery({
    ...hadithListOptions({ source, search, grade, order }),
    enabled: showNavigation || restoredId === undefined,
  });
  const items = useMemo(
    () =>
      uniqueHadithRows(
        passages.data?.pages.flatMap((page) => page.items) ?? []
      ),
    [passages.data]
  );
  const detailId = sourceEntryId ?? (selection ? undefined : restoredId);
  const detail = useQuery(hadithEntryOptions(source, detailId));
  const isRestoring = detailId !== undefined;
  const entry = isRestoring ? detail.data : (selection ?? items[0]);
  const entryId = entry?.id;
  const index = findHadithRowIndex(items, entryId);
  const previous = index > 0 ? items[index - 1] : undefined;
  const next = index >= 0 ? items[index + 1] : undefined;
  const canFindCurrent =
    index < 0 &&
    !search &&
    Boolean(entry) &&
    (grade === 'all' || grade === entry?.grade) &&
    passages.hasNextPage;
  const location = `${source}:${entryId ?? ''}:${order}:${grade}:${search}`;
  const currentLocation = useRef(location);
  const loading =
    !entry && (isRestoring ? detail.isPending : passages.isPending);
  const failed = !entry && (isRestoring ? detail.isError : passages.isError);
  const updateSearch = useCallback(
    (value: string) => {
      const next = value.trim().slice(0, 120);
      if (next === search) return;
      setSelection((current) => current ?? entry);
      setSearch(next);
      onSettingsChange?.((saved) => ({ ...saved, search: next }));
    },
    [entry, onSettingsChange, search]
  );

  useLayoutEffect(() => {
    currentLocation.current = location;
  }, [location]);

  function choose(item: HadithEntry) {
    setSourceEntryId(undefined);
    setSelection(item);
    onChoose();
  }

  function chooseRow(id: number) {
    const item =
      items.find((candidate) => candidate.id === id) ??
      (entry?.id === id ? entry : undefined);
    if (item) choose(item);
  }

  function changeGrade(nextGrade: HadithGradeFilter) {
    setSelection((current) => current ?? entry);
    setGrade(nextGrade);
    onSettingsChange?.((saved) => ({ ...saved, grade: nextGrade }));
  }

  function changeOrder(nextOrder: HadithSortOrder) {
    setSelection((current) => current ?? entry);
    setOrder(nextOrder);
    onSettingsChange?.((saved) => ({ ...saved, order: nextOrder }));
  }

  function chooseSourceEntry(id: number) {
    if (id !== entryId) setSourceEntryId(id);
  }

  async function turn(direction: HadithTurnDirection) {
    const loadedDestination = direction === 'previous' ? previous : next;
    if (loadedDestination) {
      choose(loadedDestination);
      return;
    }
    if (turning) return;
    setTurning(direction);
    try {
      let pageCount = passages.data?.pages.length ?? 0;
      while (currentLocation.current === location) {
        const result = await passages.fetchNextPage({ cancelRefetch: false });
        if (
          currentLocation.current !== location ||
          result.isError ||
          !result.data ||
          result.data.pages.length <= pageCount
        )
          return;
        pageCount = result.data.pages.length;
        const ordered = uniqueHadithRows(
          result.data.pages.flatMap((page) => page.items)
        );
        const currentIndex = findHadithRowIndex(ordered, entryId);
        if (currentIndex >= 0) {
          const destination =
            ordered[currentIndex + (direction === 'previous' ? -1 : 1)];
          if (destination) {
            choose(destination);
            return;
          }
          if (direction === 'previous') return;
        }
        if (!result.hasNextPage) return;
      }
    } finally {
      setTurning(undefined);
    }
  }

  return {
    passages,
    items,
    entry,
    activeRowId: sourceEntryId ?? entryId ?? restoredId,
    loading,
    failed,
    retry: () => void (isRestoring ? detail.refetch() : passages.refetch()),
    searchInput,
    setSearchInput,
    updateSearch,
    grade,
    changeGrade,
    order,
    changeOrder,
    chooseRow,
    chooseSourceEntry,
    index,
    previous,
    next,
    canFindCurrent,
    turning,
    turn,
  };
}
