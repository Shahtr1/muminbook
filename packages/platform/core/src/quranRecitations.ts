export type QuranRecordingSetId = string;

export const quranRecitationStyles = ['Murattal', 'Mujawwad'] as const;
export type QuranRecitationStyle = (typeof quranRecitationStyles)[number];

export function supportedQuranRecitationStyle(
  style: string | null | undefined,
  recordingSetId?: QuranRecordingSetId
): QuranRecitationStyle | undefined {
  // Quran Foundation IDs for Al-Husary Muallim, Al-Minshawi with kids, and Alafasy Streaming.
  if (
    recordingSetId === '12' ||
    recordingSetId === '168' ||
    recordingSetId === '173'
  )
    return;
  const name = style?.trim().toLowerCase();
  if (name === 'murattal') return 'Murattal';
  if (name === 'mujawwad' || name === 'mujawwid') return 'Mujawwad';
}

export interface QuranRecordingSet {
  id: QuranRecordingSetId;
  name: string;
  style: string | null;
  qiraat: string | null;
  beta: boolean;
}

export const defaultQuranRecordingSetId: QuranRecordingSetId = '7';
export const maxSadaPlaylistTracks = 570;
