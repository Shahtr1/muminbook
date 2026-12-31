import {
  createNameSearch,
  getReciterSearchAliases,
  type QuranRecitationStyle,
} from '@muminbook/core';
import { useMemo, useRef, useState, type Ref } from 'react';
import { SadaBrowseSearch } from './SadaBrowseSearch';
import {
  featuredPlaylists,
  recordingSearchFields,
  recordingSetKey,
  reciterStyle,
  type Recitation,
} from '../library/catalog';
import {
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '../playback/hooks/useSadaPlayback';
import { LuPencil } from '../icons/SadaIcons';
import { ReciterBackIcon } from '../icons/ReciterBackIcon';
import {
  defaultSadaWorkspace,
  type SadaPlaylist,
  type SadaWorkspace,
  type SadaWorkspaceConfig,
} from '../sadaWorkspace';
import { PlaylistEditor } from './PlaylistEditor';
import { SadaAction } from './SadaAction';
import { RecitationList } from './RecitationList';
import { SadaLibrary } from './SadaLibrary';
import type { SadaDownloads } from '../library/downloads';
import { DownloadAction, recordingDownloadGroup } from './SadaDownloads';
import { SadaBrowseTabs, SadaReciterStyles } from './SadaBrowseTabs';

import { SadaTrackRow } from './SadaTrackRow';

export function SadaBrowse({
  hidden,
  catalog = [],
  workspace,
  onWorkspaceChange,
  onSavePlaylist,
  onOpenPlaylist,
  downloads,
  onOpenDownloads,
  downloadToggleRef,
}: {
  hidden: boolean;
  catalog?: readonly Recitation[];
  workspace?: SadaWorkspace;
  downloads?: SadaDownloads;
  onOpenDownloads?: (category: SadaWorkspaceConfig['category']) => void;
  downloadToggleRef?: Ref<HTMLButtonElement>;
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
  const [style, setStyle] = useState<QuranRecitationStyle>('Murattal');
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
    () => new Map(catalog.map((track) => [recordingSetKey(track), track])),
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
  const visibleReciters = search.filter(
    [...recitersById].filter(([, track]) => reciterStyle(track) === style),
    ([, track]) => [track.reciter, ...getReciterSearchAliases(track.reciter)]
  );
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
    <SadaBrowseSearch
      category={category}
      insideGroup={Boolean(selectedReciter)}
      value={query}
      onChange={(value) => updateWorkspace({ search: value })}
    />
  );

  return (
    <section
      className="sada-browse"
      aria-label="Browse recitations"
      hidden={hidden}
    >
      <div className="sada-browse-header">
        {!downloads && <h1>Quran recitations</h1>}
        {!selectedReciter && searchInput}
        <SadaBrowseTabs
          category={category}
          onToggleDownloads={
            onOpenDownloads && (() => onOpenDownloads(category))
          }
          toggleRef={downloadToggleRef}
          onChange={(item) =>
            updateWorkspace({
              category: item,
              reciter: '',
              ...(selectedReciter && {
                search: item === 'Reciters' ? reciterSearch.current : '',
              }),
            })
          }
        />
      </div>
      <SadaLibrary category={category} hasItems={count > 0}>
        {selectedReciter && (
          <div className="sada-reciter-header">
            <div className="sada-reciter-heading">
              <SadaAction
                label="Back to reciters"
                onClick={() => {
                  setStyle(
                    reciterStyle(recitersById.get(selectedReciter)) ?? style
                  );
                  updateWorkspace({
                    reciter: '',
                    search: reciterSearch.current,
                  });
                }}
              >
                <ReciterBackIcon />
              </SadaAction>
              <h2>{recitersById.get(selectedReciter)?.reciter}</h2>
            </div>
            {searchInput}
          </div>
        )}
        <header>
          {showReciters ? (
            <SadaReciterStyles
              value={style}
              onChange={setStyle}
              count={count}
            />
          ) : (
            <>
              <h2>{heading}</h2>
              {category === 'Playlists' ? (
                <button
                  type="button"
                  className="sada-playlist-button"
                  onClick={(event) =>
                    setEditor({ trigger: event.currentTarget })
                  }
                >
                  Create playlist
                </button>
              ) : (
                <span>{count}</span>
              )}
            </>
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
              const row = (
                <SadaTrackRow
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
              return downloads ? (
                <div className="sada-download-row">
                  {row}
                  <DownloadAction
                    group={recordingDownloadGroup(item)}
                    downloads={downloads}
                  />
                </div>
              ) : (
                row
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
                    <DownloadAction
                      group={{
                        id: `playlist:${list.id}`,
                        title: list.title,
                        tracks: list.tracks,
                      }}
                      downloads={downloads}
                    />
                  </div>
                ))
              : visibleReciters.map(([id, { reciter: name }]) => {
                  const row = (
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
                  );
                  return downloads ? (
                    <div className="sada-download-row" key={id}>
                      {row}
                      <DownloadAction
                        group={{
                          id: `reciter:${id}`,
                          title: name,
                          tracks: catalog.filter(
                            (item) => recordingSetKey(item) === id
                          ),
                        }}
                        downloads={downloads}
                      />
                    </div>
                  ) : (
                    row
                  );
                })}
          </div>
        )}
      </SadaLibrary>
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
