import {
  PlaybackSeek,
  PlaybackTransport,
} from '@muminbook/web/ui/PlaybackControls';
import { formatTime } from '../catalog';
import { useSadaPalette } from '../hooks/useSadaPalette';
import { useSadaPlayback } from '../hooks/useSadaPlayback';
import { LuArrowUpRight } from '../icons/SadaIcons';
import { SadaAction } from './SadaAction';
import { RecitationDetails, RecitationMark } from './RecitationDetails';
import './sada.css';
import { sadaName } from '../sadaName';

export type SadaWidgetVariant = 'vertical' | 'horizontal' | 'card' | 'rail';

export function SadaWidget({
  variant,
  onOpenSada,
}: {
  variant: SadaWidgetVariant;
  onOpenSada: () => void;
}) {
  const { track, controls } = useSadaPlayback();
  const palette = useSadaPalette();
  if (!track) return null;

  return (
    <section
      aria-label={`${variant} playback widget`}
      className="sada-ui sada-widget"
      data-sada-widget={variant}
      style={palette}
    >
      <div className="sada-widget-heading">
        {(variant === 'horizontal' || variant === 'card') && (
          <RecitationMark track={track} />
        )}
        <RecitationDetails track={track} />
        <SadaAction label={`Open ${sadaName}`} onClick={onOpenSada}>
          <LuArrowUpRight />
        </SadaAction>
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
