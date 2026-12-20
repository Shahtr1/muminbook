import { createNameSearch, getReciterSearchAliases } from '@muminbook/core';
import { useMemo, useRef, useState } from 'react';
import { Spinner } from '@chakra-ui/react';
import { XSearch } from '@muminbook/web/ui/XSearch';
import {
  formatTime,
  featuredPlaylists,
  recordingSearchFields,
  recordingSetKey,
  type Recitation,
} from '../catalog';
import {
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '../hooks/useSadaPlayback';
import { RecitationDetails } from './RecitationDetails';
import { LuAudioLines, LuPencil } from '../icons/SadaIcons';
import { ReciterBackIcon } from '../icons/ReciterBackIcon';
import { playbackFeedback, type PlaybackStatus } from '../playback';
import {
  defaultSadaWorkspace,
  sadaBrowseCategories,
  type SadaPlaylist,
  type SadaWorkspace,
  type SadaWorkspaceConfig,
} from '../sadaWorkspace';
import { PlaylistEditor } from './PlaylistEditor';
import { SadaAction } from './SadaAction';
import { RecitationList } from './RecitationList';

export function TrackRow({
  track,
  onSelect,
  status,
  duration = track.duration,
}: {
  track: Recitation;
  onSelect: () => void;
  status?: PlaybackStatus;
  duration?: number;
}) {
  const buffering = status === 'buffering';
  return (
    <button
      type="button"
      className="sada-track"
      aria-current={status ? 'true' : undefined}
      aria-busy={buffering || undefined}
      onClick={onSelect}
    >
      <span className="sada-track-number" aria-hidden="true">
        {buffering ? (
          <Spinner
            as="span"
            data-sada-track-loading=""
            boxSize="18px"
            borderWidth="2px"
            color="currentColor"
            _motionReduce={{ animation: 'none' }}
          />
        ) : status ? (
          <LuAudioLines />
        ) : (
          String(track.surah).padStart(3, '0')
        )}
      </span>
      <RecitationDetails track={track} />
      {status === 'failed' && (
        <span className="sada-track-status">{playbackFeedback.failed}</span>
      )}
      {duration > 0 && (
        <span className="sada-duration">{formatTime(duration)}</span>
      )}
    </button>
  );
}

export function SadaBrowse({
  hidden,
  catalog = [],
  workspace,
  onWorkspaceChange,
  onSavePlaylist,
  onOpenPlaylist,
}: {
  hidden: boolean;
  catalog?: readonly Recitation[];
  workspace?: SadaWorkspace;
  onWorkspaceChange?: (patch: Partial<SadaWorkspaceConfig>) => void;
  onOpenPlaylist: (
    playlist: { id: string; title: string; tracks: readonly Recitation[] },
    trigger: HTMLButtonElement
  ) => void;
  onSavePlaylist?: (
    playlist: SadaPlaylist,
    editing: boolean
  ) => Promise<unknown>;
}) {
  const { track, queueReciter, status, mediaDuration } =
    useSadaPlaybackSelector((state) => ({
      track: state.queue[state.index],
      queueReciter: state.queueReciter,
      status: state.status,
      mediaDuration: state.mediaDuration,
    }));
  const dispatch = useSadaPlaybackDispatch();
  const recordingsById = useMemo(
    () => new Map(catalog.map((track) => [track.id, track])),
    [catalog]
  );
  const [sample, setSample] = useState(defaultSadaWorkspace);
  const reciterSearch = useRef('');
  const [editor, setEditor] = useState<{
    trigger: HTMLButtonElement;
    playlist?: SadaPlaylist;
  }>();
  const { category, reciter, search: query } = workspace ?? sample;
  const updateWorkspace = (patch: Partial<SadaWorkspaceConfig>) =>
    onWorkspaceChange
      ? onWorkspaceChange(patch)
      : setSample((current) => ({ ...current, ...patch }));
  const search = createNameSearch(query);
  const recitersById = useMemo(
    () =>
      new Map(catalog.map((track) => [recordingSetKey(track), track.reciter])),
    [catalog]
  );
  const selectedReciter =
    category === 'Reciters' && recitersById.has(reciter) ? reciter : '';
  const showReciters = category === 'Reciters' && !selectedReciter;
  const showRecordings = category === 'Surahs' || Boolean(selectedReciter);
  const listed = showRecordings
    ? search.filter(
        selectedReciter
          ? catalog.filter((item) => recordingSetKey(item) === selectedReciter)
          : catalog,
        (item) => recordingSearchFields(item, !selectedReciter)
      )
    : [];
  const personalPlaylists = (
    workspace?.playlists ??
    sample.playlists ??
    []
  ).map((list) => ({
    playlist: list,
    id: list.id,
    title: list.title,
    mark: list.title.slice(0, 2).toUpperCase(),
    tracks: list.trackIds.flatMap((id) => {
      const recording = recordingsById.get(id);
      return recording ? [recording] : [];
    }),
  }));
  const visiblePlaylists = search.filter(
    [
      ...personalPlaylists,
      ...featuredPlaylists(catalog).map((list) => ({
        ...list,
        id: list.title,
        playlist: undefined,
      })),
    ],
    (list) => [list.title]
  );
  const visibleReciters = search.filter([...recitersById], ([, name]) => [
    name,
    ...getReciterSearchAliases(name),
  ]);
  const heading = showReciters
    ? 'Reciters'
    : category === 'Playlists'
      ? 'Playlists'
      : 'Recordings';
  const count =
    category === 'Playlists'
      ? visiblePlaylists.length
      : showReciters
        ? visibleReciters.length
        : listed.length;
  const searchInput = (
    <XSearch
      placeholder={
        selectedReciter
          ? 'Search by surah'
          : showReciters
            ? 'Search reciters'
            : category === 'Playlists'
              ? 'Search playlists'
              : 'Search by surah or reciter'
      }
      value={query}
      onChange={(value) => updateWorkspace({ search: value.slice(0, 200) })}
    />
  );

  return (
    <section
      className="sada-browse"
      aria-label="Browse recitations"
      hidden={hidden}
    >
      <div className="sada-browse-header">
        <h1>Quran recitations</h1>
        {!selectedReciter && searchInput}
        <div className="sada-toggle" role="group" aria-label="Browse by">
          {sadaBrowseCategories.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() =>
                updateWorkspace({
                  category: item,
                  reciter: '',
                  ...(selectedReciter && {
                    search: item === 'Reciters' ? reciterSearch.current : '',
                  }),
                })
              }
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <div
        className="sada-library"
        data-browse-category={category}
        data-recordings={showRecordings || undefined}
      >
        {selectedReciter && (
          <div className="sada-reciter-header">
            <div className="sada-reciter-heading">
              <SadaAction
                label="Back to reciters"
                onClick={() =>
                  updateWorkspace({
                    reciter: '',
                    search: reciterSearch.current,
                  })
                }
              >
                <ReciterBackIcon />
              </SadaAction>
              <h2>{recitersById.get(selectedReciter)}</h2>
            </div>
            {searchInput}
          </div>
        )}
        <header>
          <h2>{heading}</h2>
          {category === 'Playlists' ? (
            <button
              type="button"
              className="sada-playlist-button"
              onClick={(event) => setEditor({ trigger: event.currentTarget })}
            >
              Create playlist
            </button>
          ) : (
            <span>{count}</span>
          )}
        </header>
        {count === 0 ? (
          <p className="sada-empty">No matching {heading.toLowerCase()}.</p>
        ) : showRecordings ? (
          <RecitationList
            key={`${category}:${selectedReciter}:${query}`}
            className="sada-library-scroll"
            label="Recordings"
            tracks={listed}
            renderTrack={(item) => {
              const active = track?.id === item.id;
              return (
                <TrackRow
                  track={item}
                  duration={active ? mediaDuration : undefined}
                  status={active ? status : undefined}
                  onSelect={() => {
                    if (active && queueReciter === recordingSetKey(item)) {
                      dispatch({ type: 'toggle' });
                      return;
                    }
                    const queue = catalog.filter(
                      (candidate) =>
                        recordingSetKey(candidate) === recordingSetKey(item)
                    );
                    dispatch({
                      type: 'start',
                      queue,
                      index: queue.indexOf(item),
                      queueReciter: recordingSetKey(item),
                    });
                  }}
                />
              );
            }}
          />
        ) : (
          <div className="sada-library-scroll sada-library-items sada-scroll">
            {category === 'Playlists'
              ? visiblePlaylists.map((list) => (
                  <div className="sada-playlist" key={list.id}>
                    <button
                      type="button"
                      className="sada-playlist-open"
                      disabled={!list.tracks.length}
                      onClick={(event) =>
                        onOpenPlaylist(list, event.currentTarget)
                      }
                    >
                      <span className="sada-mark" aria-hidden="true">
                        {list.mark}
                      </span>
                      <span className="sada-details">
                        <strong>{list.title}</strong>
                        <span>{list.tracks.length} recitations</span>
                      </span>
                    </button>
                    {list.playlist && (
                      <SadaAction
                        label={`Edit ${list.title}`}
                        onClick={(event) =>
                          setEditor({
                            trigger: event.currentTarget,
                            playlist: list.playlist,
                          })
                        }
                      >
                        <LuPencil />
                      </SadaAction>
                    )}
                  </div>
                ))
              : visibleReciters.map(([id, name]) => (
                  <button
                    key={id}
                    type="button"
                    className="sada-track"
                    onClick={() => {
                      reciterSearch.current = query;
                      updateWorkspace({ reciter: id, search: '' });
                    }}
                  >
                    <span className="sada-details">
                      <strong>{name}</strong>
                    </span>
                  </button>
                ))}
          </div>
        )}
      </div>
      {editor && (
        <PlaylistEditor
          catalog={catalog}
          trigger={editor.trigger}
          playlist={editor.playlist}
          onClose={() => setEditor(undefined)}
          onSave={async (playlist) => {
            if (onSavePlaylist)
              await onSavePlaylist(playlist, Boolean(editor.playlist));
            else
              setSample((current) => ({
                ...current,
                playlists: editor.playlist
                  ? current.playlists?.map((item) =>
                      item.id === playlist.id ? playlist : item
                    )
                  : [...(current.playlists ?? []), playlist],
              }));
            if (query && !search.matches(playlist.title))
              updateWorkspace({ search: '' });
          }}
        />
      )}
    </section>
  );
}
