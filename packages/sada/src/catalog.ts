import {
  getReciterSearchAliases,
  getSurahSearchAliases,
  supportedQuranRecitationStyle,
} from '@muminbook/core';
import {
  quranChapterRecordingId,
  quranRecordingSetLabel,
  type QuranRecordingSet,
} from '@muminbook/web/reading/api/quranRecitations';
import { quranChapters } from './quranChapters';

export interface Recitation {
  id: string;
  surah: number;
  title: string;
  arabic: string;
  reciter: string;
  duration: number;
  loadAudio?: () => Promise<string>;
  recordingSetId?: string;
  recordingStyle?: string | null;
  local?: boolean;
}

export function recordingSearchFields(
  track: Recitation,
  includeReciter = true
) {
  return [
    track.title,
    track.arabic,
    track.surah,
    `Surah ${track.surah}`,
    ...getSurahSearchAliases(track.surah),
    ...(includeReciter
      ? [track.reciter, ...getReciterSearchAliases(track.reciter)]
      : []),
  ];
}

export function recordingSetKey(track: Recitation) {
  return track.recordingSetId ?? track.reciter;
}

export function createSadaCatalog(
  sets: readonly QuranRecordingSet[],
  resolveAudio: (recordingSetId: string, surah: number) => Promise<string>
): Recitation[] {
  const supported = sets.filter(({ id, style }) =>
    supportedQuranRecitationStyle(style ?? 'Murattal', id)
  );
  return quranChapters.flatMap(([surah, title, arabic]) =>
    supported.map((set) => ({
      id: quranChapterRecordingId(set.id, surah),
      surah,
      title,
      arabic,
      reciter: quranRecordingSetLabel(set),
      recordingSetId: set.id,
      recordingStyle: set.style,
      duration: 0,
      loadAudio: () => resolveAudio(set.id, surah),
    }))
  );
}

export function reciterStyle(track: Recitation | undefined) {
  // Previously saved downloads only carry the formatted reciter label.
  const style = track?.recordingStyle ?? track?.reciter.split(' · ')[1];
  return supportedQuranRecitationStyle(
    style ?? 'Murattal',
    track?.recordingSetId
  );
}

export function featuredPlaylists(catalog: readonly Recitation[]) {
  return [
    {
      title: 'The last three Surahs',
      mark: '112–114',
      surahs: [112, 113, 114],
    },
    { title: 'Al-Kahf and Al-Mulk', mark: '18 · 67', surahs: [18, 67] },
  ].map(({ title, mark, surahs }) => ({
    title,
    mark,
    tracks: catalog.filter(
      (track) =>
        (track.recordingSetId ?? track.reciter) ===
          (catalog[0]?.recordingSetId ?? catalog[0]?.reciter) &&
        surahs.includes(track.surah)
    ),
  }));
}

export function formatTime(seconds: number) {
  seconds = Math.floor(seconds);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const remainder = String(seconds % 60).padStart(2, '0');
  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${remainder}`
    : `${minutes}:${remainder}`;
}
