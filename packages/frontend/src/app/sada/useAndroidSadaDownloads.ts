import { useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  Recitation,
  SadaDownloadGroup,
  SadaDownloads,
} from '@muminbook/sada';
import { useModal } from '@muminbook/web/ui/modals/useModal';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { chapterRecitation } from '@muminbook/web/reading/api/quranRecitations';
import { useEffect, useRef, useState } from 'react';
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
  const pendingOperation = useRef(false);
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
    if (!canDownload || pendingOperation.current || !group.tracks.length)
      return;
    pendingOperation.current = true;
    const generation = downloadSession();
    const preparation = prepareDownload(group.id);
    setPreparing(group.tracks.map(({ id }) => id));
    try {
      // Only persist catalog metadata, never a loader or a temporary URL.
      const tracks = Array.from(
        new Map(group.tracks.map((track) => [track.id, track])).values()
      ).map(
        ({ id, surah, title, arabic, reciter, duration, recordingSetId }) => ({
          id,
          surah,
          title,
          arabic,
          reciter,
          duration,
          recordingSetId,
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
        (track) =>
          client.fetchQuery(
            chapterRecitation(track.recordingSetId ?? '', track.surah)
          ),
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
      pendingOperation.current = false;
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
    if (pendingOperation.current) return;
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
    if (!confirm || pendingOperation.current) return;
    pendingOperation.current = true;
    try {
      let files: string[] = [];
      await changed((previous) => {
        const removal = planDownloadRemoval(previous, group);
        files = removal.files;
        return removal.next;
      });
      await Promise.all(files.map(deleteDownload));
    } catch {
      toast.error(new Error('Could not remove the download. Try again.'));
    } finally {
      await refreshStatus();
      pendingOperation.current = false;
    }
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
          void save(group);
        }
      : undefined,
    remove: (group) => {
      void remove(group);
    },
    cancel: (group) => {
      void cancel(group);
    },
  };
  return { downloads: enabled ? downloads : undefined, status };
}
