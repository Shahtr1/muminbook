import { useEffect, useState, type ReactNode } from 'react';
import {
  SadaPlaybackContext,
  SadaPlaybackSessionContext,
} from './SadaPlaybackContext';
import { SadaPlaybackOutput } from './components/SadaPlaybackOutput';
import { useSavePlaybackSessions } from './hooks/useSavePlaybackSessions';
import { initialPlayback, type PlaybackState } from './playback';
import { defaultPlaybackSession } from './playbackSessions';
import {
  loadPlaybackSessions,
  type ResolvePlaybackAudio,
} from './playbackStorage';
import { PlaybackStore } from './playbackStore';
import { connectSystemPlayback, type SystemPlayback } from './systemPlayback';

export function SadaPlaybackProvider({
  children,
  initial = initialPlayback,
  preview = false,
  accountId,
  resolveAudio,
  systemPlayback,
  preparePlayback,
}: {
  children: ReactNode;
  initial?: PlaybackState;
  preview?: boolean;
  accountId?: string;
  resolveAudio?: ResolvePlaybackAudio;
  systemPlayback?: SystemPlayback;
  preparePlayback?: (state: PlaybackState) => PlaybackState;
}) {
  const [playback] = useState(() => {
    const sessions = accountId
      ? loadPlaybackSessions(accountId, resolveAudio)
      : new Map<string, PlaybackState>();
    if (!sessions.has(defaultPlaybackSession))
      sessions.set(defaultPlaybackSession, initial);
    if (preparePlayback)
      for (const [key, state] of sessions)
        sessions.set(key, preparePlayback(state));
    return new PlaybackStore({ sessions, output: defaultPlaybackSession });
  });
  useSavePlaybackSessions(accountId, playback);
  useEffect(() => {
    if (systemPlayback && !preview)
      return connectSystemPlayback(playback, systemPlayback);
  }, [playback, preview, systemPlayback]);

  return (
    <SadaPlaybackContext.Provider value={playback}>
      <SadaPlaybackSessionContext.Provider value={defaultPlaybackSession}>
        <SadaPlaybackOutput preview={preview} />
        {children}
      </SadaPlaybackSessionContext.Provider>
    </SadaPlaybackContext.Provider>
  );
}
