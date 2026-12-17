export const sadaPerformanceOperations = {
  windowOpen: 'Open Sada',
  catalogSearch: 'Search catalog',
  startPlayback: 'Start playback',
  nowPlaying: 'Show synchronized ayat',
  queueOpenDuringPlayback: 'Open recitation list during playback',
  queueSearch: 'Search recitation list',
  queueCloseDuringPlayback: 'Close recitation list during playback',
  seekToStart: 'Seek to the start',
  pause: 'Pause',
  resume: 'Resume',
  queueSelect: 'Select a recitation from the list',
  returnToBrowse: 'Return to Browse',
  playlistEditorOpen: 'Open playlist editor',
  playlistSave: 'Save playlist',
} as const;

export const sadaPerformanceProfiles = ['desktop', 'mobile'] as const;
export type SadaPerformanceProfile = (typeof sadaPerformanceProfiles)[number];
export type SadaPerformanceOperation = keyof typeof sadaPerformanceOperations;

export interface SadaPerformanceMetric {
  operation: SadaPerformanceOperation;
  medianMs: number;
  maxMs: number;
  samples: number;
}

export interface SadaPerformanceRun {
  runId: string;
  attempt: number;
  commit: string;
  measuredAt: string;
  status: 'passed' | 'failed';
  profiles: {
    name: SadaPerformanceProfile;
    metrics: SadaPerformanceMetric[];
  }[];
}

export interface SadaPerformanceResponse {
  version: 1;
  runs: SadaPerformanceRun[];
  sourceUnavailable: boolean;
}
