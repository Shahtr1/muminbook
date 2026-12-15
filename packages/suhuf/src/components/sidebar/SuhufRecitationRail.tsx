import { Box, Stack } from '@chakra-ui/react';
import { PlaybackButton } from '@muminbook/web/ui/PlaybackControls';
import { useQuranRecitation } from '../../hooks/useQuranRecitation';
import { useSuhufPlaybackAppearance } from '../../hooks/useSuhufPlaybackAppearance';
import { useSuhufRecitationPlayer } from '../../SuhufRecitationContext';
import { useSuhufWorkspaceContext } from '../../SuhufWorkspaceContext';
import type { Direction } from '../../types';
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
  const {
    select,
    pending,
    error,
    active,
    ayahUuid: uuid,
  } = useQuranRecitation(tabId);
  const first = surahs.find(({ uuid }) => uuid === 1);
  const hasRecording =
    player?.origin === `${suhuf._id}:${tabId}` && !player?.finished;
  const surah = hasRecording ? player?.surah : undefined;
  const ayah = active?.ayah;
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
            uuid !== undefined
              ? () =>
                  jumpToRecitation(direction, tabId, {
                    id: `recitation-${uuid}`,
                    uuid,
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
