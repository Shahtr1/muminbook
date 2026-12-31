import { Popover, Portal } from '@chakra-ui/react';
import {
  createNameSearch,
  getReciterSearchAliases,
  type QuranRecitationStyle,
} from '@muminbook/core';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useState, type Ref } from 'react';
import {
  recordingSearchFields,
  recordingSetKey,
  reciterStyle,
  type Recitation,
} from '../library/catalog';
import { SadaBrowseSearch } from './SadaBrowseSearch';
import { quranChapters } from '../library/quranChapters';
import { ReciterBackIcon } from '../icons/ReciterBackIcon';
import { RecitationList } from './RecitationList';
import { RecitationDetails } from './RecitationDetails';
import { SadaLibrary } from './SadaLibrary';
import type {
  SadaDownloadEntry,
  SadaDownloadGroup,
  SadaDownloads as Downloads,
} from '../library/downloads';
import {
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
  useUpdatePlaybackSessions,
} from '../playback/hooks/useSadaPlayback';
import { useSadaPalette } from '../hooks/useSadaPalette';
import {
  LuCheck,
  LuClock3,
  LuDownload,
  LuSettings,
  LuTrash2,
  LuX,
} from '../icons/SadaIcons';
import { SadaAction } from './SadaAction';
import { SadaTrackRow } from './SadaTrackRow';
import type { SadaWorkspaceConfig } from '../sadaWorkspace';
import { SadaBrowseTabs, SadaReciterStyles } from './SadaBrowseTabs';

export const recordingDownloadGroup = (
  track: Recitation
): SadaDownloadGroup => ({
  id: `track:${track.id}`,
  title: track.title,
  tracks: [track],
});

export function DownloadAction({
  group,
  downloads,
}: {
  group: SadaDownloadGroup;
  downloads?: Downloads;
}) {
  if (!downloads || !group.tracks.length) return null;
  const { ready, downloading, queued, fraction } = downloads.progress(group);
  const busy = queued || downloading;
  if (!downloads.save && !(busy && downloads.cancel)) return null;
  const saved = downloads.entries.find(({ id }) => id === group.id);
  const linked =
    saved?.tracks.length === group.tracks.length &&
    saved.tracks.every((track, index) => track.id === group.tracks[index]?.id);
  const complete = ready && linked;
  const label = queued
    ? `${group.title} added to queue`
    : downloading
      ? `Downloading ${group.title}`
      : complete
        ? `${group.title} downloaded`
        : saved && !linked
          ? `Update download for ${group.title}`
          : ready
            ? `Keep ${group.title} in Downloads`
            : saved?.failed
              ? `Retry download for ${group.title}`
              : `Download ${group.title}`;
  const action = (
    <SadaAction
      label={label}
      aria-busy={downloading || undefined}
      disabled={busy || complete}
      onClick={() => downloads.save?.(group)}
    >
      {queued ? (
        <LuClock3 />
      ) : downloading ? (
        <svg viewBox="0 0 24 24" className="sada-download-progress">
          <circle cx="12" cy="12" r="9" opacity=".25" />
          <circle
            cx="12"
            cy="12"
            r="9"
            pathLength="1"
            strokeDasharray={`${Math.max(0.08, fraction)} 1`}
          />
        </svg>
      ) : complete ? (
        <LuCheck className="sada-download-check" />
      ) : (
        <LuDownload />
      )}
    </SadaAction>
  );
  return busy && downloads.cancel ? (
    <div className="sada-download-actions">
      {action}
      <SadaAction
        label={`Cancel download for ${group.title}`}
        onClick={() => downloads.cancel?.(group)}
      >
        <LuX />
      </SadaAction>
    </div>
  ) : (
    action
  );
}

