import { useSadaPlayback } from '../hooks/useSadaPlayback';
import {
  LuRepeat,
  LuRepeat1,
  LuShuffle,
  LuVolume2,
  LuVolumeX,
} from '../icons/SadaIcons';
import { repeatLabels, repeats, shuffledQueue } from '../playback';
import type { CSSProperties } from 'react';
import { SadaAction } from './SadaAction';

export function SadaPlaybackModes() {
  const { state, dispatch } = useSadaPlayback();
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
}

export function SadaVolumeControl() {
  const { state, dispatch } = useSadaPlayback();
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
      <input
        aria-label="Volume"
        aria-valuetext={muted ? 'Muted' : `${state.volume}%`}
        type="range"
        min={0}
        max={100}
        value={volume}
        style={{ '--sada-volume-position': `${volume}%` } as CSSProperties}
        onChange={(event) =>
          dispatch({ type: 'volume', value: event.currentTarget.valueAsNumber })
        }
      />
    </div>
  );
}
