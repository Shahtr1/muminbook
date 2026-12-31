import type { ExplorerBookDownloads } from '@muminbook/explorer';
import { IBN_KATHIR_SOURCE } from '@muminbook/core';
import { ProgressRing } from '@muminbook/web/ui/ProgressRing';
import { useModal } from '@muminbook/web/ui/modals/useModal';
import { useToast } from '@muminbook/web/ui/toast/toast';
import { useQueryClient } from '@tanstack/react-query';
import {
  LuCheck,
  LuClock3,
  LuDownload,
  LuRefreshCw,
  LuTrash2,
} from 'react-icons/lu';
import { useNavigate } from 'react-router-dom';
import { hasAndroidDownloadWork } from '../platform/android/androidDownloadQueue';
import { isAndroidApp } from '../platform/platform';
import { useOnline } from '../platform/useOnline';
import {
  finishOfflineEditionTransfer,
  getOfflineTransfers,
  isOfflineBookSource,
  offlineBookNames,
  saveOfflineEdition,
  type OfflineBookSource,
} from '../window-apps/suhuf/androidOfflineBooks';
import {
  closeOfflineTab,
  offlineWorkspaceQuery,
} from '../window-apps/suhuf/androidOfflineWorkspace';
import { removeAndroidReadingBook } from '../platform/android/androidReadingDatabase';
import { androidSuhufDownloadsPath } from '../window-apps/suhuf/androidSuhufPaths';
import {
  offlineEditionsKey,
  useAndroidOfflineEditions,
  useOfflineBookTransfers,
} from '../window-apps/suhuf/hooks/useAndroidOfflineBooks';

export function useAndroidBookDownloads(): ExplorerBookDownloads | undefined {
  const { data: editions = [] } = useAndroidOfflineEditions();
  const transfers = useOfflineBookTransfers();
  const online = useOnline();
  const client = useQueryClient();
  const navigate = useNavigate();
  const modal = useModal();
  const toast = useToast();
  if (!isAndroidApp) return;

  async function download(source: OfflineBookSource) {
    const transfer = getOfflineTransfers()[source];
    if (transfer && !('failed' in transfer)) return;
    const queued = hasAndroidDownloadWork();
    try {
      const download = saveOfflineEdition(source, true);
      if (queued) toast({ title: 'Added to queue', status: 'info' });
      await download;
      await client.invalidateQueries({ queryKey: offlineEditionsKey });
    } catch {
      toast({ title: 'Could not download this edition', status: 'error' });
    }
  }

  async function remove(label: string) {
    const confirmed = await modal.confirm({
      title: 'Remove downloaded book?',
      body: `Remove ${label} from this phone and clear its tab, bookmarks, reading position, and settings?`,
      yesLabel: 'Remove download',
      yesVariant: 'solid',
    });
    if (!confirmed) return;
    try {
      await finishOfflineEditionTransfer(IBN_KATHIR_SOURCE);
      const workspace = await client.query(offlineWorkspaceQuery);
      const next = closeOfflineTab(workspace, IBN_KATHIR_SOURCE);
      const settings = { ...next.settings };
      delete settings[IBN_KATHIR_SOURCE];
      const updated = { ...next, settings };
      await removeAndroidReadingBook(IBN_KATHIR_SOURCE, updated);
      client.setQueryData(offlineWorkspaceQuery.queryKey, updated);
    } catch {
      toast({ title: 'Could not remove the downloaded book', status: 'error' });
    } finally {
      await client.invalidateQueries({ queryKey: offlineEditionsKey });
    }
  }

  return {
    books: editions.map(({ source }) => ({
      source,
      label: offlineBookNames[source],
    })),
    actions: ({ uuid, label, readingStatus }) => {
      if (!isOfflineBookSource(uuid)) return [];
      const saved = editions.some(({ source }) => source === uuid);
      const progress = transfers[uuid];
      const queued = progress && 'queued' in progress;
      const fraction =
        progress && 'progress' in progress ? progress.progress : undefined;
      const busy = queued || fraction !== undefined;
      return [
        {
          id: 'download',
          label: queued
            ? `${label} added to queue`
            : fraction !== undefined
              ? `Downloading ${label}`
              : saved
                ? `Read ${label} offline`
                : progress && 'failed' in progress
                  ? `Retry download for ${label}`
                  : `Download ${label}`,
          icon: queued ? (
            <LuClock3 />
          ) : fraction !== undefined ? (
            <ProgressRing
              value={fraction * 100}
              size="16px"
              thickness="8"
              color="currentColor"
              trackColor="var(--chakra-colors-border)"
            >
              {null}
            </ProgressRing>
          ) : saved ? (
            <LuCheck color="var(--chakra-colors-green-500)" />
          ) : (
            <LuDownload />
          ),
          disabled: busy || (!saved && (!online || readingStatus !== 'ready')),
          onSelect: () =>
            saved
              ? void navigate(`${androidSuhufDownloadsPath}?book=${uuid}`)
              : void download(uuid),
        },
        ...(saved && uuid === IBN_KATHIR_SOURCE
          ? [
              {
                id: 'update-book',
                label: `Update ${label}`,
                icon: <LuRefreshCw />,
                disabled: !online || busy,
                onSelect: () => void download(uuid),
              },
              {
                id: 'remove-book',
                label: `Remove ${label} from this phone`,
                icon: <LuTrash2 />,
                danger: true,
                disabled: busy,
                onSelect: () => void remove(label),
              },
            ]
          : []),
      ];
    },
  };
}
