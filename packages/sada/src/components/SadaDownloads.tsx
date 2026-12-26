import { Popover, Portal } from '@chakra-ui/react';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { XPopoverContent } from '@muminbook/web/ui/XPopoverContent';
import { useState } from 'react';
import { recordingSetKey, type Recitation } from '../catalog';
import type {
  SadaDownloadEntry,
  SadaDownloadGroup,
  SadaDownloads as Downloads,
} from '../downloads';
import { useSadaPlaybackDispatch } from '../hooks/useSadaPlayback';
import { useSadaPalette } from '../hooks/useSadaPalette';
import { LuCheck, LuDownload, LuSettings, LuTrash2 } from '../icons/SadaIcons';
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
  if (!downloads?.save || !group.tracks.length) return null;
  const { ready, downloading, fraction } = downloads.progress(group);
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
  return (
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
}

export function SadaDownloadLibrary({
  downloads,
  onShowCatalog,
}: {
  downloads: Downloads;
  onShowCatalog?: () => void;
}) {
  const dispatch = useSadaPlaybackDispatch();
  const [category, setCategory] =
    useState<SadaWorkspaceConfig['category']>('Surahs');
  const ready = Array.from(
    new Map(
      downloads.entries.flatMap(({ ready }) =>
        ready.map((track) => [track.id, track] as const)
      )
    ).values()
  ).sort((a, b) => a.surah - b.surah || a.reciter.localeCompare(b.reciter));
  const owned = new Map(downloads.entries.map((entry) => [entry.id, entry]));
  const reciters = new Map<string, SadaDownloadEntry>();
  for (const entry of downloads.entries) {
    if (entry.id.startsWith('reciter:'))
      reciters.set(entry.id, { ...entry, ready: [] });
  }
  for (const track of ready) {
    const id = `reciter:${recordingSetKey(track)}`;
    const entry = reciters.get(id);
    const tracks = [...(entry?.ready ?? []), track];
    reciters.set(id, {
      ...entry,
      id,
      title: track.reciter,
      tracks: owned.get(id)?.tracks ?? tracks,
      ready: tracks,
    });
  }
  const categoryGroups =
    category === 'Reciters'
      ? [...reciters.values()]
      : downloads.entries.filter((entry) =>
          category === 'Playlists'
            ? entry.id.startsWith('playlist:')
            : entry.id.startsWith('track:') && entry.ready.length === 0
        );
  const groups = categoryGroups.filter(
    (entry) => downloads.save || entry.ready.length > 0
  );
  function play(tracks: readonly Recitation[], index = 0) {
    dispatch({ type: 'start', queue: tracks, index, origin: 'downloads' });
  }
  return (
    <section className="sada-browse" aria-label="Downloads">
      <div className="sada-browse-header">
        <SadaCategoryTabs category={category} onChange={setCategory} />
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
      ) : groups.length || (category === 'Surahs' && ready.length) ? (
        <div className="sada-library sada-scroll sada-download-library">
          {category === 'Surahs' &&
            ready.map((track, index) => (
              <div className="sada-download-row" key={track.id}>
                <SadaTrackRow
                  track={track}
                  onSelect={() => play(ready, index)}
                />
                <SadaAction
                  label={`Remove ${track.title} from all downloads`}
                  onClick={() =>
                    downloads.remove(recordingDownloadGroup(track))
                  }
                >
                  <LuTrash2 />
                </SadaAction>
              </div>
            ))}
          {groups.map((entry) => (
            <section
              key={entry.id}
              className="sada-download-group"
              aria-label={entry.title}
            >
              <header>
                <h2>{entry.title}</h2>
                {owned.has(entry.id) && (
                  <DownloadAction group={entry} downloads={downloads} />
                )}
                {owned.has(entry.id) && (
                  <SadaAction
                    label={`Remove ${entry.title}`}
                    onClick={() => downloads.remove(entry)}
                  >
                    <LuTrash2 />
                  </SadaAction>
                )}
              </header>
              {entry.waiting && (
                <p className="sada-empty">Waiting for an allowed network…</p>
              )}
              {entry.failed && (
                <p className="sada-empty">
                  {downloads.save
                    ? `${entry.ready.length} of ${entry.tracks.length} surahs saved. Tap Download to retry.`
                    : 'Download incomplete.'}
                </p>
              )}
              {entry.ready.map((track, index) =>
                entry.id.startsWith('track:') ? (
                  <SadaTrackRow
                    key={track.id}
                    track={track}
                    onSelect={() => play(entry.ready, index)}
                  />
                ) : (
                  <div className="sada-download-row" key={track.id}>
                    <SadaTrackRow
                      track={track}
                      onSelect={() => play(entry.ready, index)}
                    />
                    <SadaAction
                      label={`Remove ${track.title} from all downloads`}
                      onClick={() =>
                        downloads.remove(recordingDownloadGroup(track))
                      }
                    >
                      <LuTrash2 />
                    </SadaAction>
                  </div>
                )
              )}
            </section>
          ))}
        </div>
      ) : (
        <p className="sada-empty">
          No downloaded {category.toLowerCase()} yet.
        </p>
      )}
    </section>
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
