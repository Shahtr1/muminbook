import { Dialog } from '@chakra-ui/react';
import { createNameSearch, normalizeSearchText } from '@muminbook/core';
import { XSearch } from '@muminbook/web/ui/XSearch';
import { useMemo, useState, type CSSProperties } from 'react';
import { LuX } from '../../icons/SadaIcons';
import {
  recordingSearchFields,
  recordingSetKey,
  type Recitation,
} from '../../library/catalog';
import {
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '../../playback/hooks/useSadaPlayback';
import { RecitationList } from '../RecitationList';
import { SadaAction } from '../SadaAction';
import { SadaPlaybackModes } from '../SadaPlaybackModes';
import { SadaTrackRow } from '../SadaTrackRow';

export type PlaylistSelection = {
  id: string;
  title: string;
  tracks: readonly Recitation[];
};

export function SadaRecitations({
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
