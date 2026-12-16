import { createContext, useContext, type ReactNode } from 'react';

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
  recordingSetId?: string;
  position?: number;
  status?: 'paused' | 'playing' | 'buffering' | 'failed';
  finished?: boolean;
  widget: ReactNode;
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
