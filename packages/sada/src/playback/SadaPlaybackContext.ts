import { createContext } from 'react';
import { defaultPlaybackSession } from './playbackSessions';
import type { PlaybackStore } from './playbackStore';

export const SadaPlaybackContext = createContext<PlaybackStore | null>(null);
export const SadaPlaybackSessionContext = createContext(defaultPlaybackSession);
