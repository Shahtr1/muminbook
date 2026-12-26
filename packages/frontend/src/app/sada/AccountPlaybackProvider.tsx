import { useQueryClient } from '@tanstack/react-query';
import { SadaPlaybackProvider } from '@muminbook/sada';
import { loadQuranChapterAudio } from '@muminbook/web/reading/api/quranRecitations';
import type { ReactNode } from 'react';
import useAuth from '@/features/auth/useAuth';
import { androidPlayback } from './androidPlayback';
import { isAndroidApp } from '../platform/platform';
import {
  androidSadaPlaybackProfile,
  androidSavedAudio,
  loadDownloadStatus,
} from './androidDownloads';

export function AccountPlaybackProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth({ enabled: false });
  const queryClient = useQueryClient();
  return (
    <SadaPlaybackProvider
      key={user?._id}
      accountId={isAndroidApp ? androidSadaPlaybackProfile : user?._id}
      systemPlayback={androidPlayback}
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
        return saved ?? loadQuranChapterAudio(queryClient, track);
      }}
    >
      {children}
    </SadaPlaybackProvider>
  );
}
