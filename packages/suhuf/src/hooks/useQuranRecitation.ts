import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { AyahContent } from '@muminbook/web/reading/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSuhufRecitationPlayer } from '../SuhufRecitationContext';
import { useSuhufWorkspaceContext } from '../SuhufWorkspaceContext';
import { useQuranReadingPreferences } from './useQuranReadingPreferences';
import { quranRecordingSets } from '@muminbook/core';
import { recitableQuranSource } from '../recitationSource';

import { chapterRecitation, loadSuhufChapterAudio } from '../chapterRecitation';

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
  active = true
) {
  const { suhuf, surahs, recitationAyah, setRecitationAyah } =
    useSuhufWorkspaceContext();
  const player = useSuhufRecitationPlayer();
  const queryClient = useQueryClient();
  const { recordingSetId, loading: preferenceLoading } =
    useQuranReadingPreferences();
  const origin = `${suhuf._id}:${tabId}`;
  const tracking =
    !!tabId &&
    player?.origin === origin &&
    !player.finished &&
    player.status !== 'failed';
  const chapter = useQuery({
    ...chapterRecitation(
      player?.recordingSetId ?? recordingSetId,
      player?.surah ?? 1
    ),
    enabled: Boolean(tracking && player?.surah),
  });
  const request = useRef(0);
  const lastSelection = useRef<string | undefined>(undefined);
  const pendingSelection = useRef<
    Pick<AyahContent, 'uuid' | 'surahId' | 'ayahNumber'> | undefined
  >(undefined);
  useEffect(
    () => () => {
      request.current++;
    },
    []
  );
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const millis = (player?.position ?? 0) * 1000;
  const ayah = tracking
    ? chapter.data?.timings.find(
        ({ startMs, endMs }) => millis >= startMs && millis < endMs
      )
    : undefined;
  const word = ayah?.words?.find(
    ([, startMs, endMs]) => millis >= startMs && millis < endMs
  );
  const surah = player?.surah;
  const earlier = surahs.filter(
    ({ uuid }) => surah !== undefined && uuid < surah
  );
  const ayahUuid =
    ayah &&
    surah &&
    earlier.length === surah - 1 &&
    earlier.every(
      ({ totalAyat }) => Number.isSafeInteger(totalAyat) && totalAyat > 0
    )
      ? earlier.reduce((total, item) => total + item.totalAyat, ayah.ayah)
      : undefined;

  const start = player?.start;
  const select = useCallback(
    async (
      ayah: Pick<AyahContent, 'uuid' | 'surahId' | 'ayahNumber'>,
      paused = true
    ) => {
      if (!start || !tabId) return;
      const chapterNumber = surahs.find(
        ({ _id }) => _id === ayah.surahId
      )?.uuid;
      if (!chapterNumber) return;
      if (recitationAyah !== ayah.uuid) setRecitationAyah(ayah.uuid);
      if (preferenceLoading) {
        pendingSelection.current = ayah;
        return;
      }
      pendingSelection.current = undefined;
      const selection = ++request.current;
      lastSelection.current = `${origin}:${ayah.uuid}`;
      setError(undefined);
      setPending(true);
      try {
        const recording = await queryClient.fetchQuery(
          chapterRecitation(recordingSetId, chapterNumber)
        );
        if (selection !== request.current) return;
        const timing = recording.timings.find(
          ({ ayah: number }) => number === ayah.ayahNumber
        );
        if (!timing && ayah.ayahNumber > 1) {
          setError('Playback from this ayah is unavailable.');
          return;
        }
        const queue = [...surahs]
          .sort((first, second) => first.uuid - second.uuid)
          .map((surah) => ({
            id: `suhuf-${recordingSetId}-${surah.uuid}`,
            surah: surah.uuid,
            title: surah.transliteration || surah.name,
            arabic: surah.name,
            reciter: quranRecordingSets[recordingSetId].name,
            recordingSetId,
            duration: 0,
            loadAudio: () =>
              loadSuhufChapterAudio(queryClient, {
                recordingSetId,
                surah: surah.uuid,
              }),
          }));
        start(
          queue,
          queue.findIndex(({ surah }) => surah === chapterNumber),
          (timing?.startMs ?? 0) / 1000,
          origin,
          paused
        );
      } catch {
        if (selection === request.current)
          setError('Could not load the recitation. Tap the ayah to retry.');
      } finally {
        if (selection === request.current) setPending(false);
      }
    },
    [
      start,
      tabId,
      surahs,
      queryClient,
      origin,
      recordingSetId,
      preferenceLoading,
      setRecitationAyah,
      recitationAyah,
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
      void select(pending, true);
      return;
    }
    if (
      source !== recitableQuranSource ||
      !active ||
      !tabId ||
      !recitationAyah ||
      preferenceLoading
    )
      return;
    const key = `${origin}:${recitationAyah}`;
    if (lastSelection.current === key) return;
    const ayah = ayahFromUuid(recitationAyah, surahs);
    if (!ayah) return;
    const targetSurah = surahs.find(({ _id }) => _id === ayah.surahId)?.uuid;
    if (player?.origin === origin && player.surah === targetSurah && tracking) {
      if (chapter.isPending) return;
      const currentAyah = chapter.data?.timings.find(
        ({ startMs, endMs }) => millis >= startMs && millis < endMs
      );
      if (currentAyah?.ayah === ayah.ayahNumber) {
        lastSelection.current = key;
        return;
      }
    }
    lastSelection.current = key;
    void select(ayah, true);
  }, [
    source,
    active,
    tabId,
    recitationAyah,
    preferenceLoading,
    pendingSelection,
    player?.origin,
    origin,
    surahs,
    select,
    tracking,
    chapter.isPending,
    chapter.data,
    millis,
  ]);

  return {
    select:
      start && tabId && source === recitableQuranSource ? select : undefined,
    error,
    pending: pending || preferenceLoading,
    ayahUuid,
    active:
      ayah && player?.surah
        ? {
            surahId: surahs.find(({ uuid }) => uuid === player.surah)?._id,
            ayah: ayah.ayah,
            word: word?.[0],
            wordCount: ayah.words?.length,
          }
        : undefined,
  };
}
