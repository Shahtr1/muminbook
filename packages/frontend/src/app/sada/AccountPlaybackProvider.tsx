import { useQueryClient } from '@tanstack/react-query';
import { SadaPlaybackProvider } from '@muminbook/sada';
import { loadQuranChapterAudio } from '@muminbook/web/reading/api/quranRecitations';
import type { ReactNode } from 'react';
import useAuth from '@/features/auth/useAuth';
import { androidPlayback } from './androidPlayback';

export function AccountPlaybackProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth({ enabled: false });
  const queryClient = useQueryClient();
  return (
    <SadaPlaybackProvider
      key={user?._id}
      accountId={user?._id}
      systemPlayback={androidPlayback}
      resolveAudio={(track) => loadQuranChapterAudio(queryClient, track)}
    >
      {children}
    </SadaPlaybackProvider>
  );
}
