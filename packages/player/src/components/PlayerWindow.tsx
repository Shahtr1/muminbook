import { Dialog, Menu, Portal } from '@chakra-ui/react';
import {
  PlaybackButton,
  PlaybackSeek,
  PlaybackTransport,
} from '@muminbook/web/ui/PlaybackControls';
import { useId, useLayoutEffect, useRef } from 'react';
import { formatTime } from '../catalog';
import { usePlayerPalette } from '../hooks/usePlayerPalette';
import { usePlayerPlayback } from '../hooks/usePlayerPlayback';
import {
  LuChevronDown,
  LuEllipsis,
  LuListOrdered,
  LuRepeat,
  LuVolume2,
  LuX,
} from '../icons/PlayerIcons';
import { playbackLabels, repeats } from '../playback';
import type { PlayerWorkspaceConfig } from '../playerWorkspace';
import { playerWindowAppearance } from '../playerIdentity';
import { PlayerBrowse, TrackRow } from './PlayerBrowse';
import { RecitationDetails, RecitationMark } from './RecitationDetails';
import './player.css';

function RepeatControl() {
  const { state, dispatch } = usePlayerPlayback();
  return (
    <label className="player-repeat">
      <LuRepeat aria-hidden="true" />
      <select
        aria-label="Repeat mode"
        value={state.repeat}
        onChange={(event) =>
          dispatch({
            type: 'repeat',
            value: repeats[event.currentTarget.selectedIndex],
          })
        }
      >
        {repeats.map((mode) => (
          <option key={mode} value={mode}>
            Repeat {mode}
          </option>
        ))}
      </select>
    </label>
  );
}

function VolumeControl() {
  const { state, dispatch } = usePlayerPlayback();
  return (
    <label className="player-volume">
      <LuVolume2 aria-hidden="true" />
      <input
        aria-label="Volume"
        aria-valuetext={`${state.volume}%`}
        type="range"
        min={0}
        max={100}
        value={state.volume}
        onChange={(event) =>
          dispatch({ type: 'volume', value: event.currentTarget.valueAsNumber })
        }
      />
    </label>
  );
}

function MoreControls() {
  const { state, dispatch } = usePlayerPlayback();
  return (
    <Menu.Root positioning={{ placement: 'bottom-end' }} variant="plain">
      <Menu.Trigger asChild>
        <button
          type="button"
          className="player-icon-button player-more"
          aria-label="More playback options"
        >
          <LuEllipsis aria-hidden="true" />
        </button>
      </Menu.Trigger>
      <Portal>
        <Menu.Positioner>
          <Menu.Content css={playerWindowAppearance.menu.content}>
            <Menu.RadioItemGroup
              value={state.repeat}
              onValueChange={({ value }) => {
                const repeat = repeats.find((mode) => mode === value);
                if (repeat) dispatch({ type: 'repeat', value: repeat });
              }}
            >
              {repeats.map((mode) => (
                <Menu.RadioItem
                  key={mode}
                  value={mode}
                  css={playerWindowAppearance.menu.item}
                >
                  <Menu.ItemIndicator />
                  Repeat {mode}
                </Menu.RadioItem>
              ))}
            </Menu.RadioItemGroup>
          </Menu.Content>
        </Menu.Positioner>
      </Portal>
    </Menu.Root>
  );
}

