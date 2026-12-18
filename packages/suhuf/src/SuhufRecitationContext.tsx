import { createContext, useContext, type ReactNode } from 'react';

import type { PlaybackTransportProps } from '@muminbook/web/ui/PlaybackControls';

export interface RecitationTrack {
  id: string;
  surah: number;
  title: string;
  arabic: string;
  reciter: string;
  duration: number;
  loadAudio: () => Promise<string>;
  recordingSetId: string;
}

export interface SuhufRecitationPlayer {
  origin?: string;
  surah?: number;
  status?: 'paused' | 'playing' | 'buffering' | 'failed';
  finished?: boolean;
  widget: ReactNode;
  transport?: PlaybackTransportProps & { elapsed?: ReactNode };
  canNavigateToAyah?: (origin: string, surah: number, ayah: number) => boolean;
  navigateToAyah?: (origin: string, surah: number, ayah: number) => void;
  start?: (
    queue: RecitationTrack[],
    index: number,
    position: number,
    origin: string,
    paused?: boolean
  ) => void;
}

export const SuhufRecitationContext = createContext<
  SuhufRecitationPlayer | undefined
>(undefined);

export function useSuhufRecitationPlayer() {
  return useContext(SuhufRecitationContext);
}
