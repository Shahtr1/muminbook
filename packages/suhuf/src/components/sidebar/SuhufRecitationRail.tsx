import { Box, Stack } from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useEffectEvent } from 'react';
import { getReading } from '@muminbook/web/reading/api/reading.service';
import { PlaybackButton } from '@muminbook/web/ui/PlaybackControls';
import { useQuranRecitation } from '../../hooks/useQuranRecitation';
import { useSuhufPlaybackAppearance } from '../../hooks/useSuhufPlaybackAppearance';
import { useSuhufRecitationPlayer } from '../../SuhufRecitationContext';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import type { Direction } from '../../types';
import { recitableQuranSource } from '../../recitationSource';
import { RecitationAyahDetails } from './RecitationAyahDetails';
import { FollowRecitationButton } from './FollowRecitationButton';

export function SuhufRecitationRail({
  tabId,
  direction,
}: {
  tabId: string;
  direction: Direction;
}) {
  const player = useSuhufRecitationPlayer();
  const { className, palette } = useSuhufPlaybackAppearance();
  const {
    suhuf,
    surahs,
    layout,
    updateLayout,
    jumpToRecitation,
    openRecitationForFollowing,
  } = useSuhufWorkspaceContext();
  const {
    select,
    pending,
    error,
    active,
    playing,
    ayahUuid: uuid,
  } = useQuranRecitation(tabId);
  const follow = Boolean(layout.followRecitation);
  const reveal = useEffectEvent(() =>
    openRecitationForFollowing(direction, tabId)
  );
  useEffect(() => {
    if (follow && playing) reveal();
  }, [follow, playing, direction, tabId]);
  const first = surahs.find(({ uuid }) => uuid === 1);
  const hasRecording =
    player?.origin === `${suhuf._id}:${tabId}` && !player?.finished;
  const surah = hasRecording ? player?.surah : undefined;
  const ayah = active?.ayah;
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
          onJump={
            passage
              ? () =>
                  follow && playing
                    ? openRecitationForFollowing(direction, tabId)
                    : jumpToRecitation(direction, tabId, {
                        id: passage._id,
                        uuid: passage.uuid,
                        word: 0,
                        offset: 0,
                      })
              : undefined
          }
        />
      )}
      <FollowRecitationButton
        enabled={follow}
        onToggle={() => updateLayout({ followRecitation: !follow })}
      />
    </Stack>
  );
}