export function PlayerWindow({
  nowPlaying,
  queueOpen,
  workspace,
  onWorkspaceChange,
  onViewChange,
  onQueueChange,
}: {
  nowPlaying: boolean;
  queueOpen: boolean;
  workspace?: PlayerWorkspaceConfig;
  onWorkspaceChange?: (patch: Partial<PlayerWorkspaceConfig>) => void;
  onViewChange: (nowPlaying: boolean) => void;
  onQueueChange: (open: boolean) => void;
}) {
  const { state, track, controls, dispatch } = usePlayerPlayback();
  const palette = usePlayerPalette();
  const queueId = useId();
  const queueTrigger = useRef<HTMLButtonElement>(null);
  const browseTrigger = useRef<HTMLButtonElement>(null);
  const nowHeading = useRef<HTMLHeadingElement>(null);
  const viewChanged = useRef(nowPlaying);

  useLayoutEffect(() => {
    if (viewChanged.current === nowPlaying) return;
    viewChanged.current = nowPlaying;
    if (nowPlaying) nowHeading.current?.focus();
    else browseTrigger.current?.focus();
  }, [nowPlaying]);

  return (
    <main
      aria-label="Quran Player"
      className="player-ui player-window"
      style={palette}
    >
      <div className="player-window-layout" data-now-playing={nowPlaying}>
        <div className="player-main">
          <div className="player-viewbar">
            <div
              className="player-toggle player-desktop-views"
              role="group"
              aria-label="Player view"
            >
              <button
                type="button"
                aria-pressed={!nowPlaying}
                onClick={() => onViewChange(false)}
              >
                Browse
              </button>
              <button
                type="button"
                aria-pressed={nowPlaying}
                onClick={() => onViewChange(true)}
              >
                Now Playing
              </button>
            </div>
            <span className="player-demo">Simulated playback</span>
          </div>
          <PlayerBrowse
            hidden={nowPlaying}
            workspace={workspace}
            onWorkspaceChange={onWorkspaceChange}
          />
          <section
            className="player-now"
            aria-label="Now Playing"
            hidden={!nowPlaying}
          >
            <header className="player-now-header">
              <button
                type="button"
                className="player-icon-button player-collapse"
                onClick={() => onViewChange(false)}
              >
                <LuChevronDown aria-hidden="true" /> Browse
              </button>
              <h1 ref={nowHeading} tabIndex={-1}>
                Now Playing
              </h1>
              <MoreControls />
            </header>
            <div className="player-hero">
              <RecitationMark track={track} />
              <RecitationDetails track={track} />
              <span className="player-now-status" role="status">
                {track
                  ? playbackLabels[state.status]
                  : 'Choose a recording in Browse'}
              </span>
              {track && (
                <span className="player-mobile-repeat">
                  Repeat {state.repeat}
                </span>
              )}
            </div>
          </section>
        </div>
        <footer className="player-dock" data-active-track={Boolean(track)}>
          <div className="player-mini">
            <button
              type="button"
              className="player-mini-title"
              ref={browseTrigger}
              aria-label={
                track ? `Open Now Playing, ${track.title}` : 'Open Now Playing'
              }
              onClick={() => onViewChange(true)}
            >
              <RecitationMark track={track} />
              <RecitationDetails track={track} />
            </button>
            <div className="player-mini-play">
              <PlaybackButton
                status={controls.status}
                onClick={controls.toggle}
                disabled={!track}
              />
            </div>
          </div>
          <div className="player-primary-controls">
            {controls.seek && (
              <PlaybackSeek {...controls.seek} formatTime={formatTime} />
            )}
            <PlaybackTransport {...controls} disabled={!track} />
          </div>
          <div className="player-secondary-controls">
            <RepeatControl />
            <VolumeControl />
            <button
              type="button"
              ref={queueTrigger}
              className="player-queue-trigger"
              aria-expanded={queueOpen}
              aria-controls={queueOpen ? queueId : undefined}
              onClick={() => onQueueChange(!queueOpen)}
            >
              <LuListOrdered aria-hidden="true" /> Queue
            </button>
          </div>
        </footer>
      </div>
      <Dialog.Root
        open={queueOpen}
        ids={{ content: queueId }}
        motionPreset="none"
        onOpenChange={({ open }) => onQueueChange(open)}
        finalFocusEl={() => queueTrigger.current}
        unmountOnExit
        lazyMount
      >
        <Portal>
          <Dialog.Backdrop className="player-queue-backdrop" style={palette} />
          <Dialog.Positioner className="player-queue-positioner">
            <Dialog.Content className="player-ui player-queue" style={palette}>
              <header>
                <Dialog.Title>Queue</Dialog.Title>
                <Dialog.CloseTrigger asChild>
                  <button
                    type="button"
                    aria-label="Close queue"
                    className="player-icon-button"
                  >
                    <LuX aria-hidden="true" />
                  </button>
                </Dialog.CloseTrigger>
              </header>
              <RepeatControl />
              <div className="player-queue-list">
                {!track && (
                  <p className="player-empty">
                    Choose a recitation to start a queue.
                  </p>
                )}
                {state.queue.slice(state.index).map((item, offset) => (
                  <TrackRow
                    key={item.id}
                    track={item}
                    status={
                      offset === 0 ? playbackLabels[state.status] : undefined
                    }
                    onSelect={() =>
                      dispatch(
                        offset === 0
                          ? { type: 'toggle' }
                          : { type: 'select', value: state.index + offset }
                      )
                    }
                  />
                ))}
              </div>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </main>
  );
}
