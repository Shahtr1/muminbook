import { sadaPlaybackSessionId } from '@muminbook/sada';
import { useCallback, useState, useSyncExternalStore } from 'react';
import { useSearchParams } from 'react-router-dom';
import useAuth from '@/features/auth/useAuth';
import {
  isWaitingForBackend,
  subscribeToBackend,
} from '@/lib/api/backendConnection';
import { useOnline } from '../../../platform/useOnline';
import { useAndroidSadaDownloads } from './useAndroidSadaDownloads';
import { useSadaWidgetResume } from './useSadaWidgetResume';

export function useSadaDownloadsWindow() {
  const online = useOnline();
  const [search] = useSearchParams();
  const waitingForBackend = useSyncExternalStore(
    subscribeToBackend,
    isWaitingForBackend
  );
  const session = useAuth({
    enabled: online,
    refetchOnMount: search.get('entry') === 'widget' ? 'always' : true,
    refetchOnReconnect: 'always',
  });
  const guest = session.error?.status === 401;
  const user = guest ? undefined : session.user;
  const access: Parameters<typeof useSadaWidgetResume>[0]['access'] =
    !online || session.isPaused
      ? 'offline'
      : session.isFetching || session.isPending
        ? waitingForBackend
          ? 'starting'
          : 'checking'
        : session.isError && !guest
          ? 'unavailable'
          : user
            ? 'ready'
            : 'guest';
  const { downloads, status } = useAndroidSadaDownloads(false, true);
  const [nowPlaying, setNowPlaying] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [playbackSession, setPlaybackSession] = useState(sadaPlaybackSessionId);
  const onWidgetPlay = useCallback((sessionId: string) => {
    setPlaybackSession(sessionId);
    setNowPlaying(true);
    setListOpen(false);
  }, []);
  useSadaWidgetResume({
    access,
    status,
    downloadsPending: !downloads || downloads.pending,
    onPlay: onWidgetPlay,
  });

  return {
    online,
    user,
    access,
    retrySession: session.refetch,
    downloads,
    nowPlaying,
    setNowPlaying,
    listOpen,
    setListOpen,
    playbackSession,
  };
}
