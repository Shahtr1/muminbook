import { Dialog, Portal } from '@chakra-ui/react';
import {
  PlaybackButton,
  PlaybackSeek,
  PlaybackTransport,
} from '@muminbook/web/ui/PlaybackControls';
import { useId, useLayoutEffect, useRef } from 'react';
import { formatTime } from '../catalog';
import { usePlayerPalette } from '../hooks/usePlayerPalette';
import { usePlayerPlayback } from '../hooks/usePlayerPlayback';
import { LuChevronDown, LuListOrdered, LuX } from '../icons/PlayerIcons';
import { playbackFeedback } from '../playback';
import type {
  PlayerPlaylist,
  PlayerWorkspace,
  PlayerWorkspaceConfig,
} from '../playerWorkspace';
import { PlayerAction } from './PlayerAction';
import { PlayerBrowse, TrackRow } from './PlayerBrowse';
import { RecitationList } from './RecitationList';
import {
  PlayerPlaybackModes,
  PlayerVolumeControl,
} from './PlayerPlaybackModes';
import { RecitationDetails, RecitationMark } from './RecitationDetails';
import './player.css';

export function PlayerWindow({
  nowPlaying,
  queueOpen,
  workspace,
  onWorkspaceChange,
  onSavePlaylist,
  onViewChange,
  onQueueChange,
}: {
  nowPlaying: boolean;
  queueOpen: boolean;
  workspace?: PlayerWorkspace;
  onWorkspaceChange?: (patch: Partial<PlayerWorkspaceConfig>) => void;
  onSavePlaylist?: (
    playlist: PlayerPlaylist,
    editing: boolean
  ) => Promise<unknown>;
  onViewChange: (nowPlaying: boolean) => void;
  onQueueChange: (open: boolean) => void;
}) {
  const { state, track, controls, dispatch } = usePlayerPlayback();
  const feedback = track
    ? playbackFeedback[state.status]
    : 'Choose a recording in Browse';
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
              className="player-toggle"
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
          </div>
          <PlayerBrowse
            hidden={nowPlaying}
            workspace={workspace}
            onWorkspaceChange={onWorkspaceChange}
            onSavePlaylist={onSavePlaylist}
          />
          <section
            className="player-now player-scroll"
            aria-label="Now Playing"
            hidden={!nowPlaying}
          >
            <header className="player-now-header">
              <PlayerAction
                label="Browse"
                className="player-collapse"
                onClick={() => onViewChange(false)}
              >
                <LuChevronDown />
              </PlayerAction>
              <h1 ref={nowHeading} tabIndex={-1}>
                Now Playing
              </h1>
            </header>
            <div className="player-hero">
              <RecitationMark track={track} />
              <RecitationDetails track={track} />
              {feedback && (
                <span className="player-now-status" role="status">
                  {feedback}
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
            <PlayerPlaybackModes />
            <PlayerVolumeControl />
            <PlayerAction
              ref={queueTrigger}
              label="Up next"
              highlighted={queueOpen}
              aria-expanded={queueOpen}
              aria-controls={queueOpen ? queueId : undefined}
              onClick={() => onQueueChange(!queueOpen)}
            >
              <LuListOrdered />
            </PlayerAction>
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
                <Dialog.Title srOnly>Queue</Dialog.Title>
                <PlayerPlaybackModes />
                <Dialog.CloseTrigger asChild>
                  <PlayerAction label="Close queue">
                    <LuX />
                  </PlayerAction>
                </Dialog.CloseTrigger>
              </header>
              {track ? (
                <RecitationList
                  key={track.id}
                  className="player-queue-list"
                  label="Upcoming recitations"
                  tracks={state.queue.slice(state.index)}
                  renderTrack={(item, offset) => (
                    <TrackRow
                      track={item}
                      active={offset === 0}
                      status={
                        offset === 0
                          ? playbackFeedback[state.status]
                          : undefined
                      }
                      onSelect={() =>
                        dispatch(
                          offset === 0
                            ? { type: 'toggle' }
                            : { type: 'select', value: state.index + offset }
                        )
                      }
                    />
                  )}
                />
              ) : (
                <p className="player-empty">Choose a recitation in Browse.</p>
              )}
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </main>
  );
}
