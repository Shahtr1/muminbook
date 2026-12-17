import { Dialog, Portal } from '@chakra-ui/react';
import {
  PlaybackButton,
  PlaybackSeek,
  PlaybackTransport,
} from '@muminbook/web/ui/PlaybackControls';
import { XSearch } from '@muminbook/web/ui/XSearch';
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
  type ReactNode,
} from 'react';
import { formatTime, type Recitation } from '../catalog';
import { useSadaPalette } from '../hooks/useSadaPalette';
import {
  useSadaPlayback,
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '../hooks/useSadaPlayback';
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
import { SadaNowPlayingAyat } from './SadaNowPlayingAyat';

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
  const palette = useSadaPalette();
  const queueId = useId();
  const queueTrigger = useRef<HTMLButtonElement>(null);
  const browseTrigger = useRef<HTMLButtonElement>(null);
  const nowPanel = useRef<HTMLElement>(null);
  const viewChanged = useRef(nowPlaying);

  useLayoutEffect(() => {
    if (viewChanged.current === nowPlaying) return;
    viewChanged.current = nowPlaying;
    if (nowPlaying) nowPanel.current?.focus({ preventScroll: true });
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
            ref={nowPanel}
            tabIndex={-1}
            hidden={!nowPlaying}
          >
            <header className="sada-now-header">
              <SadaAction label="Browse" onClick={() => onViewChange(false)}>
                <LuChevronDown />
              </SadaAction>
            </header>
            {nowPlaying && <SadaNowPlayingHero />}
          </section>
        </div>
        <SadaDock
          queueOpen={queueOpen}
          onQueueChange={onQueueChange}
          onViewChange={onViewChange}
          browseTrigger={browseTrigger}
          queueTrigger={queueTrigger}
        />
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
            <SadaQueueDialog palette={palette}>
              <SadaQueue />
            </SadaQueueDialog>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </main>
  );
}

function SadaNowPlayingHero() {
  const { track, status } = useSadaPlaybackSelector((state) => ({
    track: state.queue[state.index],
    status: state.status,
  }));
  const feedback = track
    ? playbackFeedback[status]
    : 'Choose a recording in Browse';
  if (track?.recordingSetId && status !== 'failed') {
    return (
      <div className="sada-now-text">
        <div className="sada-now-recording">
          <RecitationDetails track={track} />
          {feedback && (
            <span className="sada-now-status" role="status">
              {feedback}
            </span>
          )}
        </div>
        <SadaNowPlayingAyat
          key={track.id}
          recordingSetId={track.recordingSetId}
          surah={track.surah}
        />
      </div>
    );
  }
  return (
    <div className="sada-hero">
      <RecitationMark track={track} />
      <RecitationDetails track={track} />
      {feedback && (
        <span className="sada-now-status" role="status">
          {feedback}
        </span>
      )}
    </div>
  );
}

function SadaDock({
  queueOpen,
  onQueueChange,
  onViewChange,
  browseTrigger,
  queueTrigger,
}: {
  queueOpen: boolean;
  onQueueChange: (open: boolean) => void;
  onViewChange: (nowPlaying: boolean) => void;
  browseTrigger: RefObject<HTMLButtonElement | null>;
  queueTrigger: RefObject<HTMLButtonElement | null>;
}) {
  const { track, controls } = useSadaPlayback();
  const progress = controls.seek
    ? Math.min(100, (controls.seek.position / controls.seek.duration) * 100)
    : 0;
  return (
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
            onClick={() => onQueueChange(!queueOpen)}
          >
            <LuListOrdered />
          </SadaAction>
        </div>
      </div>
    </footer>
  );
}

function SadaQueueDialog({
  palette,
  children,
}: {
  palette: CSSProperties;
  children: ReactNode;
}) {
  const hasTrack = useSadaPlaybackSelector((state) =>
    Boolean(state.queue[state.index])
  );
  return (
    <Dialog.Content
      className="sada-ui sada-queue"
      data-has-queue={hasTrack ? '' : undefined}
      style={palette}
    >
      {children}
    </Dialog.Content>
  );
}

function SadaQueue() {
  const { queue, currentIndex, mediaDuration, status } =
    useSadaPlaybackSelector((playback) => ({
      queue: playback.queue,
      currentIndex: playback.index,
      mediaDuration: playback.mediaDuration,
      status: playback.status,
    }));
  const track = queue[currentIndex];
  const dispatch = useSadaPlaybackDispatch();
  const [query, setQuery] = useState('');
  const search = query.trim().toLowerCase();
  const { upcoming, tracks } = useMemo(() => {
    const chapter = /^[0-9]+$/.test(search) ? Number(search) : undefined;
    const upcoming = queue
      .slice(currentIndex)
      .map((item, offset) => ({ item, index: currentIndex + offset }))
      .filter(({ item }) =>
        chapter === undefined
          ? `${item.title} ${item.arabic} ${item.reciter}`
              .toLowerCase()
              .includes(search)
          : item.surah === chapter
      );
    return { upcoming, tracks: upcoming.map(({ item }) => item) };
  }, [queue, currentIndex, search]);

  return (
    <>
      <header>
        <Dialog.Title srOnly>Queue</Dialog.Title>
        <SadaPlaybackModes />
        <Dialog.CloseTrigger asChild>
          <SadaAction label="Close queue">
            <LuX />
          </SadaAction>
        </Dialog.CloseTrigger>
      </header>
      {track && (
        <div className="sada-queue-search">
          <XSearch
            placeholder="Search queue"
            value={query}
            onChange={setQuery}
          />
        </div>
      )}
      {track && upcoming.length > 0 ? (
        <RecitationList
          key={`${track.id}:${search}`}
          className="sada-queue-list"
          label="Upcoming recitations"
          tracks={tracks}
          renderTrack={(item, offset) => {
            const { index } = upcoming[offset];
            const current = index === currentIndex;
            return (
              <TrackRow
                track={item}
                duration={current ? mediaDuration : undefined}
                status={current ? status : undefined}
                onSelect={() =>
                  dispatch(
                    current
                      ? { type: 'toggle' }
                      : { type: 'select', value: index }
                  )
                }
              />
            );
          }}
        />
      ) : (
        <p className="sada-empty" role={track ? 'status' : undefined}>
          {track
            ? 'No matching recitations.'
            : 'Choose a recitation in Browse.'}
        </p>
      )}
    </>
  );
}
