import type { OfflineSadaText } from '@muminbook/sada';
import {
  chapterRecitation,
  quranChapterRecordingId,
  type ChapterRecitation,
} from '@muminbook/web/reading/api/quranRecitations';
import type { Recitation } from '@muminbook/sada';
import type { QueryClient } from '@tanstack/react-query';
import {
  readAndroidReadingData,
  removeAndroidReadingData,
  writeAndroidReadingData,
} from '../platform/androidReadingDatabase';
import {
  offlineSurahStart,
  readOfflineEdition,
  readOfflinePassages,
} from '../suhuf/androidOfflineBooks';
import { useAndroidOfflineEditions } from '../suhuf/useAndroidOfflineBooks';

const timingsKey = (id: string) => `timings:${id}:`;

export function useOfflineSadaEditionKey() {
  const { data } = useAndroidOfflineEditions();
  return data
    ?.filter(({ source }) => source === 'indopak' || source === 'sahih')
    .map(({ source, revision }) => `${source}:${revision}`)
    .sort()
    .join(',');
}

export function saveAndroidSadaTimings(
  id: string,
  timings: ChapterRecitation['timings']
) {
  return writeAndroidReadingData(timingsKey(id), timings);
}

export function removeAndroidSadaTimings(id: string) {
  return removeAndroidReadingData(timingsKey(id));
}

export async function loadAndroidSadaRecording(
  client: QueryClient,
  track: Recitation
) {
  const recording = await client.fetchQuery(
    chapterRecitation(track.recordingSetId ?? '', track.surah)
  );
  // Playback can use the saved audio even when timing data is unavailable.
  await saveAndroidSadaTimings(track.id, recording.timings).catch(
    () => undefined
  );
  return recording;
}

export async function loadAndroidSadaText(
  client: QueryClient,
  canFetch: boolean,
  recordingSetId: string,
  surah: number
): ReturnType<OfflineSadaText> {
  const id = quranChapterRecordingId(recordingSetId, surah);
  const [arabic, english, saved] = await Promise.all([
    readOfflineEdition('indopak'),
    readOfflineEdition('sahih'),
    readAndroidReadingData<ChapterRecitation['timings']>(timingsKey(id)),
  ]);
  let timings = saved;
  if (timings === undefined && canFetch) {
    const chapter = await client.fetchQuery(
      chapterRecitation(recordingSetId, surah)
    );
    timings = chapter.timings;
    await saveAndroidSadaTimings(id, timings).catch(() => undefined);
  }
  if (!timings?.length || !arabic || !english)
    return { timings: timings ?? [], passages: [] };
  const count = arabic.surahs[surah - 1]?.totalAyat;
  if (!count) return { timings, passages: [] };
  const quranStart = offlineSurahStart(arabic.surahs, surah);
  const englishStart = offlineSurahStart(english.surahs, surah);
  const [quran, translation] = await Promise.all([
    readOfflinePassages(arabic, { afterUuid: quranStart - 1, limit: count }),
    readOfflinePassages(english, { afterUuid: englishStart - 1, limit: count }),
  ]);
  if (
    quran.data.length !== count ||
    translation.data.length !== count ||
    quran.data.some(
      (ayah, index) =>
        ayah.ayahNumber !== index + 1 ||
        translation.data[index]?.ayahNumber !== index + 1
    )
  ) {
    throw new Error('Offline ayah text is incomplete');
  }
  return {
    timings,
    passages: quran.data.map((ayah, index) => ({
      number: ayah.ayahNumber,
      arabic: ayah.content.text,
      translation: translation.data[index].content.text,
    })),
  };
}
