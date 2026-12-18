import { PlaybackTransport } from '@muminbook/web/ui/PlaybackControls';
import type { SystemStyleObject } from '@chakra-ui/react';
import type { ReactNode } from 'react';
import {
  useSadaPalette,
  type SadaPaletteOverrides,
} from '../hooks/useSadaPalette';
import { useSadaPlaybackTransport } from '../hooks/useSadaPlayback';
import { LuArrowUpRight } from '../icons/SadaIcons';
import { SadaAction } from './SadaAction';
import { RecitationDetails, RecitationMark } from './RecitationDetails';
import { SadaPlaybackSeek } from './SadaPlaybackSeek';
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
  transportDisabled = false,
  children,
}: {
  variant: SadaWidgetVariant;
  appearance?: SadaWidgetAppearance;
  onOpenSada?: () => void;
  showIdle?: boolean;
  transportDisabled?: boolean;
  children?: ReactNode;
}) {
  const { track, controls } = useSadaPlaybackTransport();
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
      <PlaybackTransport {...controls} disabled={transportDisabled || !track} />
      <SadaPlaybackSeek
        disabled={transportDisabled}
        orientation={variant === 'rail' ? 'vertical' : 'horizontal'}
      />
      {controls.status === 'failed' && track && (
        <span className="sada-widget-error" role="status">
          Could not play {track.title}.
        </span>
      )}
      {children && <div className="sada-widget-extension">{children}</div>}
    </section>
  );
}
