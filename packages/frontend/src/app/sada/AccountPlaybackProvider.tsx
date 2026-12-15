import { useQueryClient } from '@tanstack/react-query';
import { SadaPlaybackProvider } from '@muminbook/sada';
import { loadSuhufChapterAudio } from '@muminbook/suhuf';
import type { ReactNode } from 'react';
import useAuth from '@/features/auth/useAuth';

export function AccountPlaybackProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth({ enabled: false });
  const queryClient = useQueryClient();
  return (
    <SadaPlaybackProvider
      key={user?._id}
      accountId={user?._id}
      resolveAudio={(track) => loadSuhufChapterAudio(queryClient, track)}
    >
      {children}
    </SadaPlaybackProvider>
  );
}
