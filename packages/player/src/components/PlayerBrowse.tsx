import { useState } from 'react';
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
import { LuAudioLines } from '../icons/PlayerIcons';
import { playbackLabels } from '../playback';
import {
  defaultPlayerWorkspace,
  playerBrowseCategories,
  type PlayerWorkspaceConfig,
} from '../playerWorkspace';

export function TrackRow({
  track,
  onSelect,
  status,
}: {
  track: Recitation;
  onSelect: () => void;
  status?: string;
}) {
  return (
    <button
      type="button"
      className="player-track"
      aria-current={status ? 'true' : undefined}
      onClick={onSelect}
    >
      <span className="player-track-number" aria-hidden="true">
        {status ? <LuAudioLines /> : String(track.surah).padStart(3, '0')}
      </span>
      <RecitationDetails track={track} />
      {status && <span className="player-track-status">{status}</span>}
      <span className="player-duration">{formatTime(track.duration)}</span>
    </button>
  );
}

export function PlayerBrowse({
  hidden,
  workspace,
  onWorkspaceChange,
}: {
  hidden: boolean;
  workspace?: PlayerWorkspaceConfig;
  onWorkspaceChange?: (patch: Partial<PlayerWorkspaceConfig>) => void;
}) {
  const { track, state, dispatch } = usePlayerPlayback();
  const [sample, setSample] = useState(defaultPlayerWorkspace);
  const { category, reciter, search: query } = workspace ?? sample;
  const updateWorkspace = (patch: Partial<PlayerWorkspaceConfig>) =>
    onWorkspaceChange
      ? onWorkspaceChange(patch)
      : setSample((current) => ({ ...current, ...patch }));
  const search = query.trim().toLowerCase();
  const matches = (value: string) => value.toLowerCase().includes(search);
  const listed = recitations.filter(
    (item) =>
      (!reciter || category !== 'Reciters' || item.reciter === reciter) &&
      matches(`${item.surah} ${item.title} ${item.arabic} ${item.reciter}`)
  );
  const visiblePlaylists = playlists.filter((list) => matches(list.title));
  const visibleReciters = reciters.filter(matches);
  const showReciters = category === 'Reciters' && !reciter;
  const count =
    category === 'Playlists'
      ? visiblePlaylists.length
      : showReciters
        ? visibleReciters.length
        : listed.length;

  return (
    <section
      className="player-browse"
      aria-label="Browse recitations"
      hidden={hidden}
    >
      <div className="player-browse-header">
        <h1>Quran recitations</h1>
        <XSearch
          placeholder="Search recitations"
          value={query}
          onChange={(value) => updateWorkspace({ search: value.slice(0, 200) })}
        />
        <div className="player-toggle" role="group" aria-label="Browse by">
          {playerBrowseCategories.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={category === item}
              onClick={() => updateWorkspace({ category: item, reciter: '' })}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      {reciter && category === 'Reciters' && (
        <button
          type="button"
          className="player-reciter-back"
          onClick={() => updateWorkspace({ reciter: '' })}
        >
          All reciters · {reciter}
        </button>
      )}
      <div className="player-library" data-browse-category={category}>
        <header>
          <h2>
            {showReciters
              ? 'Reciters'
              : category === 'Playlists'
                ? 'Playlists'
                : 'Recordings'}
          </h2>
          <span>{count}</span>
        </header>
        {count === 0 && (
          <p className="player-empty">No matching {category.toLowerCase()}.</p>
        )}
        {category === 'Playlists'
          ? visiblePlaylists.map((list) => (
              <button
                key={list.title}
                type="button"
                className="player-playlist"
                onClick={() =>
                  dispatch({ type: 'start', queue: list.tracks, index: 0 })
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
            ))
          : showReciters
            ? visibleReciters.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="player-track"
                  onClick={() => updateWorkspace({ reciter: name, search: '' })}
                >
                  <span className="player-details">
                    <strong>{name}</strong>
                  </span>
                </button>
              ))
            : listed.map((item, index) => (
                <TrackRow
                  key={item.id}
                  track={item}
                  status={
                    track?.id === item.id
                      ? playbackLabels[state.status]
                      : undefined
                  }
                  onSelect={() =>
                    dispatch(
                      item.id === track?.id
                        ? { type: 'toggle' }
                        : { type: 'start', queue: listed, index }
                    )
                  }
                />
              ))}
      </div>
    </section>
  );
}
