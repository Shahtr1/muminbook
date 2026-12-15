import { Box, Stack } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { getReading } from '@muminbook/web/reading/api/reading.service';
import { PlaybackButton } from '@muminbook/web/ui/PlaybackControls';
import { useQuranRecitation } from '../../hooks/useQuranRecitation';
import { useSuhufPlaybackAppearance } from '../../hooks/useSuhufPlaybackAppearance';
import { useSuhufRecitationPlayer } from '../../SuhufRecitationContext';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import type { Direction } from '../../types';
import { recitableQuranSource } from '../../recitationSource';
import { RecitationAyahDetails } from './RecitationAyahDetails';

export function SuhufRecitationRail({
  tabId,
  direction,
}: {
  tabId: string;
  direction: Direction;
}) {
  const player = useSuhufRecitationPlayer();
  const { className, palette } = useSuhufPlaybackAppearance();
  const { suhuf, surahs, jumpToRecitation } = useSuhufWorkspaceContext();
  const { select, pending, error, active } = useQuranRecitation(tabId);
  const first = surahs.find(({ uuid }) => uuid === 1);
  const hasRecording =
    player?.origin === `${suhuf._id}:${tabId}` && !player?.finished;
  const surah = hasRecording ? player?.surah : undefined;
  const ayah = active?.ayah;
  const earlier = surahs.filter(({ uuid }) => surah && uuid < surah);
  const canLocate =
    surah &&
    ayah &&
    earlier.length === surah - 1 &&
    earlier.every(
      ({ totalAyat }) => Number.isSafeInteger(totalAyat) && totalAyat > 0
    );
  const uuid = canLocate
    ? earlier.reduce((total, item) => total + item.totalAyat, ayah)
    : undefined;
  const passage = useQuery({
    queryKey: ['suhuf-recitation-text', uuid],
    enabled: uuid !== undefined,
    queryFn: async ({ signal }) => {
      const page = await getReading(
        recitableQuranSource,
        { atUuid: uuid, category: 'quran', limit: 1 },
        signal
      );
      return (
        page.data.find(
          (item) =>
            item.uuid === uuid &&
            item.surahId === active?.surahId &&
            item.ayahNumber === ayah
        ) ?? null
      );
    },
    staleTime: Infinity,
  }).data;

  return (
    <Stack align="center" gap="1" w="full" minW={0} data-suhuf-recitation="">
      {hasRecording ? (
        player?.widget
      ) : (
        <Box
          aria-label="rail playback widget"
          className={className}
          role="region"
          css={{
            '--playback-primary-text': palette.controlText,
            '--playback-accent': palette.control,
            '& .playback-primary': {
              minW: '34px',
              minH: '36px',
              borderRadius: 'sm',
            },
          }}
        >
          <PlaybackButton
            status={pending && first ? 'buffering' : 'paused'}
            disabled={pending || !first || !select}
            onClick={() => {
              if (first)
                void select?.({ surahId: first._id, ayahNumber: 1 }, false);
            }}
          />
        </Box>
      )}
      {error && (
        <Box role="status" fontSize="xs">
          {error}
        </Box>
      )}
      {surah && ayah && (
        <RecitationAyahDetails
          surah={surah}
          ayah={ayah}
          text={passage?.content.text}
          onJump={
            passage
              ? () =>
                  jumpToRecitation(direction, tabId, {
                    id: passage._id,
                    uuid: passage.uuid,
                    word: 0,
                    offset: 0,
                  })
              : undefined
          }
        />
      )}
    </Stack>
  );
}
