import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@muminbook/web/ui/toast/toast';
import { useEffect, useEffectEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  isOfflineBookSource,
  offlineBookNames,
  protectedBooks,
  saveOfflineEdition,
} from '../androidOfflineBooks';
import {
  offlineWorkspaceQuery,
  writeOfflineWorkspace,
  type OfflineWorkspace,
} from '../androidOfflineWorkspace';
import {
  offlineEditionsKey,
  useAndroidOfflineEditions,
  useOfflineBookTransfers,
} from './useAndroidOfflineBooks';

export function useSuhufOfflineWorkspace() {
  const client = useQueryClient();
  const toast = useToast();
  const editions = useAndroidOfflineEditions();
  const downloads = useOfflineBookTransfers();
  const workspace = useQuery(offlineWorkspaceQuery);
  const [search, setSearch] = useSearchParams();
  const requested = search.get('book');
  const [saving, setSaving] = useState(false);
  const state = workspace.data;
  const books = (editions.data ?? []).map(({ source }) => ({
    value: source,
    label: offlineBookNames[source],
  }));
  const order = new Set([...protectedBooks, ...(state?.tabs ?? [])]);
  const tabs = Array.from(order).flatMap((tab) =>
    books.filter(({ value }) => value === tab)
  );
  const selected =
    tabs.find(({ value }) => value === state?.selected) ?? tabs[0];
  const edition = editions.data?.find(
    ({ source }) => source === selected?.value
  );
  const preparingBooks = protectedBooks.some((source) => {
    const transfer = downloads[source];
    return transfer && ('progress' in transfer || 'queued' in transfer);
  });

  function update(change: (current: OfflineWorkspace) => OfflineWorkspace) {
    const current = client.getQueryData(offlineWorkspaceQuery.queryKey);
    if (!current) return;
    const next = change(current);
    client.setQueryData(offlineWorkspaceQuery.queryKey, next);
    void writeOfflineWorkspace(next).catch(() =>
      toast({ title: 'Could not save your reading state', status: 'error' })
    );
  }

  function openBook(source: string) {
    if (!isOfflineBookSource(source)) return;
    update((current) => ({
      ...current,
      tabs: current.tabs.includes(source)
        ? current.tabs
        : [...current.tabs, source],
      selected: source,
    }));
  }

  const openRequested = useEffectEvent((source: string) => {
    openBook(source);
    const next = new URLSearchParams(search);
    next.delete('book');
    setSearch(next, { replace: true });
  });
  const requestedReady = books.some(({ value }) => value === requested);
  useEffect(() => {
    if (requested && requestedReady && workspace.isSuccess)
      openRequested(requested);
  }, [requested, requestedReady, workspace.isSuccess]);

  async function retryBooks() {
    setSaving(true);
    const results = await Promise.allSettled(
      protectedBooks.map((source) => saveOfflineEdition(source, true))
    );
    await client.invalidateQueries({ queryKey: offlineEditionsKey });
    setSaving(false);
    if (results.some((result) => result.status === 'rejected')) {
      toast({
        title: 'Could not save both books. Try again when connected.',
        status: 'error',
      });
    }
  }

  return {
    books,
    tabs,
    selected,
    edition,
    state,
    preparingBooks,
    saving,
    openBook,
    update,
    retryBooks,
    workspace,
    editions,
  };
}
