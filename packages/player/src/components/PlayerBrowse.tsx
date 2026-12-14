import { useRef, useState } from 'react';
import { Spinner } from '@chakra-ui/react';
import { XSearch } from '@muminbook/web/ui/XSearch';
import {
  formatTime,
  playlists,
  recitations,
  reciters,
  type Recitation,
} from '../catalog';
import { usePlayerPlayback } from '../hooks/usePlayerPlayback';
import { RecitationDetails } from './RecitationDetails';
import { LuAudioLines, LuPencil } from '../icons/PlayerIcons';
import { ReciterBackIcon } from '../icons/ReciterBackIcon';
import { playbackFeedback, type PlaybackStatus } from '../playback';
import {
  defaultPlayerWorkspace,
  playerBrowseCategories,
  type PlayerPlaylist,
  type PlayerWorkspace,
  type PlayerWorkspaceConfig,
} from '../playerWorkspace';
import { PlaylistEditor } from './PlaylistEditor';
import { PlayerAction } from './PlayerAction';
import { RecitationList } from './RecitationList';

const recordingsById = new Map(recitations.map((track) => [track.id, track]));

export function TrackRow({
  track,
  onSelect,
  status,
}: {
  track: Recitation;
  onSelect: () => void;
  status?: PlaybackStatus;
}) {
  const buffering = status === 'buffering';
  return (
    <button
      type="button"
      className="player-track"
      aria-current={status ? 'true' : undefined}
      aria-busy={buffering || undefined}
      onClick={onSelect}
    >
      <span className="player-track-number" aria-hidden="true">
        {buffering ? (
          <Spinner
            as="span"
            data-player-track-loading=""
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
        <span className="player-track-status">{playbackFeedback.failed}</span>
      )}
      <span className="player-duration">{formatTime(track.duration)}</span>
    </button>
  );
}

export function PlayerBrowse({
  hidden,
  workspace,
  onWorkspaceChange,
  onSavePlaylist,
}: {
  hidden: boolean;
  workspace?: PlayerWorkspace;
  onWorkspaceChange?: (patch: Partial<PlayerWorkspaceConfig>) => void;
  onSavePlaylist?: (
    playlist: PlayerPlaylist,
    editing: boolean
  ) => Promise<unknown>;
}) {
  const { track, state, dispatch } = usePlayerPlayback();
  const [sample, setSample] = useState(defaultPlayerWorkspace);
  const reciterSearch = useRef('');
  const [editor, setEditor] = useState<{
    trigger: HTMLButtonElement;
    playlist?: PlayerPlaylist;
  }>();
  const { category, reciter, search: query } = workspace ?? sample;
  const updateWorkspace = (patch: Partial<PlayerWorkspaceConfig>) =>
    onWorkspaceChange
      ? onWorkspaceChange(patch)
      : setSample((current) => ({ ...current, ...patch }));
  const search = query.trim().toLowerCase();
  const matches = (value: string) => value.toLowerCase().includes(search);
  const selectedReciter = category === 'Reciters' ? reciter : '';
  const showReciters = category === 'Reciters' && !selectedReciter;
  const showRecordings = category === 'Surahs' || Boolean(selectedReciter);
  const listed = recitations.filter(
    (item) =>
      (!selectedReciter || item.reciter === selectedReciter) &&
      matches(
        `${item.surah} ${item.title} ${item.arabic} ${selectedReciter ? '' : item.reciter}`
      )
  );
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
  const visiblePlaylists = [
    ...personalPlaylists,
    ...playlists.map((list) => ({
      ...list,
      id: list.title,
      playlist: undefined,
    })),
  ].filter((list) => matches(list.title));
  const visibleReciters = reciters.filter(matches);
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
          ? 'Search recordings'
          : showReciters
            ? 'Search reciters'
            : category === 'Playlists'
              ? 'Search playlists'
              : 'Search recitations'
      }
      value={query}
      onChange={(value) => updateWorkspace({ search: value.slice(0, 200) })}
    />
  );

  return (
    <section
      className="player-browse"
      aria-label="Browse recitations"
      hidden={hidden}
    >
      <div className="player-browse-header">
        <h1>Quran recitations</h1>
        {!selectedReciter && searchInput}
        <div className="player-toggle" role="group" aria-label="Browse by">
          {playerBrowseCategories.map((item) => (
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
        className="player-library"
        data-browse-category={category}
        data-recordings={showRecordings || undefined}
      >
        {selectedReciter && (
          <div className="player-reciter-header">
            <div className="player-reciter-heading">
              <PlayerAction
                label="Back to reciters"
                onClick={() =>
                  updateWorkspace({
                    reciter: '',
                    search: reciterSearch.current,
                  })
                }
              >
                <ReciterBackIcon />
              </PlayerAction>
              <h2>{selectedReciter}</h2>
            </div>
            {searchInput}
          </div>
        )}
        <header>
          <h2>{heading}</h2>
          {category === 'Playlists' ? (
            <button
              type="button"
              className="player-playlist-button"
              onClick={(event) => setEditor({ trigger: event.currentTarget })}
            >
              Create playlist
            </button>
          ) : (
            <span>{count}</span>
          )}
        </header>
        {count === 0 ? (
          <p className="player-empty">No matching {heading.toLowerCase()}.</p>
        ) : showRecordings ? (
          <RecitationList
            key={`${category}:${selectedReciter}:${search}`}
            className="player-library-scroll"
            label="Recordings"
            tracks={listed}
            renderTrack={(item, index) => {
              const active = track?.id === item.id;
              return (
                <TrackRow
                  track={item}
                  status={active ? state.status : undefined}
                  onSelect={() =>
                    dispatch(
                      active
                        ? { type: 'toggle' }
                        : { type: 'start', queue: listed, index }
                    )
                  }
                />
              );
            }}
          />
        ) : (
          <div className="player-library-scroll player-library-items player-scroll">
            {category === 'Playlists'
              ? visiblePlaylists.map((list) => (
                  <div className="player-playlist" key={list.id}>
                    <button
                      type="button"
                      className="player-playlist-play"
                      disabled={!list.tracks.length}
                      onClick={() =>
                        dispatch({
                          type: 'start',
                          queue: list.tracks,
                          index: 0,
                        })
                      }
                    >
                      <span className="player-mark" aria-hidden="true">
                        {list.mark}
                      </span>
                      <span className="player-details">
                        <strong>{list.title}</strong>
                        <span>{list.tracks.length} recitations</span>
                      </span>
                    </button>
                    {list.playlist && (
                      <PlayerAction
                        label={`Edit ${list.title}`}
                        onClick={(event) =>
                          setEditor({
                            trigger: event.currentTarget,
                            playlist: list.playlist,
                          })
                        }
                      >
                        <LuPencil />
                      </PlayerAction>
                    )}
                  </div>
                ))
              : visibleReciters.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className="player-track"
                    onClick={() => {
                      reciterSearch.current = query;
                      updateWorkspace({ reciter: name, search: '' });
                    }}
                  >
                    <span className="player-details">
                      <strong>{name}</strong>
                    </span>
                  </button>
                ))}
          </div>
        )}
      </div>
      {editor && (
        <PlaylistEditor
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
            if (query && !matches(playlist.title))
              updateWorkspace({ search: '' });
          }}
        />
      )}
    </section>
  );
}
