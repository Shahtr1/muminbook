import type { Recitation } from './catalog';

export interface SadaDownloadGroup {
  id: string;
  title: string;
  tracks: readonly Recitation[];
}

export interface SadaDownloadEntry extends SadaDownloadGroup {
  ready: readonly Recitation[];
  downloading?: boolean;
  queued?: boolean;
  waiting?: boolean;
  failed?: boolean;
  failures?: Readonly<Record<string, string>>;
}

export interface SadaDownloads {
  entries: readonly SadaDownloadEntry[];
  pending: boolean;
  failed: boolean;
  retry: () => void;
  mobileData: boolean;
  setMobileData?: (value: boolean) => void;
  progress: (group: SadaDownloadGroup) => {
    ready: boolean;
    downloading: boolean;
    queued?: boolean;
    fraction: number;
  };
  save?: (group: SadaDownloadGroup) => void;
  cancel?: (group: SadaDownloadGroup) => void;
  remove: (group: SadaDownloadGroup) => Promise<readonly string[]>;
}
