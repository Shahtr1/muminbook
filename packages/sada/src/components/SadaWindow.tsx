import { Dialog, Portal } from '@chakra-ui/react';
import {
  PlaybackButton,
  PlaybackSeek,
  PlaybackTransport,
} from '@muminbook/web/ui/PlaybackControls';
import { useId, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { formatTime, type Recitation } from '../catalog';
import { useSadaPalette } from '../hooks/useSadaPalette';
import { useSadaPlayback } from '../hooks/useSadaPlayback';
import { LuChevronDown, LuListOrdered, LuX } from '../icons/SadaIcons';
import { playbackFeedback } from '../playback';
import type {
  SadaPlaylist,
  SadaWorkspace,
  SadaWorkspaceConfig,
} from '../sadaWorkspace';
import { SadaAction } from './SadaAction';
import { SadaBrowse, TrackRow } from './SadaBrowse';
import { RecitationList } from './RecitationList';
import { SadaPlaybackModes, SadaVolumeControl } from './SadaPlaybackModes';
import { RecitationDetails, RecitationMark } from './RecitationDetails';
import './sada.css';
import { sadaName } from '../sadaName';

export function SadaWindow({
  nowPlaying,
  queueOpen,
  catalog,
  workspace,
  onWorkspaceChange,
  onSavePlaylist,
  onViewChange,
  onQueueChange,
}: {
  nowPlaying: boolean;
  queueOpen: boolean;
  catalog?: readonly Recitation[];
  workspace?: SadaWorkspace;
  onWorkspaceChange?: (patch: Partial<SadaWorkspaceConfig>) => void;
  onSavePlaylist?: (
    playlist: SadaPlaylist,
    editing: boolean
  ) => Promise<unknown>;
  onViewChange: (nowPlaying: boolean) => void;
  onQueueChange: (open: boolean) => void;
}) {
  const { state, track, controls, dispatch } = useSadaPlayback();
  const feedback = track
    ? playbackFeedback[state.status]
    : 'Choose a recording in Browse';
  const palette = useSadaPalette();
  const queueId = useId();
  const queueTrigger = useRef<HTMLButtonElement>(null);
  const browseTrigger = useRef<HTMLButtonElement>(null);
  const nowHeading = useRef<HTMLHeadingElement>(null);
  const viewChanged = useRef(nowPlaying);
  const progress = controls.seek
    ? Math.min(100, (controls.seek.position / controls.seek.duration) * 100)
    : 0;

  useLayoutEffect(() => {
    if (viewChanged.current === nowPlaying) return;
    viewChanged.current = nowPlaying;
    if (nowPlaying) nowHeading.current?.focus();
    else browseTrigger.current?.focus();
  }, [nowPlaying]);

  return (
    <main aria-label={sadaName} className="sada-ui sada-window" style={palette}>
      <div className="sada-window-layout" data-now-playing={nowPlaying}>
        <div className="sada-main">
          <div className="sada-viewbar">
            <div
              className="sada-toggle"
              role="group"
              aria-label={`${sadaName} view`}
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
          <SadaBrowse
            hidden={nowPlaying}
            catalog={catalog}
            workspace={workspace}
            onWorkspaceChange={onWorkspaceChange}
            onSavePlaylist={onSavePlaylist}
          />
          <section
            className="sada-now sada-scroll"
            aria-label="Now Playing"
            hidden={!nowPlaying}
          >
            <header className="sada-now-header">
              <SadaAction
                label="Browse"
                className="sada-collapse"
                onClick={() => onViewChange(false)}
              >
                <LuChevronDown />
              </SadaAction>
              <h1 ref={nowHeading} tabIndex={-1}>
                Now Playing
              </h1>
            </header>
            <div className="sada-hero">
              <RecitationMark track={track} />
              <RecitationDetails track={track} />
              {feedback && (
                <span className="sada-now-status" role="status">
                  {feedback}
                </span>
              )}
            </div>
          </section>
        </div>
        <footer
          className="sada-dock"
          data-active-track={Boolean(track)}
          data-seekable={Boolean(controls.seek)}
          style={{ '--sada-position': `${progress}%` } as CSSProperties}
        >
          <div className="sada-mini">
            <button
              type="button"
              className="sada-mini-title"
              ref={browseTrigger}
              aria-label={
                track ? `Open Now Playing, ${track.title}` : 'Open Now Playing'
              }
              onClick={() => onViewChange(true)}
            >
              <RecitationMark track={track} />
              <RecitationDetails track={track} />
            </button>
            <div className="sada-mini-play">
              <PlaybackButton
                status={controls.status}
                onClick={controls.toggle}
                disabled={!track}
              />
            </div>
          </div>
          <div className="sada-primary-controls">
            {controls.seek && (
              <PlaybackSeek {...controls.seek} formatTime={formatTime} />
            )}
            <PlaybackTransport {...controls} disabled={!track} />
          </div>
          <div className="sada-secondary-controls">
            <SadaPlaybackModes />
            <div className="sada-dock-output">
              <SadaVolumeControl />
              <SadaAction
                ref={queueTrigger}
                label="Up next"
                highlighted={queueOpen}
                aria-expanded={queueOpen}
                aria-controls={queueOpen ? queueId : undefined}
                onClick={() => onQueueChange(!queueOpen)}
              >
                <LuListOrdered />
              </SadaAction>
            </div>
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
          <Dialog.Backdrop className="sada-queue-backdrop" style={palette} />
          <Dialog.Positioner className="sada-queue-positioner">
            <Dialog.Content className="sada-ui sada-queue" style={palette}>
              <header>
                <Dialog.Title srOnly>Queue</Dialog.Title>
                <SadaPlaybackModes />
                <Dialog.CloseTrigger asChild>
                  <SadaAction label="Close queue">
                    <LuX />
                  </SadaAction>
                </Dialog.CloseTrigger>
              </header>
              {track ? (
                <RecitationList
                  key={track.id}
                  className="sada-queue-list"
                  label="Upcoming recitations"
                  tracks={state.queue.slice(state.index)}
                  renderTrack={(item, offset) => (
                    <TrackRow
                      track={item}
                      duration={offset === 0 ? state.mediaDuration : undefined}
                      status={offset === 0 ? state.status : undefined}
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
                <p className="sada-empty">Choose a recitation in Browse.</p>
              )}
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </main>
  );
}
