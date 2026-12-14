import { Box, Stack } from '@chakra-ui/react';
import { WindowAppearanceContext } from '@muminbook/web/ui/theme/WindowAppearanceContext';
import { useState } from 'react';
import { sampleQueue } from '../catalog';
import { PlayerPlaybackProvider } from '../PlayerPlaybackProvider';
import { initialPlayback } from '../playback';
import { playerWindowAppearance } from '../playerIdentity';
import { PlayerWidget } from './PlayerWidget';
import { PlayerWindow } from './PlayerWindow';
import {
  PlayerPlaybackModes,
  PlayerVolumeControl,
} from './PlayerPlaybackModes';
import { usePlayerPalette } from '../hooks/usePlayerPalette';
import { playerName } from '../playerName';

function WindowPreview({
  now,
  onViewChange,
}: {
  now: boolean;
  onViewChange: (view: boolean) => void;
}) {
  const [queue, setQueue] = useState(false);
  return (
    <WindowAppearanceContext.Provider value={playerWindowAppearance}>
      <Box
        h="540px"
        display="flex"
        minW={0}
        overflow="hidden"
        borderRadius="lg"
      >
        <PlayerWindow
          nowPlaying={now}
          queueOpen={queue}
          onViewChange={onViewChange}
          onQueueChange={setQueue}
        />
      </Box>
    </WindowAppearanceContext.Provider>
  );
}

const previewState = { ...initialPlayback, queue: sampleQueue, position: 8 };

export function PlayerPlaybackModesPreview() {
  const palette = usePlayerPalette();
  return (
    <PlayerPlaybackProvider initial={previewState}>
      <Box
        className="player-ui player-widget player-modes-preview"
        style={palette}
      >
        <PlayerPlaybackModes />
        <PlayerVolumeControl />
      </Box>
    </PlayerPlaybackProvider>
  );
}

export function PlayerWindowPreview() {
  const [now, setNow] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <Stack gap="3">
      <label>
        Playback sample{' '}
        <select
          value={failed ? 'failed' : 'ready'}
          onChange={(event) => {
            const nextFailed = event.currentTarget.value === 'failed';
            setFailed(nextFailed);
            setNow(nextFailed);
          }}
        >
          <option value="ready">Ready to play</option>
          <option value="failed">Recitation unavailable</option>
        </select>
      </label>
      <PlayerPlaybackProvider
        key={String(failed)}
        initial={{ ...previewState, status: failed ? 'failed' : 'paused' }}
      >
        <WindowPreview now={now} onViewChange={setNow} />
      </PlayerPlaybackProvider>
    </Stack>
  );
}

export function PlayerWidgetPreview() {
  const [open, setOpen] = useState(false);
  const openNowPlaying = () => setOpen(true);
  return (
    <PlayerPlaybackProvider initial={previewState}>
      <Stack gap="4">
        <Stack
          gap="4"
          role="group"
          aria-label={`${playerName} widget previews`}
        >
          <Box maxW="220px">
            <PlayerWidget variant="vertical" onOpenPlayer={openNowPlaying} />
          </Box>
          <PlayerWidget variant="horizontal" onOpenPlayer={openNowPlaying} />
          <Box maxW="360px">
            <PlayerWidget variant="card" onOpenPlayer={openNowPlaying} />
          </Box>
        </Stack>
        {open && <WindowPreview now={open} onViewChange={setOpen} />}
      </Stack>
    </PlayerPlaybackProvider>
  );
}
