import {
  PlaybackSeek,
  PlaybackTransport,
} from '@muminbook/web/ui/PlaybackControls';
import { formatTime } from '../catalog';
import type { SystemStyleObject } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import {
  useSadaPalette,
  type SadaPaletteOverrides,
} from '../hooks/useSadaPalette';
import { useSadaPlayback } from '../hooks/useSadaPlayback';
import { LuArrowUpRight } from '../icons/SadaIcons';
import { SadaAction } from './SadaAction';
import { RecitationDetails, RecitationMark } from './RecitationDetails';
import './sada.css';
import { sadaName } from '../sadaName';

export type SadaWidgetVariant = 'vertical' | 'horizontal' | 'card' | 'rail';

export interface SadaWidgetAppearance {
  className?: string;
  palette?: SadaPaletteOverrides;
  tooltipStyles?: SystemStyleObject;
}

export function SadaWidget({
  appearance,
  variant,
  onOpenSada,
  showIdle = false,
  children,
}: {
  variant: SadaWidgetVariant;
  appearance?: SadaWidgetAppearance;
  onOpenSada?: () => void;
  showIdle?: boolean;
  children?: ReactNode;
}) {
  const { track, controls } = useSadaPlayback();
  const palette = useSadaPalette(appearance?.palette);
  if (!track && !showIdle) return null;

  return (
    <section
      aria-label={`${variant} playback widget`}
      className={['sada-ui', 'sada-widget', appearance?.className]
        .filter(Boolean)
        .join(' ')}
      data-sada-widget={variant}
      style={palette}
    >
      <div className="sada-widget-heading">
        {(variant === 'horizontal' || variant === 'card') && (
          <RecitationMark track={track} />
        )}
        <RecitationDetails track={track} />
        {onOpenSada && (
          <SadaAction
            label={`Open ${sadaName}`}
            onClick={onOpenSada}
            tooltipStyles={appearance?.tooltipStyles}
          >
            <LuArrowUpRight />
          </SadaAction>
        )}
      </div>
      <PlaybackTransport {...controls} disabled={!track} />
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
      {children && <div className="sada-widget-extension">{children}</div>}
    </section>
  );
}
