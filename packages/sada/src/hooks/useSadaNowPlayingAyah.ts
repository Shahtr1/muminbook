import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { getReading } from '@muminbook/web/reading/api/reading.service';
import {
  chapterRecitation,
  getRecitedAyah,
  type ChapterRecitation,
} from '@muminbook/web/reading/api/quranRecitations';
import { surahsOptions } from '@muminbook/web/reading/hooks/useSurahs';
import type { Surah } from '@muminbook/web/reading/types';
import { useSadaPlaybackSelector } from './useSadaPlayback';

export interface SadaAyah {
  number: number;
  arabic: string;
  translation: string;
}

export type OfflineSadaText = (
  recordingSetId: string,
  surah: number
) => Promise<{ timings: ChapterRecitation['timings']; passages: SadaAyah[] }>;

const pageSize = 12;
const sources = [
  { source: 'indopak', category: 'quran' },
  { source: 'sahih', category: 'translation' },
] as const;

function httpStatus(error: unknown) {
  return error &&
    typeof error === 'object' &&
    'status' in error &&
    typeof error.status === 'number'
    ? error.status
    : undefined;
}

class PassageLoadError extends Error {
  constructor(
    readonly endpoint: string,
    message: string,
    readonly status?: number
  ) {
    super(message);
  }
}

function chapterRange(surahs: Surah[], surah: number) {
  const preceding = surahs.filter(({ uuid }) => uuid < surah);
  const chapter = surahs.find(({ uuid }) => uuid === surah);
  if (!chapter || preceding.length !== surah - 1) return;
  return {
    offset: preceding.reduce((total, item) => total + item.totalAyat, 0),
    count: chapter.totalAyat,
    id: chapter._id,
  };
}

async function readPassages(
  chapter: NonNullable<ReturnType<typeof chapterRange>>,
  start: number,
  limit: number,
  signal: AbortSignal
): Promise<SadaAyah[]> {
  const afterUuid = chapter.offset + start - 1;
  const [quran, translation] = await Promise.all(
    sources.map(async ({ source, category }) => {
      try {
        return await getReading(source, { category, afterUuid, limit }, signal);
      } catch (error) {
        throw new PassageLoadError(
          `/books/${source}`,
          'Book text request failed',
          httpStatus(error)
        );
      }
    })
  );
  for (const [page, source] of [
    [quran, 'indopak'],
    [translation, 'sahih'],
  ] as const) {
    const endpoint = `/books/${source}`;
    if (!Array.isArray(page?.data) || page.data.length !== limit) {
      throw new PassageLoadError(
        endpoint,
        `Expected ${limit} ayat, received ${Array.isArray(page?.data) ? page.data.length : 'an invalid page'}`
      );
    }
    page.data.forEach((ayah, index) => {
      const uuid = afterUuid + index + 1;
      const number = start + index;
      if (
        ayah?.uuid !== uuid ||
        ayah.surahId !== chapter.id ||
        ayah.ayahNumber !== number ||
        typeof ayah.content?.text !== 'string' ||
        !ayah.content.text.trim()
      ) {
        throw new PassageLoadError(
          endpoint,
          `Missing or mismatched text for ayah ${number} (Quran ID ${uuid})`
        );
      }
    });
  }
  return quran.data.map((ayah, index) => {
    return {
      number: ayah.ayahNumber,
      arabic: ayah.content.text,
      translation: translation.data[index].content.text,
    };
  });
}

export function useSadaNowPlayingAyah(
  recordingSetId: string,
  surah: number,
  offlineText?: OfflineSadaText,
  allowOnlineText = false,
  offlineEditionKey?: string
) {
  const saved = useQuery({
    queryKey: [
      'sada-offline-text',
      recordingSetId,
      surah,
      allowOnlineText,
      offlineEditionKey,
    ],
    queryFn: () => offlineText!(recordingSetId, surah),
    enabled: Boolean(offlineText),
    networkMode: 'always',
    retry: false,
  });
  const hasSavedText = Boolean(
    saved.data?.timings.length && saved.data.passages.length
  );
  const useOnlineText =
    !offlineText || (allowOnlineText && !hasSavedText && !saved.isPending);
  const recording = useQuery({
    ...chapterRecitation(recordingSetId, surah),
    enabled: useOnlineText,
  });
  const timings = useOnlineText ? recording.data?.timings : saved.data?.timings;
  const current = useSadaPlaybackSelector(({ position, finished }) => {
    if (!timings?.length) return undefined;
    if (finished) return timings.at(-1)?.ayah;
    return getRecitedAyah(timings, position);
  });
  const surahs = useQuery({
    ...surahsOptions,
    enabled: useOnlineText && Boolean(timings?.length),
  });
  const chapter = surahs.data && chapterRange(surahs.data, surah);
  const anchor = current ?? timings?.[0]?.ayah;
  const start = anchor
    ? Math.max(1, Math.floor((anchor - 1) / pageSize) * pageSize)
    : 1;
  const first = Math.max(1, start - 1);
  const limit = chapter
    ? Math.min(chapter.count - first + 1, pageSize + (start - first) + 1)
    : 0;
  const passages = useQuery({
    queryKey: [
      'sada-recitation-text',
      surah,
      chapter?.id,
      chapter?.offset,
      first,
      limit,
    ],
    queryFn: ({ signal }) => {
      if (!chapter) throw new Error('Unknown recitation chapter');
      return readPassages(chapter, first, limit, signal);
    },
    enabled:
      useOnlineText &&
      Boolean(chapter && anchor && anchor <= chapter.count && limit > 0),
    staleTime: 60_000,
    placeholderData: (previous, query) =>
      query?.queryKey[1] === surah &&
      previous?.some(({ number }) => number === current)
        ? previous
        : undefined,
  });

  const error = recording.isError
    ? recording
    : surahs.isError
      ? surahs
      : passages.isError
        ? passages
        : undefined;
  const failure = error?.error;
  const failedEndpoint = recording.isError
    ? `/books/quran-recitations/${recordingSetId}/${surah}`
    : surahs.isError
      ? '/books/surahs'
      : undefined;
  useEffect(() => {
    if (!import.meta.env.DEV || !failure) return;
    const passageFailure =
      failure instanceof PassageLoadError ? failure : undefined;
    console.warn('[Sada] Could not load synchronized ayah text', {
      recordingSetId,
      surah,
      endpoint: passageFailure?.endpoint ?? failedEndpoint,
      status: passageFailure?.status ?? httpStatus(failure),
      reason: passageFailure?.message ?? 'Request failed',
      ...(passageFailure && { firstAyah: first, requestedAyat: limit }),
    });
  }, [failure, failedEndpoint, recordingSetId, surah, first, limit]);
  const unavailable = Boolean(
    (timings && !timings.length) ||
    (surahs.data && (!chapter || (anchor && anchor > chapter.count)))
  );
  if (!useOnlineText) {
    return {
      current,
      passages: saved.data?.passages,
      loading: saved.isPending,
      unavailable: Boolean(
        saved.data && (!timings?.length || !saved.data.passages.length)
      ),
      retry: saved.isError ? () => void saved.refetch() : undefined,
    };
  }
  return {
    current,
    passages: passages.data,
    loading:
      recording.isPending ||
      (Boolean(timings?.length) &&
        (surahs.isPending || (passages.isEnabled && passages.isPending))),
    unavailable,
    retry: error ? () => void error.refetch() : undefined,
  };
}
