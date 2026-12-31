import { createSadaCatalog } from '@muminbook/sada';
import {
  loadQuranChapterAudio,
  quranRecitationCatalog,
} from '@muminbook/web/reading/api/quranRecitations';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { androidSavedAudio, loadDownloadStatus } from '../androidDownloads';
import {
  loadAndroidSadaText,
  useOfflineSadaEditionKey,
} from '../androidSadaText';

export function useSadaOnlineCatalog(enableDownloads: boolean) {
  const queryClient = useQueryClient();
  const reciters = useQuery(quranRecitationCatalog);
  const catalog = useMemo(
    () =>
      createSadaCatalog(reciters.data ?? [], async (recordingSetId, surah) => {
        const status = enableDownloads
          ? await loadDownloadStatus().catch(() => undefined)
          : undefined;
        return (
          androidSavedAudio(status?.[`${recordingSetId}:${surah}`]) ??
          loadQuranChapterAudio(queryClient, { recordingSetId, surah })
        );
      }),
    [reciters.data, queryClient, enableDownloads]
  );
  const offlineEditionKey = useOfflineSadaEditionKey();

  return {
    catalog,
    reciters,
    offlineEditionKey,
    offlineText: enableDownloads
      ? (set: string, surah: number) =>
          loadAndroidSadaText(queryClient, true, set, surah)
      : undefined,
  };
}
