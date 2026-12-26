import { Popover, Portal } from '@chakra-ui/react';
import { createNameSearch, getReciterSearchAliases } from '@muminbook/core';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useState } from 'react';
import {
  recordingSearchFields,
  recordingSetKey,
  type Recitation,
} from '../catalog';
import { SadaBrowseSearch } from './SadaBrowseSearch';
import { quranChapters } from '../quranChapters';
import { ReciterBackIcon } from '../icons/ReciterBackIcon';
import { RecitationList } from './RecitationList';
import { SadaLibrary } from './SadaLibrary';
import type {
  SadaDownloadEntry,
  SadaDownloadGroup,
  SadaDownloads as Downloads,
} from '../downloads';
import {
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
  useUpdatePlaybackSessions,
} from '../hooks/useSadaPlayback';
import { useSadaPalette } from '../hooks/useSadaPalette';
import {
  LuCheck,
  LuDownload,
  LuSettings,
  LuTrash2,
  LuX,
} from '../icons/SadaIcons';
import { SadaAction } from './SadaAction';
import { SadaTrackRow } from './SadaTrackRow';
import {
  sadaBrowseCategories,
  type SadaWorkspaceConfig,
} from '../sadaWorkspace';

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
  const { ready, downloading, fraction } = downloads.progress(group);
  if (!downloads.save && !(downloading && downloads.cancel)) return null;
  const saved = downloads.entries.find(({ id }) => id === group.id);
  const linked =
    saved?.tracks.length === group.tracks.length &&
    saved.tracks.every((track, index) => track.id === group.tracks[index]?.id);
  const label = downloading
    ? `Downloading ${group.title}`
    : saved && !linked
      ? `Update download for ${group.title}`
      : ready
        ? linked
          ? `${group.title} downloaded`
          : `Keep ${group.title} in Downloads`
        : `Download ${group.title}`;
  const action = (
    <SadaAction
      label={label}
      aria-busy={downloading || undefined}
      disabled={downloading || (ready && linked)}
      onClick={() => downloads.save?.(group)}
    >
      {ready ? (
        <LuCheck className="sada-download-check" />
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
      ) : (
        <LuDownload />
      )}
    </SadaAction>
  );
  return downloading && downloads.cancel ? (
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
}: {
  downloads: Downloads;
  onShowCatalog?: () => void;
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
  const [category, setCategory] =
    useState<SadaWorkspaceConfig['category']>('Surahs');
  const [selection, setSelection] = useState<string>();
  const [query, setQuery] = useState('');
  const [detailQuery, setDetailQuery] = useState('');
  const saved = new Map(
    downloads.entries.flatMap(({ ready }) =>
      ready.map((track) => [track.id, track] as const)
    )
  );
  const ready = [...saved.values()].sort(
    (a, b) => a.surah - b.surah || a.reciter.localeCompare(b.reciter)
  );
  const owned = new Map(downloads.entries.map((entry) => [entry.id, entry]));
  const reciters = new Map<string, SadaDownloadEntry>();
  for (const entry of downloads.entries) {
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
      : downloads.entries.filter(({ id }) => id.startsWith('playlist:'))
  ).filter(
    (group) => group.ready.length || group.downloading || downloads.save
  );
  const selected =
    category === 'Surahs'
      ? undefined
      : groups.find(({ id }) => id === selection);
  const recordings = category === 'Surahs' ? ready : selected?.ready;
  const visibleRecordings =
    recordings &&
    createNameSearch(selected ? detailQuery : query).filter(
      recordings,
      (track) =>
        recordingSearchFields(
          track,
          selected?.id.startsWith('reciter:') !== true
        )
    );
  const visibleGroups = createNameSearch(query).filter(groups, ({ title }) =>
    category === 'Reciters'
      ? [title, ...getReciterSearchAliases(title)]
      : [title]
  );
  const positions = new Map(recordings?.map(({ id }, index) => [id, index]));
  const displayName = category.toLowerCase();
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
        <SadaCategoryTabs
          category={category}
          onChange={(next) => {
            setCategory(next);
            setSelection(undefined);
            setQuery('');
            setDetailQuery('');
          }}
        />
        {onShowCatalog && (
          <button
            className="sada-playlist-button"
            type="button"
            onClick={onShowCatalog}
          >
            Show all recordings
          </button>
        )}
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
          {selected?.failed && downloads.save && (
            <p className="sada-empty">
              {selected.ready.length} of {selected.tracks.length} surahs saved.
            </p>
          )}
          {recordings && visibleRecordings ? (
            visibleRecordings.length ? (
              <RecitationList
                key={`${selected?.id ?? 'surahs'}:${selected ? detailQuery : query}`}
                className="sada-library-scroll"
                label="Saved surahs"
                tracks={visibleRecordings}
                renderTrack={(track) => (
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
                      onClick={() => void remove(recordingDownloadGroup(track))}
                    >
                      <LuTrash2 />
                    </SadaAction>
                  </div>
                )}
              />
            ) : (
              <p className="sada-empty">
                {recordings.length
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
                      <span>{group.ready.length} saved</span>
                    </span>
                  </button>
                  {isComplete(group) ? (
                    <SavedMark label={`${group.title} downloaded`} />
                  ) : (
                    owned.has(group.id) && (
                      <DownloadAction group={group} downloads={downloads} />
                    )
                  )}
                  {(owned.has(group.id) || group.ready.length > 0) && (
                    <SadaAction
                      label={`Remove ${group.title}`}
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
              {groups.length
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

export function SadaCategoryTabs({
  category,
  onChange,
  className = 'sada-toggle sada-download-tabs',
}: {
  category: SadaWorkspaceConfig['category'];
  onChange: (category: SadaWorkspaceConfig['category']) => void;
  className?: string;
}) {
  return (
    <div className={className} role="group" aria-label="Browse by">
      {sadaBrowseCategories.map((item) => (
        <button
          key={item}
          type="button"
          aria-pressed={category === item}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}
