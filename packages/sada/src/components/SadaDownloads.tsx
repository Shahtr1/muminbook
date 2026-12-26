import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import type { ReactNode } from 'react';
import type { Recitation } from '../catalog';
import type {
  SadaDownloadGroup,
  SadaDownloads as Downloads,
} from '../downloads';
import { useSadaPlaybackDispatch } from '../hooks/useSadaPlayback';
import { LuCheck, LuDownload, LuTrash2 } from '../icons/SadaIcons';
import { SadaAction } from './SadaAction';
import { SadaTrackRow } from './SadaTrackRow';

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
  tabs,
}: {
  downloads: Downloads;
  tabs?: ReactNode;
}) {
  const dispatch = useSadaPlaybackDispatch();
  function play(tracks: readonly Recitation[], index = 0) {
    dispatch({ type: 'start', queue: tracks, index, origin: 'downloads' });
  }
  return (
    <section className="sada-browse" aria-label="Downloads">
      <div className="sada-browse-header">
        <h1>Downloads</h1>
        {tabs}
        {downloads.setMobileData && (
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
        )}
      </div>
      {downloads.failed ? (
        <SomethingWentWrong transparent onRetry={downloads.retry} />
      ) : downloads.pending ? (
        <Loader role="status" aria-label="Loading downloads" />
      ) : downloads.entries.length ? (
        <div className="sada-library sada-scroll sada-download-library">
          {downloads.entries.map((entry) => (
            <section
              key={entry.id}
              className="sada-download-group"
              aria-label={entry.title}
            >
              <header>
                <h2>{entry.title}</h2>
                <DownloadAction group={entry} downloads={downloads} />
                <SadaAction
                  label={`Remove ${entry.title}`}
                  onClick={() => downloads.remove(entry)}
                >
                  <LuTrash2 />
                </SadaAction>
              </header>
              {entry.waiting && (
                <p className="sada-empty">Waiting for an allowed network…</p>
              )}
              {entry.failed && (
                <p className="sada-empty">
                  {downloads.save
                    ? 'Download incomplete. Retry when connected.'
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
        <p className="sada-empty">No downloaded recitations yet.</p>
      )}
    </section>
  );
}
