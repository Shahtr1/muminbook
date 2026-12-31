import type { Recitation } from '../library/catalog';

export type PlaybackStatus = 'paused' | 'playing' | 'buffering' | 'failed';
export const repeats = ['off', 'all', 'current'] as const;
export type RepeatMode = (typeof repeats)[number];

export interface PlaybackState {
  queue: readonly Recitation[];
  queueReciter?: string;
  originalQueue?: readonly Recitation[];
  index: number;
  position: number;
  status: PlaybackStatus;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  origin?: string;
  mediaRevision?: number;
  mediaDuration?: number;
  seekRequest?: { position: number };
  finished?: boolean;
  cued?: boolean;
}

export type PlaybackAction =
  | {
      type: 'start';
      queue: readonly Recitation[];
      index: number;
      queueReciter?: string;
      origin?: string;
      position?: number;
      paused?: boolean;
    }
  | { type: 'select' | 'seek' | 'volume'; value: number }
  | { type: 'repeat'; value: RepeatMode }
  | { type: 'removeRecordings'; ids: ReadonlySet<string> }
  | { type: 'shuffle'; queue?: readonly Recitation[] }
  | { type: 'mediaTime' | 'mediaDuration'; value: number }
  | { type: 'ended' | 'failed' | 'waiting' | 'pause' | 'reset' }
  | { type: 'previous' | 'next' | 'toggle' | 'toggleMute' | 'ready' | 'tick' };

export type PlaybackTransportAction = 'previous' | 'next' | 'toggle';
