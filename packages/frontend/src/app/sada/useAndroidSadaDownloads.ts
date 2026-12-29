import { useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Recitation,
  SadaDownloadGroup,
  SadaDownloads,
} from '@muminbook/sada';
import { useModal } from '@muminbook/web/ui/modals/useModal';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { loadAndroidSadaRecording } from './androidSadaText';
import { useSyncExternalStore } from 'react';
import { hasAndroidDownloadWork } from '../platform/androidDownloadQueue';
import { isAndroidApp } from '../platform/platform';
import {
  androidDownloadLibraryKey,
  androidDownloadStatusKey,
  cancelDownload,
  deleteDownload,
  downloadSession,
  downloadGroupProgress,
  downloadFailureMessage,
  emptyLibrary,
  getSadaDownloadRequests,
  loadDeviceLibrary,
  loadDownloadStatus,
  localRecitation,
  planDownloadRemoval,
  queueSadaDownload,
  startAndroidDownloads,
  subscribeToSadaDownloadRequests,
  updateDeviceLibrary,
  unreferencedRecordings,
  waitForSadaDownload,
  type DeviceLibrary,
} from './androidDownloads';

let pendingOperation: Promise<unknown> | undefined;

function runOperation<T>(run: () => Promise<T>) {
  const previous = pendingOperation ?? Promise.resolve();
  const operation = previous.then(run, run);
  pendingOperation = operation;
  return operation.finally(() => {
    if (pendingOperation === operation) pendingOperation = undefined;
  });
}

