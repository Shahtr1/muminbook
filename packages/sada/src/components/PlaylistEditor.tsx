import {
  createNameSearch,
  maxSadaPlaylistTracks,
  quranRecitationStyles,
  validateUserText,
} from '@muminbook/core';
import { Dialog, Portal } from '@chakra-ui/react';
import { PaneResizeHandle } from '@muminbook/web/ui/PaneResizeHandle';
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type PointerEvent,
} from 'react';
import {
  recordingSearchFields,
  recordingSetKey,
  reciterStyle,
  type Recitation,
} from '../library/catalog';
import { useSadaPalette } from '../hooks/useSadaPalette';
import type { SadaPlaylist } from '../sadaWorkspace';
import { RecitationDetails } from './RecitationDetails';
import { LuGripVertical } from '../icons/SadaIcons';
import { SadaAction } from './SadaAction';
import { RecitationList, recitationRowHeight } from './RecitationList';

const resizeHandleSize = 18;
const minimumListShare = 30;
const maximumListShare = 70;

export function PlaylistEditor({
  catalog,
  playlist,
  onSave,
  onClose,
  trigger,
}: {
  catalog: readonly Recitation[];
  playlist?: SadaPlaylist;
  onSave: (playlist: SadaPlaylist) => Promise<unknown>;
  onClose: () => void;
  trigger: HTMLButtonElement | null;
}) {
  const palette = useSadaPalette();
  const [title, setTitle] = useState(playlist?.title ?? '');
  const [search, setSearch] = useState('');
  const [reciter, setReciter] = useState('');
  const [surah, setSurah] = useState('');
  const [style, setStyle] = useState('');
  const [listShare, setListShare] = useState<number>();
  const matchesId = useId();
  const recordings = useMemo(
    () => new Map(catalog.map((track) => [track.id, track])),
    [catalog]
  );
  const [trackIds, setTrackIds] = useState(() =>
    (playlist?.trackIds ?? []).filter((id) => recordings.has(id))
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const nameError = validateUserText(title, {
    label: 'Playlist name',
    maxLength: 80,
  });
  const submission = useRef<SadaPlaylist>(undefined);
  const nameInput = useRef<HTMLInputElement>(null);
  const reorderFocus = useRef<HTMLButtonElement>(undefined);
  const [dropIndex, setDropIndex] = useState<number>();
  const { reciters, surahs } = useMemo(() => {
    const reciters = new Map<string, string>();
    const surahs = new Map<number, string>();
    for (const track of catalog) {
      reciters.set(recordingSetKey(track), track.reciter);
      surahs.set(track.surah, track.title);
    }
    return {
      reciters: [...reciters].sort(([, a], [, b]) => a.localeCompare(b)),
      surahs: [...surahs].sort(([a], [b]) => a - b),
    };
  }, [catalog]);
  const matches = useMemo(() => {
    const candidates = catalog.filter(
      (track) =>
        (!reciter || recordingSetKey(track) === reciter) &&
        (!surah || track.surah === Number(surah)) &&
        (!style || reciterStyle(track) === style)
    );
    return createNameSearch(search).filter(candidates, (track) =>
      recordingSearchFields(track)
    );
  }, [catalog, reciter, search, style, surah]);
  const filtersApplied = Boolean(reciter || surah || style);
  const selectedIds = new Set(trackIds);
  const selected = trackIds.flatMap((id) => {
    const track = recordings.get(id);
    return track ? [track] : [];
  });
  const resizable = matches.length > 0 && selected.length > 0;
  const listRows = matches.length + selected.length;
  const matchShare =
    listShare ??
    Math.max(
      minimumListShare,
      Math.min(
        maximumListShare,
        Math.round((100 * matches.length) / Math.max(1, listRows))
      )
    );
  const unselectedMatches = new Set(
    matches.filter(({ id }) => !selectedIds.has(id)).map(({ id }) => id)
  );
  const atLimit = trackIds.length >= maxSadaPlaylistTracks;
  const exceedsLimit =
    trackIds.length + unselectedMatches.size > maxSadaPlaylistTracks;

  useLayoutEffect(() => {
    reorderFocus.current?.focus({ preventScroll: true });
    reorderFocus.current = undefined;
  }, [trackIds]);

  function move(from: number, to: number, focus?: HTMLButtonElement) {
    if (to < 0 || to >= trackIds.length || from === to) return;
    submission.current = undefined;
    reorderFocus.current = focus;
    const ordered = [...trackIds];
    const [id] = ordered.splice(from, 1);
    ordered.splice(to, 0, id);
    setTrackIds(ordered);
  }

  function dropTarget(event: PointerEvent<HTMLButtonElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const row = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>('[data-playlist-order]');
    return row ? Number(row.dataset.playlistOrder) : undefined;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = title.trim();
    if (nameError || !trackIds.length || busy) return;
    setBusy(true);
    setError('');
    try {
      submission.current ??= {
        id: playlist?.id ?? crypto.randomUUID(),
        title: name,
        trackIds,
      };
      await onSave(submission.current);
      onClose();
    } catch (error) {
      setError(
        error &&
          typeof error === 'object' &&
          'message' in error &&
          typeof error.message === 'string'
          ? error.message
          : 'Could not save the playlist. Try again.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root
      open
      motionPreset="none"
      initialFocusEl={() => nameInput.current}
      finalFocusEl={() => trigger}
      onOpenChange={({ open }) => {
        if (!open && !busy) onClose();
      }}
    >
      <Portal>
        <Dialog.Backdrop className="sada-dialog-backdrop" style={palette} />
        <Dialog.Positioner className="sada-playlist-positioner">
          <Dialog.Content
            className="sada-ui sada-playlist-dialog sada-scroll"
            style={palette}
          >
            <Dialog.Title>
              {playlist ? 'Edit playlist' : 'Create playlist'}
            </Dialog.Title>
            <form onSubmit={submit}>
              <label>
                Playlist name
                <input
                  ref={nameInput}
                  value={title}
                  maxLength={80}
                  aria-invalid={Boolean(title && nameError)}
                  required
                  disabled={busy}
                  onChange={(event) => {
                    submission.current = undefined;
                    setTitle(event.currentTarget.value);
                  }}
                />
              </label>
              <label>
                Find recitations
                <input
                  type="search"
                  placeholder="Search by surah or reciter"
                  value={search}
                  onChange={(event) => setSearch(event.currentTarget.value)}
                />
              </label>
              <details className="sada-playlist-filters">
                <summary>
                  {filtersApplied ? 'Filters applied' : 'Filters'}
                </summary>
                <div>
                  <label>
                    Reciter
                    <select
                      value={reciter}
                      onChange={(event) =>
                        setReciter(event.currentTarget.value)
                      }
                    >
                      <option value="">All reciters</option>
                      {reciters.map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Surah
                    <select
                      value={surah}
                      onChange={(event) => setSurah(event.currentTarget.value)}
                    >
                      <option value="">All surahs</option>
                      {surahs.map(([number, name]) => (
                        <option key={number} value={number}>
                          {number}. {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Recitation style
                    <select
                      value={style}
                      onChange={(event) => setStyle(event.currentTarget.value)}
                    >
                      <option value="">All styles</option>
                      {quranRecitationStyles.map((name) => (
                        <option key={name}>{name}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </details>
              <div className="sada-playlist-selection">
                <p role="status">{trackIds.length} selected</p>
                {matches.length > 0 && (
                  <button
                    type="button"
                    className="sada-playlist-button"
                    disabled={busy || !unselectedMatches.size || exceedsLimit}
                    onClick={() => {
                      submission.current = undefined;
                      setTrackIds((ids) => [...ids, ...unselectedMatches]);
                    }}
                  >
                    Select all{' '}
                    {search.trim() || filtersApplied
                      ? 'matches'
                      : 'recitations'}
                  </button>
                )}
              </div>
              {exceedsLimit && (
                <p>
                  {atLimit
                    ? `Playlist limit reached (${maxSadaPlaylistTracks} recitations).`
                    : `Filter recitations to select all within the ${maxSadaPlaylistTracks}-recitation limit.`}
                </p>
              )}
              <div
                className="sada-playlist-lists"
                data-resizable={resizable || undefined}
                style={
                  resizable
                    ? ({
                        '--sada-playlist-lists-height': `${listRows * recitationRowHeight + resizeHandleSize}px`,
                        '--sada-playlist-matches-height': `calc(${matchShare}% - ${(matchShare * resizeHandleSize) / 100}px)`,
                      } as CSSProperties)
                    : undefined
                }
              >
                {matches.length === 0 ? (
                  <p>No matching recitations.</p>
                ) : (
                  <div id={matchesId} className="sada-playlist-matches">
                    <RecitationList
                      key={JSON.stringify([search, reciter, surah, style])}
                      tracks={matches}
                      className="sada-playlist-tracks"
                      label="Recitations to add"
                      renderTrack={(track) => {
                        const checked = selectedIds.has(track.id);
                        return (
                          <label className="sada-track">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={busy || (atLimit && !checked)}
                              onChange={() => {
                                submission.current = undefined;
                                setTrackIds((ids) =>
                                  checked
                                    ? ids.filter((id) => id !== track.id)
                                    : [...ids, track.id]
                                );
                              }}
                            />
                            <RecitationDetails track={track} />
                          </label>
                        );
                      }}
                    />
                  </div>
                )}
                {resizable && (
                  <PaneResizeHandle
                    label="Resize playlist lists"
                    controls={matchesId}
                    vertical={false}
                    value={matchShare}
                    min={minimumListShare}
                    max={maximumListShare}
                    thickness={resizeHandleSize}
                    gripColor="var(--sada-muted)"
                    activeColor="var(--sada-accent)"
                    onCommit={setListShare}
                  />
                )}
                {selected.length > 0 && (
                  <ol
                    className="sada-playlist-order sada-scroll"
                    aria-label="Playlist order"
                  >
                    {selected.map((track, index) => (
                      <li
                        key={track.id}
                        className="sada-track"
                        data-playlist-order={index}
                        data-drop-target={index === dropIndex || undefined}
                      >
                        <SadaAction
                          label={`Drag ${track.title}`}
                          className="sada-playlist-grip"
                          disabled={busy}
                          aria-keyshortcuts="ArrowUp ArrowDown"
                          onKeyDown={(event) => {
                            if (
                              event.key !== 'ArrowUp' &&
                              event.key !== 'ArrowDown'
                            )
                              return;
                            event.preventDefault();
                            move(
                              index,
                              index + (event.key === 'ArrowUp' ? -1 : 1),
                              event.currentTarget
                            );
                          }}
                          onPointerDown={(event) => {
                            if (event.button === 0 && event.isPrimary)
                              event.currentTarget.setPointerCapture(
                                event.pointerId
                              );
                          }}
                          onPointerMove={(event) => {
                            if (
                              event.currentTarget.hasPointerCapture(
                                event.pointerId
                              )
                            )
                              setDropIndex(dropTarget(event));
                          }}
                          onPointerUp={(event) => {
                            const target = dropTarget(event);
                            if (target !== undefined) move(index, target);
                            setDropIndex(undefined);
                          }}
                          onLostPointerCapture={() => setDropIndex(undefined)}
                        >
                          <LuGripVertical />
                        </SadaAction>
                        <RecitationDetails track={track} />
                      </li>
                    ))}
                  </ol>
                )}
              </div>
              {(error || (title && nameError)) && (
                <p role="alert">{error || nameError}</p>
              )}
              <footer>
                <button
                  type="button"
                  className="sada-playlist-button"
                  disabled={busy}
                  onClick={onClose}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="sada-playlist-button"
                  disabled={busy || Boolean(nameError) || !trackIds.length}
                >
                  {busy ? 'Saving…' : 'Save playlist'}
                </button>
              </footer>
            </form>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