export function SadaDownloadLibrary({
  downloads,
  onShowCatalog,
  initialCategory = 'Surahs',
  downloadToggleRef,
}: {
  downloads: Downloads;
  onShowCatalog?: (category: SadaWorkspaceConfig['category']) => void;
  initialCategory?: SadaWorkspaceConfig['category'];
  downloadToggleRef?: Ref<HTMLButtonElement>;
}) {
  const dispatch = useSadaPlaybackDispatch();
  const updatePlayback = useUpdatePlaybackSessions();
  async function remove(group: SadaDownloadGroup) {
    const removed = await downloads.remove(group);
    if (!removed.length) return;
    const ids = new Set(removed);
    updatePlayback(() => ({ type: 'removeRecordings', ids }));
  }
  const playback = useSadaPlaybackSelector((state) => ({
    track: state.queue[state.index],
    duration: state.mediaDuration,
    status: state.status,
  }));
  const [category, setCategory] = useState(initialCategory);
  const [style, setStyle] = useState<QuranRecitationStyle>('Murattal');
  const [selection, setSelection] = useState<string>();
  const [query, setQuery] = useState('');
  const [detailQuery, setDetailQuery] = useState('');
  const entries = downloads.entries
    .map((entry) => ({
      ...entry,
      tracks: entry.tracks.filter(reciterStyle),
      ready: entry.ready.filter(reciterStyle),
    }))
    .filter(({ tracks }) => tracks.length);
  const saved = new Map(
    entries.flatMap(({ ready }) =>
      ready.map((track) => [track.id, track] as const)
    )
  );
  const ready = [...saved.values()].sort(
    (a, b) => a.surah - b.surah || a.reciter.localeCompare(b.reciter)
  );
  const unsavedSurahs = new Map(
    entries
      .filter(
        ({ id, queued, downloading, failed }) =>
          id.startsWith('track:') && (queued || downloading || failed)
      )
      .flatMap((entry) =>
        entry.tracks
          .filter(({ id }) => !saved.has(id))
          .map(({ id }) => [id, entry] as const)
      )
  );
  const owned = new Map(entries.map((entry) => [entry.id, entry]));
  const reciters = new Map<string, SadaDownloadEntry>();
  for (const entry of entries) {
    if (entry.id.startsWith('reciter:'))
      reciters.set(entry.id, { ...entry, ready: [] });
  }
  for (const track of ready) {
    const id = `reciter:${recordingSetKey(track)}`;
    const entry = reciters.get(id);
    const recordings = [...(entry?.ready ?? []), track];
    reciters.set(id, {
      ...entry,
      id,
      title: track.reciter,
      tracks: owned.get(id)?.tracks ?? recordings,
      ready: recordings,
    });
  }

  const groups = (
    category === 'Reciters'
      ? [...reciters.values()]
      : entries.filter(({ id }) => id.startsWith('playlist:'))
  ).filter(
    (group) =>
      group.ready.length ||
      group.downloading ||
      group.queued ||
      group.failed ||
      downloads.save
  );
  const selected =
    category === 'Surahs'
      ? undefined
      : groups.find(({ id }) => id === selection);
  const recordings = category === 'Surahs' ? ready : selected?.ready;
  const listedTracks =
    category === 'Surahs'
      ? [
          ...ready,
          ...Array.from(unsavedSurahs.values(), ({ tracks }) => tracks[0]),
        ]
      : selected?.tracks.map((track) => saved.get(track.id) ?? track);
  const visibleRecordings =
    listedTracks &&
    createNameSearch(selected ? detailQuery : query).filter(
      listedTracks,
      (track) =>
        recordingSearchFields(
          track,
          selected?.id.startsWith('reciter:') !== true
        )
    );
  const styledGroups =
    category === 'Reciters'
      ? groups.filter(({ tracks }) => reciterStyle(tracks[0]) === style)
      : groups;
  const visibleGroups = createNameSearch(query).filter(
    styledGroups,
    ({ title }) =>
      category === 'Reciters'
        ? [title, ...getReciterSearchAliases(title)]
        : [title]
  );
  const positions = new Map(recordings?.map(({ id }, index) => [id, index]));
  const displayName = category.toLowerCase();
  const selectedFailureCount = Object.keys(selected?.failures ?? {}).length;
  function isComplete(group: SadaDownloadEntry) {
    return group.id.startsWith('reciter:')
      ? quranChapters.every(([surah]) =>
          group.ready.some((track) => track.surah === surah)
        )
      : downloads.progress(group).ready;
  }

  return (
    <section className="sada-browse" aria-label="Saved recitations">
      <div className="sada-browse-header">
        {!selected && (
          <SadaBrowseSearch
            category={category}
            value={query}
            onChange={setQuery}
          />
        )}
        <SadaBrowseTabs
          category={category}
          downloadsOnly
          onToggleDownloads={onShowCatalog && (() => onShowCatalog(category))}
          toggleRef={downloadToggleRef}
          onChange={(next) => {
            setCategory(next);
            setSelection(undefined);
            setQuery('');
            setDetailQuery('');
          }}
        />
      </div>
      {downloads.failed ? (
        <SomethingWentWrong
          transparent
          retryTarget="downloads"
          onRetry={downloads.retry}
        />
      ) : downloads.pending ? (
        <Loader role="status" aria-label="Loading downloads" />
      ) : (
        <SadaLibrary hasItems={(visibleRecordings ?? visibleGroups).length > 0}>
          {category === 'Reciters' && !selected && (
            <header>
              <SadaReciterStyles
                value={style}
                onChange={setStyle}
                count={visibleGroups.length}
              />
            </header>
          )}
          {selected && (
            <div className="sada-reciter-header">
              <div className="sada-reciter-heading">
                <SadaAction
                  label={`Back to ${displayName}`}
                  onClick={() => setSelection(undefined)}
                >
                  <ReciterBackIcon />
                </SadaAction>
                <h2>{selected.title}</h2>
                <DownloadAction group={selected} downloads={downloads} />
              </div>
              <SadaBrowseSearch
                category={category}
                insideGroup
                value={detailQuery}
                onChange={setDetailQuery}
              />
            </div>
          )}
          {selected?.waiting && (
            <p className="sada-empty">Waiting for an allowed network...</p>
          )}
          {selected && selected.ready.length < selected.tracks.length && (
            <p className="sada-empty" role="status">
              {selected.ready.length} of {selected.tracks.length} surahs saved.
              {selectedFailureCount > 0 && ` ${selectedFailureCount} failed.`}
            </p>
          )}
          {recordings && visibleRecordings ? (
            visibleRecordings.length ? (
              <RecitationList
                key={`${selected?.id ?? 'surahs'}:${selected ? detailQuery : query}`}
                className="sada-library-scroll"
                label={selected ? 'Download recordings' : 'Saved surahs'}
                tracks={visibleRecordings}
                renderTrack={(track) => {
                  const group =
                    category === 'Surahs'
                      ? unsavedSurahs.get(track.id)
                      : selected;
                  if (group && !positions.has(track.id)) {
                    const failure = group.failures?.[track.id];
                    const status =
                      failure ??
                      (group.queued
                        ? 'Queued'
                        : group.waiting
                          ? 'Waiting for an allowed network'
                          : group.downloading
                            ? 'Download pending'
                            : 'Not downloaded');
                    return (
                      <div className="sada-download-row">
                        <div className="sada-track">
                          <span className="sada-details">
                            <strong>{track.title}</strong>
                            <span className="sada-track-reciter">{status}</span>
                          </span>
                        </div>
                        {category === 'Surahs' && (
                          <DownloadAction group={group} downloads={downloads} />
                        )}
                      </div>
                    );
                  }
                  return (
                    <div className="sada-download-row">
                      <SadaTrackRow
                        track={track}
                        duration={
                          playback.track?.id === track.id
                            ? playback.duration
                            : undefined
                        }
                        status={
                          playback.track?.id === track.id
                            ? playback.status
                            : undefined
                        }
                        onSelect={() =>
                          dispatch({
                            type: 'start',
                            queue: recordings,
                            index: positions.get(track.id) ?? 0,
                            origin: 'downloads',
                          })
                        }
                      />
                      <SavedMark label={`${track.title} downloaded`} />
                      <SadaAction
                        label={`Remove ${track.title} from all downloads`}
                        onClick={() =>
                          void remove(recordingDownloadGroup(track))
                        }
                      >
                        <LuTrash2 />
                      </SadaAction>
                    </div>
                  );
                }}
              />
            ) : (
              <p className="sada-empty">
                {listedTracks?.length
                  ? 'No matching surahs.'
                  : 'No downloaded surahs yet.'}
              </p>
            )
          ) : visibleGroups.length ? (
            <div className="sada-library-scroll sada-library-items sada-scroll">
              {visibleGroups.map((group) => (
                <div className="sada-download-row" key={group.id}>
                  <button
                    className="sada-track"
                    type="button"
                    onClick={() => {
                      setDetailQuery('');
                      setSelection(group.id);
                    }}
                  >
                    <span className="sada-details">
                      <strong>{group.title}</strong>
                      <span>
                        {group.queued
                          ? 'Queued'
                          : `${group.ready.length} saved`}
                      </span>
                    </span>
                  </button>
                  {isComplete(group) && !group.queued ? (
                    <SavedMark label={`${group.title} downloaded`} />
                  ) : (
                    owned.has(group.id) && (
                      <DownloadAction group={group} downloads={downloads} />
                    )
                  )}
                  {(owned.has(group.id) || group.ready.length > 0) && (
                    <SadaAction
                      label={`Remove ${group.title}`}
                      disabled={group.queued || group.downloading}
                      onClick={() => void remove(group)}
                    >
                      <LuTrash2 />
                    </SadaAction>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="sada-empty">
              {styledGroups.length
                ? `No matching ${displayName}.`
                : `No downloaded ${displayName} yet.`}
            </p>
          )}
        </SadaLibrary>
      )}
    </section>
  );
}

function SavedMark({ label }: { label: string }) {
  return (
    <span className="sada-saved-mark" role="img" aria-label={label}>
      <LuCheck className="sada-download-check" aria-hidden="true" />
    </span>
  );
}

export function SadaDownloadSettings({ downloads }: { downloads?: Downloads }) {
  const palette = useSadaPalette();
  if (!downloads?.setMobileData) return null;
  return (
    <Popover.Root positioning={{ placement: 'bottom-end' }}>
      <span className="sada-ui sada-download-settings" style={palette}>
        <Popover.Trigger asChild>
          <SadaAction label="Download settings" data-window-header-control="">
            <LuSettings />
          </SadaAction>
        </Popover.Trigger>
      </span>
      <Portal>
        <Popover.Positioner>
          <XPopoverContent
            className="sada-ui"
            style={palette}
            showArrow
            w="max-content"
            maxW="min(var(--available-width), calc(100vw - 24px), 22rem)"
          >
            <Popover.Title srOnly>Download settings</Popover.Title>
            <label className="sada-download-network">
              <input
                type="checkbox"
                checked={downloads.mobileData}
                onChange={(event) =>
                  downloads.setMobileData?.(event.currentTarget.checked)
                }
              />
              Allow new downloads on mobile data
            </label>
          </XPopoverContent>
        </Popover.Positioner>
      </Portal>
    </Popover.Root>
  );
}