export function useAndroidSadaDownloads(
  canDownload: boolean,
  enabled = isAndroidApp
) {
  const client = useQueryClient();
  const toast = useXToast();
  const modal = useModal();
  const requests = useSyncExternalStore(
    subscribeToSadaDownloadRequests,
    getSadaDownloadRequests
  );
  const hasActiveRequest = Array.from(requests.values()).some(
    ({ state }) => state === 'active'
  );
  const libraryQuery = useQuery({
    queryKey: androidDownloadLibraryKey,
    queryFn: loadDeviceLibrary,
    networkMode: 'always',
    enabled,
    retry: false,
  });
  const statusQuery = useQuery({
    queryKey: androidDownloadStatusKey,
    queryFn: loadDownloadStatus,
    networkMode: 'always',
    enabled,
    retry: false,
    refetchInterval: (query) =>
      !query.state.error &&
      (hasActiveRequest ||
        Object.values(query.state.data ?? {}).some(
          (item) => item?.state === 'active' || item?.state === 'waiting'
        ))
        ? 1000
        : false,
  });
  const library = libraryQuery.data ?? emptyLibrary;
  const status = statusQuery.data ?? {};
  const changed = async (
    update: (previous: DeviceLibrary) => DeviceLibrary
  ) => {
    const result = await updateDeviceLibrary(update);
    client.setQueryData(androidDownloadLibraryKey, result);
    return result;
  };
  const refreshStatus = () =>
    client.invalidateQueries({ queryKey: androidDownloadStatusKey });
  const progress = (group: SadaDownloadGroup) => {
    const transfer = downloadGroupProgress(group, status);
    const request = requests.get(group.id);
    return {
      ...transfer,
      queued: request?.state === 'queued',
      downloading: hasActiveRequest
        ? request?.state === 'active'
        : transfer.downloading,
    };
  };

  async function save(group: SadaDownloadGroup, signal: AbortSignal) {
    await runOperation(async () => {
      if (signal.aborted) return;
      const generation = downloadSession();
      // Only persist catalog metadata, never a loader or a temporary URL.
      const tracks = Array.from(
        new Map(group.tracks.map((track) => [track.id, track])).values()
      ).map(
        ({
          id,
          surah,
          title,
          arabic,
          reciter,
          duration,
          recordingSetId,
          recordingStyle,
        }) => ({
          id,
          surah,
          title,
          arabic,
          reciter,
          duration,
          recordingSetId,
          recordingStyle,
        })
      );
      let old: SadaDownloadGroup | undefined;
      const next = await changed((previous) => {
        old = previous.groups.find(({ id }) => id === group.id);
        return {
          ...previous,
          groups: [
            ...previous.groups.filter(({ id }) => id !== group.id),
            { ...group, tracks },
          ],
        };
      });
      await Promise.all(
        unreferencedRecordings(next, old?.tracks ?? []).map(deleteDownload)
      );
      const startFailures = await startAndroidDownloads(
        tracks,
        next.mobileData,
        (track) => loadAndroidSadaRecording(client, track),
        generation,
        group.id,
        group.title,
        signal
      );
      if (Object.keys(startFailures).length)
        await changed((previous) => ({
          ...previous,
          groups: previous.groups.map((item) =>
            item.id === group.id ? { ...item, startFailures } : item
          ),
        }));
    })
      .finally(() =>
        waitForSadaDownload(group.tracks, () =>
          client.fetchQuery({
            queryKey: androidDownloadStatusKey,
            queryFn: loadDownloadStatus,
            networkMode: 'always',
            retry: false,
          })
        )
      )
      .catch((error: unknown) => {
        if (!signal.aborted)
          toast.error(
            error instanceof Error
              ? error
              : new Error('Could not download the recitation.')
          );
      });
  }

  async function cancel(group: SadaDownloadGroup) {
    try {
      await cancelDownload(group);
      await refreshStatus();
    } catch {
      toast.error(new Error('Could not cancel the download. Try again.'));
    }
  }

  async function remove(group: SadaDownloadGroup) {
    const { inferredReciter, affectedGroups } = planDownloadRemoval(
      library,
      group
    );
    const affected = affectedGroups.map(({ title }) => title).join(', ');
    const confirm = await modal.confirm({
      title: 'Remove download?',
      body: inferredReciter
        ? `Remove all saved surahs by ${group.title} from this phone?${affected ? ` These downloads will become incomplete: ${affected}.` : ''}`
        : affected
          ? `This recording will also be removed from ${affected}.`
          : 'Recordings saved separately or in another downloaded group will stay on this phone.',
      yesLabel: 'Remove',
    });
    if (!confirm) return [];
    return runOperation(async () => {
      let removed: string[] = [];
      try {
        const { files } = planDownloadRemoval(await loadDeviceLibrary(), group);
        const results = await Promise.allSettled(files.map(deleteDownload));
        removed = files.filter(
          (_, index) => results[index].status === 'fulfilled'
        );
        if (removed.length === files.length)
          await changed(
            (previous) => planDownloadRemoval(previous, group).next
          );
        else
          toast.error(
            new Error('Could not remove some recordings. Try again.')
          );
      } catch {
        toast.error(new Error('Could not remove the download. Try again.'));
      } finally {
        await refreshStatus();
      }
      return removed;
    });
  }

  const groups = new Map(library.groups.map((group) => [group.id, group]));
  for (const [id, { group }] of requests) groups.set(id, group);
  const downloads: SadaDownloads = {
    entries: Array.from(groups.values(), (group) => {
      const { ready, downloading, queued } = progress(group);
      const failures = Object.fromEntries(
        group.tracks.flatMap(({ id }) => {
          const recording = status[id];
          const reason = group.startFailures?.[id];
          if (recording?.state === 'failed')
            return [[id, reason ?? downloadFailureMessage(recording.reason)]];
          return reason && recording === undefined ? [[id, reason]] : [];
        })
      );
      return {
        ...group,
        ready: group.tracks
          .map((track) => localRecitation(track, status))
          .filter((track): track is Recitation => Boolean(track)),
        downloading,
        queued,
        failures,
        waiting:
          downloading &&
          group.tracks.some(({ id }) => status[id]?.state === 'waiting'),
        failed: !ready && !downloading && !queued,
      };
    }),
    pending: libraryQuery.isPending || statusQuery.isPending,
    failed:
      (libraryQuery.isError && !libraryQuery.data) ||
      (statusQuery.isError && !statusQuery.data),
    retry: () => {
      void libraryQuery.refetch();
      void statusQuery.refetch();
    },
    mobileData: library.mobileData,
    setMobileData: canDownload
      ? (mobileData) => {
          void changed((previous) => ({ ...previous, mobileData })).catch(() =>
            toast.error(new Error('Could not save the download preference.'))
          );
        }
      : undefined,
    progress,
    save: canDownload
      ? (group) => {
          if (!group.tracks.length) return;
          const queued = hasAndroidDownloadWork();
          const download = queueSadaDownload(group, (signal) =>
            save(group, signal)
          );
          if (queued && download) toast.info('Added to queue');
        }
      : undefined,
    remove,
    cancel: (group) => {
      void cancel(group);
    },
  };
  return { downloads: enabled ? downloads : undefined, status };
}
