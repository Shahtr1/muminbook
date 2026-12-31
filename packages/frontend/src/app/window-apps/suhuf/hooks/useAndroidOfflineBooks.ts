import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, useSyncExternalStore } from 'react';
import useAuth from '@/features/auth/useAuth';
import { isAndroidApp } from '../../../platform/platform';
import { useOnline } from '../../../platform/useOnline';
import {
  editionRefreshInterval,
  getOfflineTransfers,
  listOfflineEditions,
  protectedBooks,
  saveOfflineEdition,
  subscribeToOfflineTransfers,
  type OfflineBookSource,
} from '../androidOfflineBooks';

export const offlineEditionsKey = ['android-offline-editions'];

export function useOfflineBookTransfers() {
  return useSyncExternalStore(subscribeToOfflineTransfers, getOfflineTransfers);
}

export function useAndroidOfflineEditions() {
  return useQuery({
    queryKey: offlineEditionsKey,
    queryFn: listOfflineEditions,
    networkMode: 'always',
    enabled: isAndroidApp,
    staleTime: Infinity,
  });
}

export function usePrepareAndroidOfflineBooks() {
  const online = useOnline();
  const client = useQueryClient();
  const { user } = useAuth({ enabled: false });
  const { data: editions } = useAndroidOfflineEditions();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isAndroidApp || !online || !editions) return;
    const refreshable = editions.filter(
      ({ source }) =>
        Boolean(user) || source === 'indopak' || source === 'sahih'
    );
    const next = refreshable.reduce(
      (delay, edition) =>
        Math.min(
          delay,
          edition.checkedAt + editionRefreshInterval - Date.now()
        ),
      editionRefreshInterval
    );
    const stale = new Set<OfflineBookSource>(protectedBooks);
    for (const edition of refreshable) {
      if (Date.now() - edition.checkedAt < editionRefreshInterval)
        stale.delete(edition.source);
      else stale.add(edition.source);
    }
    if (stale.size) {
      // Each edition publishes independently. A missing edition retries on reconnect or on the next tick.
      for (const source of stale) {
        void saveOfflineEdition(source).then(
          (edition) => {
            client.setQueryData<
              Awaited<ReturnType<typeof listOfflineEditions>>
            >(offlineEditionsKey, (existing = []) => {
              const rest = existing.filter((item) => item.source !== source);
              if (!edition && rest.length === existing.length) return existing;
              return edition ? [...rest, edition] : rest;
            });
          },
          () => undefined
        );
      }
    }
    const timer = window.setTimeout(
      () => setAttempt((value) => value + 1),
      stale.size ? 60_000 : Math.max(1_000, next)
    );
    return () => window.clearTimeout(timer);
  }, [attempt, client, editions, online, user]);
}
