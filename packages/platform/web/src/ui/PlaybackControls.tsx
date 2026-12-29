import { Tooltip } from './tooltip';
import { useState } from 'react';
import { XSlider } from './forms/XSlider';
import {
  LuLoaderCircle,
  LuPause,
  LuPlay,
  LuRotateCw,
  LuSkipBack,
  LuSkipForward,
} from './icons/PlaybackIcons';
import './playbackControls.css';

type Status = 'paused' | 'playing' | 'buffering' | 'failed';

export function PlaybackButton({
  status,
  onClick,
  disabled,
}: {
  status: Status;
  onClick: () => void;
  disabled?: boolean;
}) {
  const { label, Icon } = {
    paused: { label: 'Play', Icon: LuPlay },
    playing: { label: 'Pause', Icon: LuPause },
    buffering: { label: 'Cancel loading', Icon: LuLoaderCircle },
    failed: { label: 'Retry', Icon: LuRotateCw },
  }[status];

  return (
    <Tooltip content={label}>
      <button
        type="button"
        className="playback-primary"
        aria-label={label}
        data-playback-status={status}
        onClick={onClick}
        disabled={disabled}
      >
        <Icon aria-hidden="true" />
      </button>
    </Tooltip>
  );
}

export interface PlaybackSeekProps {
  disabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
  position: number;
  duration: number;
  onChange: (position: number) => void;
  formatTime: (seconds: number) => string;
}

export function PlaybackSeek({
  disabled,
  orientation = 'horizontal',
  position,
  duration,
  onChange,
  formatTime,
}: PlaybackSeekProps) {
  const [showRemaining, setShowRemaining] = useState(false);
  const elapsed = formatTime(position);
  const total = formatTime(duration);
  const remaining = formatTime(Math.max(0, Math.ceil(duration - position)));
  return (
    <div className="playback-seek">
      <XSlider
        className="playback-slider"
        aria-label={['Playback position']}
        disabled={disabled}
        min={0}
        max={duration}
        value={[Math.min(duration, Math.max(0, Math.round(position)))]}
        orientation={orientation}
        getAriaValueText={() => `${elapsed} of ${total}`}
        onValueChange={({ value }) => onChange(value[0])}
        variant="solid"
      />
      <span className="playback-elapsed">{elapsed}</span>
      <button
        type="button"
        className="playback-duration"
        disabled={disabled}
        aria-label="Show time remaining"
        aria-pressed={showRemaining}
        onClick={() => setShowRemaining((shown) => !shown)}
      >
        {showRemaining ? `-${remaining}` : total}
      </button>
    </div>
  );
}

export interface PlaybackTransportProps {
  status: Status;
  toggle: () => void;
  previous?: () => void;
  next?: () => void;
  disabled?: boolean;
}

export function PlaybackTransport({
  status,
  toggle,
  previous,
  next,
  disabled,
}: PlaybackTransportProps) {
  return (
    <div
      className="playback-transport"
      role="group"
      aria-label="Playback controls"
    >
      <Tooltip content="Previous recitation">
        <button
          type="button"
          aria-label="Previous recitation"
          onClick={previous}
          disabled={disabled || !previous}
        >
          <LuSkipBack aria-hidden="true" />
        </button>
      </Tooltip>
      <PlaybackButton status={status} onClick={toggle} disabled={disabled} />
      <Tooltip content="Next recitation">
        <button
          type="button"
          aria-label="Next recitation"
          onClick={next}
          disabled={disabled || !next}
        >
          <LuSkipForward aria-hidden="true" />
        </button>
      </Tooltip>
    </div>
  );
}
