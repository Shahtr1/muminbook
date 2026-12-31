import { createNameSearch, normalizeSearchText } from '@muminbook/core';
import { Dialog, Portal } from '@chakra-ui/react';
import { Loader } from '@muminbook/web/ui/Loader';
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
  type ComponentProps,
  type CSSProperties,
  type RefObject,
} from 'react';
import {
  formatTime,
  recordingSearchFields,
  recordingSetKey,
  type Recitation,
} from '../library/catalog';
import { useSadaPalette } from '../hooks/useSadaPalette';
import {
  useSadaPlayback,
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '../playback/hooks/useSadaPlayback';
import { LuChevronDown, LuListOrdered, LuX } from '../icons/SadaIcons';
import { playbackFeedback } from '../playback/playback';
import type {
  SadaPlaylist,
  SadaWorkspace,
  SadaWorkspaceConfig,
} from '../sadaWorkspace';
import { SadaAction } from './SadaAction';
import { SadaBrowse } from './SadaBrowse';
import { SadaTrackRow } from './SadaTrackRow';
import { RecitationList } from './RecitationList';
import { SadaPlaybackModes, SadaVolumeControl } from './SadaPlaybackModes';
import { RecitationDetails, RecitationMark } from './RecitationDetails';
import './sada.css';
import { sadaName } from '../sadaName';
import { SadaNowPlayingAyat } from './SadaNowPlayingAyat';
import type { OfflineSadaText } from '../playback/hooks/useSadaNowPlayingAyah';
import { SadaDownloadLibrary } from './SadaDownloads';
import { SadaOnlineAccess } from './SadaOnlineAccess';
import type { SadaDownloads } from '../library/downloads';

type PlaylistSelection = {
  id: string;
  title: string;
  tracks: readonly Recitation[];
};

export function SadaWindow({
  nowPlaying,
  listOpen,
  catalog = [],
  workspace,
  onWorkspaceChange,
  onSavePlaylist,
  onViewChange,
  onListChange,
  downloads,
  downloadsOnly = false,
  onlineAccess,
  offlineText,
  allowOnlineText,
  offlineEditionKey,
}: {
  nowPlaying: boolean;
  listOpen: boolean;
  catalog?: readonly Recitation[];
  workspace?: SadaWorkspace;
  downloads?: SadaDownloads;
  downloadsOnly?: boolean;
  onlineAccess?: ComponentProps<typeof SadaOnlineAccess>;
  offlineText?: OfflineSadaText;
  allowOnlineText?: boolean;
  offlineEditionKey?: string;
  onWorkspaceChange?: (patch: Partial<SadaWorkspaceConfig>) => void;
  onSavePlaylist?: (
    playlist: SadaPlaylist,
    editing: boolean
  ) => Promise<unknown>;
  onViewChange: (nowPlaying: boolean) => void;
  onListChange: (open: boolean) => void;
}) {
  const palette = useSadaPalette();
  const listId = useId();
  const listTrigger = useRef<HTMLButtonElement>(null);
  const playlistTrigger = useRef<HTMLButtonElement>(null);
  const [playlist, setPlaylist] = useState<PlaylistSelection>();
  const [downloadsSelected, setDownloadsSelected] = useState(false);
  const [downloadCategory, setDownloadCategory] =
    useState<SadaWorkspaceConfig['category']>('Surahs');
  const downloadToggle = useRef<HTMLButtonElement>(null);
  const restoreDownloadToggleFocus = useRef(false);
  const showDownloads = Boolean(
    downloads && (downloadsOnly || downloadsSelected)
  );
  const downloadsLoading = downloadsOnly && downloads?.pending;
  const browseTrigger = useRef<HTMLButtonElement>(null);
  const nowPanel = useRef<HTMLElement>(null);
  const viewChanged = useRef(nowPlaying);

  useLayoutEffect(() => {
    if (!restoreDownloadToggleFocus.current) return;
    restoreDownloadToggleFocus.current = false;
    downloadToggle.current?.focus({ preventScroll: true });
  }, [showDownloads]);

  useLayoutEffect(() => {
    if (viewChanged.current === nowPlaying) return;
    viewChanged.current = nowPlaying;
    if (nowPlaying) nowPanel.current?.focus({ preventScroll: true });
    else browseTrigger.current?.focus();
  }, [nowPlaying]);

  return (
    <main
      aria-label={sadaName}
      className="sada-ui sada-window"
      data-now-playing={nowPlaying}
      data-downloads-only={downloadsOnly || undefined}
      style={palette}
    >
      {onlineAccess && <SadaOnlineAccess {...onlineAccess} />}
      {downloadsLoading ? (
        <Loader role="status" aria-label="Loading Sada" flex={1} minH={0} />
      ) : (
        <div className="sada-window-layout">
          <div className="sada-main">
            {!downloadsOnly && (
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
            )}
            {!nowPlaying && downloads && showDownloads && (
              <SadaDownloadLibrary
                downloads={downloads}
                initialCategory={downloadCategory}
                downloadToggleRef={downloadToggle}
                onShowCatalog={
                  downloadsOnly
                    ? undefined
                    : (category) => {
                        if (workspace && category !== workspace.category)
                          onWorkspaceChange?.({
                            category,
                            reciter: '',
                            search: '',
                          });
                        restoreDownloadToggleFocus.current = true;
                        setDownloadsSelected(false);
                      }
                }
              />
            )}
            {!downloadsOnly && (
              <SadaBrowse
                hidden={nowPlaying || showDownloads}
                downloads={downloads}
                onOpenDownloads={
                  downloads
                    ? (category) => {
                        setDownloadCategory(category);
                        restoreDownloadToggleFocus.current = true;
                        setDownloadsSelected(true);
                      }
                    : undefined
                }
                downloadToggleRef={showDownloads ? undefined : downloadToggle}
                catalog={catalog}
                workspace={workspace}
                onWorkspaceChange={onWorkspaceChange}
                onSavePlaylist={onSavePlaylist}
                onOpenPlaylist={(selection, trigger) => {
                  playlistTrigger.current = trigger;
                  setPlaylist(selection);
                  onListChange(true);
                }}
              />
            )}
            <section
              className="sada-now sada-scroll"
              aria-label="Now Playing"
              ref={nowPanel}
              tabIndex={-1}
              hidden={!nowPlaying}
            >
              <header className="sada-now-header">
                <SadaAction
                  label={downloadsOnly ? 'Downloads' : 'Browse'}
                  onClick={() => onViewChange(false)}
                >
                  <LuChevronDown />
                </SadaAction>
              </header>
              {nowPlaying && (
                <SadaNowPlayingHero
                  downloadsOnly={downloadsOnly}
                  offlineText={offlineText}
                  allowOnlineText={allowOnlineText}
                  offlineEditionKey={offlineEditionKey}
                />
              )}
            </section>
          </div>
          <SadaDock
            listOpen={listOpen}
            onListChange={(open) => {
              if (open) {
                playlistTrigger.current = null;
                setPlaylist(undefined);
              }
              onListChange(open);
            }}
            onViewChange={onViewChange}
            browseTrigger={browseTrigger}
            listTrigger={listTrigger}
          />
        </div>
      )}
      <Dialog.Root
        open={listOpen}
        ids={{ content: listId }}
        motionPreset="none"
        onOpenChange={({ open }) => onListChange(open)}
        finalFocusEl={() => playlistTrigger.current ?? listTrigger.current}
        unmountOnExit
        lazyMount
      >
        <Portal>
          <Dialog.Backdrop className="sada-dialog-backdrop" style={palette} />
          <Dialog.Positioner className="sada-playing-list-positioner">
            <SadaRecitations
              catalog={catalog}
              playlist={playlist}
              palette={palette}
            />
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </main>
  );
}

function SadaNowPlayingHero({
  downloadsOnly,
  offlineText,
  allowOnlineText,
  offlineEditionKey,
}: {
  downloadsOnly: boolean;
  offlineText?: OfflineSadaText;
  allowOnlineText?: boolean;
  offlineEditionKey?: string;
}) {
  const { track, status } = useSadaPlaybackSelector((state) => ({
    track: state.queue[state.index],
    status: state.status,
  }));
  const feedback = track
    ? playbackFeedback[status]
    : 'Choose a recording in Browse';
  if (
    track?.recordingSetId &&
    status !== 'failed' &&
    (!downloadsOnly || offlineText)
  ) {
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
          offlineText={downloadsOnly || track.local ? offlineText : undefined}
          allowOnlineText={allowOnlineText}
          offlineEditionKey={offlineEditionKey}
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
  listOpen,
  onListChange,
  onViewChange,
  browseTrigger,
  listTrigger,
}: {
  listOpen: boolean;
  onListChange: (open: boolean) => void;
  onViewChange: (nowPlaying: boolean) => void;
  browseTrigger: RefObject<HTMLButtonElement | null>;
  listTrigger: RefObject<HTMLButtonElement | null>;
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
            ref={listTrigger}
            label="Recitation list"
            highlighted={listOpen}
            aria-expanded={listOpen}
            onClick={() => onListChange(!listOpen)}
          >
            <LuListOrdered />
          </SadaAction>
        </div>
      </div>
    </footer>
  );
}

function SadaRecitations({
  catalog,
  playlist,
  palette,
}: {
  catalog: readonly Recitation[];
  playlist?: PlaylistSelection;
  palette: CSSProperties;
}) {
  const { queue, originalOrder, currentIndex, mediaDuration, status, origin } =
    useSadaPlaybackSelector((playback) => ({
      queue: playback.queue,
      originalOrder: playback.originalQueue ?? playback.queue,
      currentIndex: playback.index,
      mediaDuration: playback.mediaDuration,
      status: playback.status,
      origin: playback.origin,
    }));
  const dispatch = useSadaPlaybackDispatch();
  const [query, setQuery] = useState('');
  const collection =
    playlist?.tracks ?? (queue.length ? originalOrder : catalog);
  const playlistOrigin = playlist ? `playlist:${playlist.id}` : undefined;
  const playsCollection = playlist
    ? origin === playlistOrigin &&
      originalOrder.length === playlist.tracks.length &&
      originalOrder.every(
        (track, index) => track.id === playlist.tracks[index].id
      )
    : queue.length > 0;
  const positions = useMemo(
    () => new Map(queue.map((item, index) => [item.id, index])),
    [queue]
  );
  const tracks = useMemo(() => {
    const term = normalizeSearchText(query);
    if (/^[0-9]+$/u.test(term)) {
      return collection.filter((item) => item.surah === Number(term));
    }
    return createNameSearch(query).filter(collection, (item) =>
      recordingSearchFields(item)
    );
  }, [collection, query]);

  return (
    <Dialog.Content
      className="sada-ui sada-playing-list"
      data-has-recitations={collection.length ? '' : undefined}
      style={palette}
    >
      <header>
        <Dialog.Title srOnly>Recitation list</Dialog.Title>
        {playlist ? <strong>{playlist.title}</strong> : <SadaPlaybackModes />}
        <Dialog.CloseTrigger asChild>
          <SadaAction label="Close recitation list">
            <LuX />
          </SadaAction>
        </Dialog.CloseTrigger>
      </header>
      {collection.length > 0 && (
        <div className="sada-playing-list-search">
          <XSearch
            placeholder="Search recitations"
            value={query}
            onChange={setQuery}
          />
        </div>
      )}
      {tracks.length > 0 ? (
        <RecitationList
          key={query}
          className="sada-playing-list-list"
          label="Recitations"
          tracks={tracks}
          renderTrack={(item) => {
            const index = playsCollection ? positions.get(item.id) : undefined;
            const current = index === currentIndex;
            return (
              <SadaTrackRow
                track={item}
                duration={current ? mediaDuration : undefined}
                status={current ? status : undefined}
                onSelect={() => {
                  if (index !== undefined) {
                    dispatch(
                      current
                        ? { type: 'toggle' }
                        : { type: 'select', value: index }
                    );
                    return;
                  }
                  const reciter = recordingSetKey(item);
                  const recordings =
                    playlist?.tracks ??
                    catalog.filter(
                      (recording) => recordingSetKey(recording) === reciter
                    );
                  dispatch({
                    type: 'start',
                    queue: recordings,
                    index: recordings.indexOf(item),
                    queueReciter: playlist ? undefined : reciter,
                    origin: playlistOrigin,
                  });
                }}
              />
            );
          }}
        />
      ) : (
        <p className="sada-empty" role="status">
          {collection.length
            ? 'No matching recitations.'
            : 'No recitations available.'}
        </p>
      )}
    </Dialog.Content>
  );
}
