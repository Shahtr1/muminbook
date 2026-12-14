import { usePlayerPlayback } from '../hooks/usePlayerPlayback';
import {
  LuRepeat,
  LuRepeat1,
  LuShuffle,
  LuVolume2,
  LuVolumeX,
} from '../icons/PlayerIcons';
import { repeatLabels, repeats, shuffledQueue } from '../playback';
import { PlayerAction } from './PlayerAction';

export function PlayerPlaybackModes() {
  const { state, dispatch } = usePlayerPlayback();
  const shuffled = Boolean(state.originalQueue);
  const RepeatIcon = state.repeat === 'current' ? LuRepeat1 : LuRepeat;

  return (
    <div
      className="player-playback-modes"
      role="group"
      aria-label="Playback modes"
    >
      <PlayerAction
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
      </PlayerAction>
      <PlayerAction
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
      </PlayerAction>
    </div>
  );
}

export function PlayerVolumeControl() {
  const { state, dispatch } = usePlayerPlayback();
  const muted = state.muted || state.volume === 0;
  return (
    <div className="player-volume">
      <PlayerAction
        label={muted ? 'Unmute playback' : 'Mute playback'}
        highlighted={muted}
        onClick={() => dispatch({ type: 'toggleMute' })}
      >
        {muted ? <LuVolumeX /> : <LuVolume2 />}
      </PlayerAction>
      <input
        aria-label="Volume"
        aria-valuetext={muted ? 'Muted' : `${state.volume}%`}
        type="range"
        min={0}
        max={100}
        value={muted ? 0 : state.volume}
        onChange={(event) =>
          dispatch({ type: 'volume', value: event.currentTarget.valueAsNumber })
        }
      />
    </div>
  );
}
