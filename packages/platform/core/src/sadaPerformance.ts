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

export const suhufPlaybackPerformanceOperations = {
  railSelectionFeedback: 'Sidebar rail · cold selection feedback',
  railColdSelect: 'Sidebar rail · cold ayah ready',
  railSelect: 'Sidebar rail · warm ayah ready',
  railPlay: 'Sidebar rail · play',
  railPause: 'Sidebar rail · pause',
  railNext: 'Sidebar rail · next recording',
  railPrevious: 'Sidebar rail · previous recording',
  maxSelectionFeedback: 'Max Area · cold selection feedback',
  maxColdSelect: 'Max Area · cold ayah ready',
  maxSelect: 'Max Area · warm ayah ready',
  maxPlay: 'Max Area · play',
  maxPause: 'Max Area · pause',
  maxNext: 'Max Area · next recording',
  maxPrevious: 'Max Area · previous recording',
} as const;

export type SuhufPlaybackPerformanceOperation =
  keyof typeof suhufPlaybackPerformanceOperations;

export interface SadaPerformanceMetric<
  Operation extends string = SadaPerformanceOperation,
> {
  operation: Operation;
  medianMs: number;
  maxMs: number;
  samples: number;
}

export interface SadaPerformanceRun<
  Operation extends string = SadaPerformanceOperation,
> {
  runId: string;
  attempt: number;
  commit: string;
  measuredAt: string;
  status: 'passed' | 'failed';
  profiles: {
    name: SadaPerformanceProfile;
    metrics: SadaPerformanceMetric<Operation>[];
  }[];
}

export interface SadaPerformanceResponse<
  Operation extends string = SadaPerformanceOperation,
> {
  version: 1;
  runs: SadaPerformanceRun<Operation>[];
  sourceUnavailable: boolean;
}
