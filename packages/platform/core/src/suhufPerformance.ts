export const suhufPerformanceOperations = [
  'workspace-open',
  'quran-initial',
  'quran-next',
  'quran-ayah-jump',
  'workspace-save',
  'workspace-readback',
] as const;

export type SuhufPerformanceOperation =
  (typeof suhufPerformanceOperations)[number];

export interface SuhufPerformanceMetric {
  operation: SuhufPerformanceOperation;
  requests: number;
  failed: number;
  throttled: number;
  p50Ms: number | null;
  p95Ms: number | null;
}

export interface SuhufPerformanceRun {
  runId: string;
  attempt: number;
  commit: string;
  measuredAt: string;
  status: 'passed' | 'failed';
  phases: {
    concurrentReaders: number;
    metrics: SuhufPerformanceMetric[];
  }[];
}

export interface SuhufPerformanceHistory {
  version: 1;
  runs: SuhufPerformanceRun[];
}

export interface SuhufPerformanceResponse extends SuhufPerformanceHistory {
  sourceUnavailable: boolean;
}
