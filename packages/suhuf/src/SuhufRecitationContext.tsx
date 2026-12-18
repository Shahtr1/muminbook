import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import type { PlaybackTransportProps } from '@muminbook/web/ui/PlaybackControls';

type AyahSelection = { surah: number; ayah: number };

export function createAyahSelectionStore() {
  let pending: AyahSelection | undefined;
  let active: AyahSelection | undefined;
  const listeners = new Set<() => void>();
  function show(next: AyahSelection | undefined) {
    if (next === pending) return;
    pending = next;
    listeners.forEach((listener) => listener());
  }
  return {
    getPending: () => pending,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    begin(selection: AyahSelection, loading: boolean) {
      active = selection;
      show(loading ? selection : undefined);
      const isCurrent = () => active === selection;
      return {
        isCurrent,
        finish() {
          if (!isCurrent()) return;
          active = undefined;
          show(undefined);
        },
      };
    },
  };
}

const noSelection = () => undefined;
const emptyStore = createAyahSelectionStore();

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
  selectionStore?: ReturnType<typeof createAyahSelectionStore>;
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

export function usePendingSuhufAyah() {
  const store = useSuhufRecitationPlayer()?.selectionStore ?? emptyStore;
  return useSyncExternalStore(store.subscribe, store.getPending, noSelection);
}
