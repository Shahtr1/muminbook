import { useQueryClient } from '@tanstack/react-query';
import type { AyahContent } from '@muminbook/web/reading/types';
import type { ReadingPassageStore } from '@muminbook/web/reading/readingPassageStore';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSuhufRecitationPlayer } from '../SuhufRecitationContext';
import { useSuhufWorkspaceContext } from '../SuhufWorkspaceContext';
import { useQuranReadingPreferences } from './useQuranReadingPreferences';
import { recitableQuranSource } from '../recitationSource';

import {
  chapterRecitation,
  loadQuranChapterAudio,
  quranChapterRecordingId,
} from '@muminbook/web/reading/api/quranRecitations';

function ayahFromUuid(
  uuid: number,
  surahs: ReturnType<typeof useSuhufWorkspaceContext>['surahs']
) {
  let remaining = uuid;
  for (const surah of [...surahs].sort(
    (first, second) => first.uuid - second.uuid
  )) {
    if (remaining <= surah.totalAyat)
      return { uuid, surahId: surah._id, ayahNumber: remaining };
    remaining -= surah.totalAyat;
  }
}

export function useQuranRecitation(
  tabId: string | null | undefined,
  source?: string,
  active = true,
  passageStore?: ReadingPassageStore
) {
  const {
    suhuf,
    surahs,
    recitationAyah,
    getPendingRecitationAyah,
    setRecitationAyah,
  } = useSuhufWorkspaceContext();
  const player = useSuhufRecitationPlayer();
  const queryClient = useQueryClient();
  const {
    recordingSet,
    recordingSetId,
    loading: preferenceLoading,
  } = useQuranReadingPreferences();
  const origin = `${suhuf._id}:${tabId}`;
  const tracking =
    !!tabId &&
    player?.origin === origin &&
    !player.finished &&
    player.status !== 'failed';
  const request = useRef(0);
  const finishSelection = useRef<() => void>(undefined);
  const lastSelection = useRef<string | undefined>(undefined);
  const pendingSelection = useRef<
    | {
        ayah: Pick<AyahContent, 'uuid' | 'surahId' | 'ayahNumber'>;
        isCurrent?: () => boolean;
        persist: boolean;
      }
    | undefined
  >(undefined);
  useEffect(
    () => () => {
      request.current++;
      finishSelection.current?.();
      pendingSelection.current = undefined;
    },
    [tabId, source]
  );
  useEffect(
    () => () => {
      request.current++;
      if (!pendingSelection.current) finishSelection.current?.();
    },
    [recordingSetId]
  );
  const [error, setError] = useState<string>();
  const start = player?.start;
  const selectionStore = player?.selectionStore;
  const queue = useMemo(
    () =>
      [...surahs]
        .sort((first, second) => first.uuid - second.uuid)
        .map((surah) => ({
          id: quranChapterRecordingId(recordingSetId, surah.uuid),
          surah: surah.uuid,
          title: surah.transliteration || surah.name,
          arabic: surah.name,
          reciter: recordingSet?.name ?? 'Quran recitation',
          recordingSetId,
          duration: 0,
          loadAudio: () =>
            loadQuranChapterAudio(queryClient, {
              recordingSetId,
              surah: surah.uuid,
            }),
        })),
    [surahs, recordingSetId, recordingSet?.name, queryClient]
  );
  useEffect(() => {
    if (
      !start ||
      !active ||
      !tabId ||
      source !== recitableQuranSource ||
      preferenceLoading ||
      !passageStore
    )
      return;
    let chapter: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      const current = passageStore.getPassage()?.divisions.surah;
      if (chapter === current) return;
      chapter = current;
      clearTimeout(timer);
      if (current)
        timer = setTimeout(() => {
          void queryClient.prefetchQuery(
            chapterRecitation(recordingSetId, current)
          );
        }, 120);
    };
    const unsubscribe = passageStore.subscribe(schedule);
    schedule();
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [
    start,
    active,
    tabId,
    source,
    preferenceLoading,
    passageStore,
    queryClient,
    recordingSetId,
  ]);
  const select = useCallback(
    async (
      ayah: Pick<AyahContent, 'uuid' | 'surahId' | 'ayahNumber'>,
      paused = true,
      persist = true
    ) => {
      if (!start || !tabId) return;
      const chapterNumber = surahs.find(
        ({ _id }) => _id === ayah.surahId
      )?.uuid;
      if (!chapterNumber) return;
      const options = chapterRecitation(recordingSetId, chapterNumber);
      const cached = queryClient.getQueryState(options.queryKey);
      const recordingInCache =
        !preferenceLoading &&
        cached &&
        !cached.isInvalidated &&
        typeof options.staleTime === 'number' &&
        Date.now() - cached.dataUpdatedAt < options.staleTime
          ? cached.data
          : undefined;
      const current = selectionStore?.begin(
        { surah: chapterNumber, ayah: ayah.ayahNumber },
        !recordingInCache
      );
      finishSelection.current = current?.finish;
      if (preferenceLoading) {
        pendingSelection.current = {
          ayah,
          isCurrent: current?.isCurrent,
          persist,
        };
        return;
      }
      pendingSelection.current = undefined;
      const selection = ++request.current;
      lastSelection.current = `${origin}:${ayah.uuid}`;
      setError(undefined);
      try {
        const recording =
          recordingInCache ?? (await queryClient.fetchQuery(options));
        if (selection !== request.current || current?.isCurrent() === false)
          return;
        const timing = recording.timings.find(
          ({ ayah: number }) => number === ayah.ayahNumber
        );
        if (!timing && ayah.ayahNumber > 1) {
          setError('Playback from this ayah is unavailable.');
          return;
        }
        const index = queue.findIndex(({ surah }) => surah === chapterNumber);
        if (persist) setRecitationAyah(ayah.uuid);
        start(queue, index, (timing?.startMs ?? 0) / 1000, origin, paused);
        const next = queue[index + 1];
        if (next)
          void queryClient.prefetchQuery(
            chapterRecitation(recordingSetId, next.surah)
          );
      } catch {
        if (selection === request.current && current?.isCurrent() !== false)
          setError('Could not load the recitation. Tap the ayah to retry.');
      } finally {
        current?.finish();
      }
    },
    [
      start,
      selectionStore,
      queue,
      tabId,
      surahs,
      queryClient,
      origin,
      recordingSetId,
      preferenceLoading,
      setRecitationAyah,
    ]
  );

  useEffect(() => {
    if (
      !preferenceLoading &&
      pendingSelection.current &&
      source === recitableQuranSource &&
      tabId
    ) {
      const pending = pendingSelection.current;
      pendingSelection.current = undefined;
      if (pending.isCurrent?.() !== false)
        void select(pending.ayah, true, pending.persist);
      return;
    }
    const savedAyah = getPendingRecitationAyah?.() ?? recitationAyah;
    if (
      source !== recitableQuranSource ||
      !active ||
      !tabId ||
      !savedAyah ||
      selectionStore?.getPending() ||
      preferenceLoading
    )
      return;
    const key = `${origin}:${savedAyah}`;
    if (lastSelection.current === key) return;
    const ayah = ayahFromUuid(savedAyah, surahs);
    if (!ayah) return;
    const targetSurah = surahs.find(({ _id }) => _id === ayah.surahId)?.uuid;
    if (player?.origin === origin && player.surah === targetSurah && tracking) {
      lastSelection.current = key;
      return;
    }
    lastSelection.current = key;
    void select(ayah, true, false);
  }, [
    source,
    active,
    tabId,
    recitationAyah,
    getPendingRecitationAyah,
    selectionStore,
    preferenceLoading,
    pendingSelection,
    player?.origin,
    origin,
    surahs,
    select,
    tracking,
  ]);

  return {
    select:
      start && tabId && source === recitableQuranSource ? select : undefined,
    error,
  };
}
