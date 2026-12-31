import {
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '../playback/hooks/useSadaPlayback';
import {
  LuRepeat,
  LuRepeat1,
  LuShuffle,
  LuVolume2,
  LuVolumeX,
} from '../icons/SadaIcons';
import { repeatLabels, repeats, shuffledQueue } from '../playback/playback';
import { memo } from 'react';
import { XSlider } from '@muminbook/web/ui/forms/XSlider';
import { SadaAction } from './SadaAction';

export const SadaPlaybackModes = memo(function SadaPlaybackModes() {
  const state = useSadaPlaybackSelector((playback) => ({
    originalQueue: playback.originalQueue,
    repeat: playback.repeat,
    queue: playback.queue,
    index: playback.index,
  }));
  const dispatch = useSadaPlaybackDispatch();
  const shuffled = Boolean(state.originalQueue);
  const RepeatIcon = state.repeat === 'current' ? LuRepeat1 : LuRepeat;

  return (
    <div
      className="sada-playback-modes"
      role="group"
      aria-label="Playback modes"
    >
      <SadaAction
        label={shuffled ? 'Shuffle on' : 'Shuffle off'}
        crossedOut={!shuffled}
        highlighted={shuffled}
        aria-pressed={shuffled}
        disabled={state.queue.length < 2}
        onClick={() =>
          dispatch({
            type: 'shuffle',
            queue: shuffled
              ? undefined
              : shuffledQueue(state.queue, state.index),
          })
        }
      >
        <LuShuffle />
      </SadaAction>
      <SadaAction
        label={repeatLabels[state.repeat]}
        crossedOut={state.repeat === 'off'}
        highlighted={state.repeat !== 'off'}
        onClick={() =>
          dispatch({
            type: 'repeat',
            value:
              repeats[(repeats.indexOf(state.repeat) + 1) % repeats.length],
          })
        }
      >
        <RepeatIcon />
      </SadaAction>
    </div>
  );
});

export const SadaVolumeControl = memo(function SadaVolumeControl() {
  const state = useSadaPlaybackSelector((playback) => ({
    muted: playback.muted,
    volume: playback.volume,
  }));
  const dispatch = useSadaPlaybackDispatch();
  const muted = state.muted || state.volume === 0;
  const volume = muted ? 0 : state.volume;
  return (
    <div className="sada-volume">
      <SadaAction
        label={muted ? 'Unmute playback' : 'Mute playback'}
        highlighted={muted}
        onClick={() => dispatch({ type: 'toggleMute' })}
      >
        {muted ? <LuVolumeX /> : <LuVolume2 />}
      </SadaAction>
      <XSlider
        className="playback-slider"
        aria-label={['Volume']}
        getAriaValueText={() => (muted ? 'Muted' : `${state.volume}%`)}
        min={0}
        max={100}
        value={[volume]}
        variant="solid"
        onValueChange={({ value }) =>
          dispatch({ type: 'volume', value: value[0] })
        }
      />
    </div>
  );
});
