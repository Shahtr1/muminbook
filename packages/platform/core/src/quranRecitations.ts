export type QuranRecordingSetId = string;

export interface QuranRecordingSet {
  id: QuranRecordingSetId;
  name: string;
  style: string | null;
  qiraat: string | null;
  beta: boolean;
}

export const defaultQuranRecordingSetId: QuranRecordingSetId = '7';
export const maxSadaPlaylistTracks = 570;
