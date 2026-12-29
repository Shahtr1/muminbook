import { useQueryClient } from '@tanstack/react-query';
import { SadaPlaybackProvider } from '@muminbook/sada';
import { Loader } from '@muminbook/web/ui/Loader';
import { loadQuranChapterAudio } from '@muminbook/web/reading/api/quranRecitations';
import { useEffect, useState, type ReactNode } from 'react';
import useAuth, { AUTH } from '@/features/auth/useAuth';
import { androidPlayback } from './androidPlayback';
import { isAndroidApp } from '../platform/platform';
import {
  androidSadaPlaybackProfile,
  androidDownloadStatusKey,
  androidSavedAudio,
  loadDownloadStatus,
  preferDownloadedPlayback,
  type DownloadStatus,
} from './androidDownloads';
import { androidSadaDownloadsPath } from './sadaPaths';

export function AccountPlaybackProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth({ enabled: false });
  const queryClient = useQueryClient();
  const [downloads, setDownloads] = useState<{ status?: DownloadStatus }>();
  useEffect(() => {
    if (!isAndroidApp) return;
    let active = true;
    void queryClient
      .fetchQuery({
        queryKey: androidDownloadStatusKey,
        queryFn: loadDownloadStatus,
        networkMode: 'always',
        retry: false,
      })
      .then(
        (status) => {
          if (active) setDownloads({ status });
        },
        () => {
          if (active) setDownloads({});
        }
      );
    return () => {
      active = false;
    };
  }, [queryClient]);
  if (isAndroidApp && !downloads)
    return (
      <Loader
        role="status"
        aria-label="Loading Android playback"
        height="100dvh"
      />
    );

  const status = downloads?.status;
  return (
    <SadaPlaybackProvider
      key={isAndroidApp ? androidSadaPlaybackProfile : user?._id}
      accountId={isAndroidApp ? androidSadaPlaybackProfile : user?._id}
      systemPlayback={androidPlayback}
      preparePlayback={
        status && ((state) => preferDownloadedPlayback(state, status))
      }
      resolveAudio={async (track) => {
        const saved = isAndroidApp
          ? androidSavedAudio(
              (
                await loadDownloadStatus().catch(
                  () => ({}) as Awaited<ReturnType<typeof loadDownloadStatus>>
                )
              )[track.id]
            )
          : undefined;
        if (saved) return saved;
        if (
          isAndroidApp &&
          window.location.pathname === androidSadaDownloadsPath
        ) {
          const session = queryClient.getQueryState([AUTH]);
          if (!navigator.onLine || !session?.data || session.status === 'error')
            throw new Error('Connect and sign in to stream this recitation');
        }
        return loadQuranChapterAudio(queryClient, track);
      }}
    >
      {children}
    </SadaPlaybackProvider>
  );
}
