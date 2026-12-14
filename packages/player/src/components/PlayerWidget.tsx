import {
  PlaybackSeek,
  PlaybackTransport,
} from '@muminbook/web/ui/PlaybackControls';
import { formatTime } from '../catalog';
import { usePlayerPalette } from '../hooks/usePlayerPalette';
import { usePlayerPlayback } from '../hooks/usePlayerPlayback';
import { LuArrowUpRight } from '../icons/PlayerIcons';
import { PlayerAction } from './PlayerAction';
import { RecitationDetails, RecitationMark } from './RecitationDetails';
import './player.css';
import { playerName } from '../playerName';

export type PlayerWidgetVariant = 'vertical' | 'horizontal' | 'card';

export function PlayerWidget({
  variant,
  onOpenPlayer,
}: {
  variant: PlayerWidgetVariant;
  onOpenPlayer: () => void;
}) {
  const { track, controls } = usePlayerPlayback();
  const palette = usePlayerPalette();
  if (!track) return null;

  return (
    <section
      aria-label={`${variant} playback widget`}
      className="player-ui player-widget"
      data-player-widget={variant}
      style={palette}
    >
      <div className="player-widget-heading">
        {variant !== 'vertical' && <RecitationMark track={track} />}
        <RecitationDetails track={track} />
        <PlayerAction label={`Open ${playerName}`} onClick={onOpenPlayer}>
          <LuArrowUpRight />
        </PlayerAction>
      </div>
      <PlaybackTransport {...controls} />
      {controls.seek && (
        <PlaybackSeek {...controls.seek} formatTime={formatTime} />
      )}
      {(controls.status === 'buffering' || controls.status === 'failed') && (
        <span role="status">
          {controls.status === 'buffering'
            ? 'Loading recitation…'
            : `Could not play ${track.title}.`}
        </span>
      )}
    </section>
  );
}
