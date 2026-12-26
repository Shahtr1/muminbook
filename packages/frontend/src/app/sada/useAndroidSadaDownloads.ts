import { useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Recitation,
  SadaDownloadGroup,
  SadaDownloads,
} from '@muminbook/sada';
import { useModal } from '@muminbook/web/ui/modals/useModal';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { chapterRecitation } from '@muminbook/web/reading/api/quranRecitations';
import { saveAndroidSadaTimings } from './androidSadaText';
import { useEffect, useState } from 'react';
import { isAndroidApp } from '../platform/platform';
import {
  androidDownloadLibraryKey,
  androidDownloadStatusKey,
  cancelDownload,
  deleteDownload,
  downloadSession,
  downloadGroupProgress,
  emptyLibrary,
  loadDeviceLibrary,
  loadDownloadStatus,
  localRecitation,
  onAndroidDownloadsCancelled,
  prepareDownload,
  planDownloadRemoval,
  startAndroidDownloads,
  updateDeviceLibrary,
  unreferencedRecordings,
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
  const [preparing, setPreparing] = useState<readonly string[]>([]);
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
      (preparing.length > 0 ||
        Object.values(query.state.data ?? {}).some(
          (item) => item?.state === 'active' || item?.state === 'waiting'
        ))
        ? 1000
        : false,
  });
  const library = libraryQuery.data ?? emptyLibrary;
  const status = statusQuery.data ?? {};
  useEffect(() => {
    if (!enabled) return;
    const listener = onAndroidDownloadsCancelled(() => {
      setPreparing([]);
      void client.invalidateQueries({ queryKey: androidDownloadStatusKey });
    });
    void listener.catch(() => {});
    return () => {
      void listener.then((handle) => handle.remove()).catch(() => {});
    };
  }, [client, enabled]);
  const changed = async (
    update: (previous: DeviceLibrary) => DeviceLibrary
  ) => {
    const result = await updateDeviceLibrary(update);
    client.setQueryData(androidDownloadLibraryKey, result);
    return result;
  };
  const refreshStatus = () =>
    client.invalidateQueries({ queryKey: androidDownloadStatusKey });
  const progress = (group: SadaDownloadGroup) =>
    downloadGroupProgress(group, status, preparing);

  async function save(group: SadaDownloadGroup) {
    if (!canDownload || !group.tracks.length) return;
    const generation = downloadSession();
    const preparation = prepareDownload(group.id);
    setPreparing(group.tracks.map(({ id }) => id));
    try {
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
      const next = await changed((previous) => ({
        ...previous,
        groups: [
          ...previous.groups.filter(({ id }) => id !== group.id),
          { ...group, tracks },
        ],
      }));
      const old = library.groups.find(({ id }) => id === group.id);
      await Promise.all(
        unreferencedRecordings(next, old?.tracks ?? []).map(deleteDownload)
      );
      await startAndroidDownloads(
        tracks,
        next.mobileData,
        async (track) => {
          const recording = await client.fetchQuery(
            chapterRecitation(track.recordingSetId ?? '', track.surah)
          );
          await saveAndroidSadaTimings(track.id, recording.timings);
          return recording;
        },
        generation,
        group.id,
        group.title,
        preparation.signal
      );
    } catch (error) {
      if (!preparation.signal.aborted)
        toast.error(
          error instanceof Error
            ? error
            : new Error('Could not download the recitation.')
        );
    } finally {
      preparation.finish();
      await refreshStatus();
      setPreparing([]);
    }
  }

  async function cancel(group: SadaDownloadGroup) {
    try {
      await cancelDownload(group);
      const keys = new Set(group.tracks.map(({ id }) => id));
      setPreparing((current) => current.filter((id) => !keys.has(id)));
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

  const downloads: SadaDownloads = {
    entries: library.groups.map((group) => {
      const { ready, downloading } = progress(group);
      return {
        ...group,
        ready: group.tracks
          .map((track) => localRecitation(track, status))
          .filter((track): track is Recitation => Boolean(track)),
        downloading,
        waiting: group.tracks.some(({ id }) => status[id]?.state === 'waiting'),
        failed: !ready && !downloading,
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
          if (!pendingOperation) void runOperation(() => save(group));
        }
      : undefined,
    remove,
    cancel: (group) => {
      void cancel(group);
    },
  };
  return { downloads: enabled ? downloads : undefined, status };
}
