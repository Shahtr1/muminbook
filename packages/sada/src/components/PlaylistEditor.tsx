import { Dialog, Portal } from '@chakra-ui/react';
import {
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type PointerEvent,
} from 'react';
import type { Recitation } from '../catalog';
import { useSadaPalette } from '../hooks/useSadaPalette';
import type { SadaPlaylist } from '../sadaWorkspace';
import { RecitationDetails } from './RecitationDetails';
import { LuGripVertical } from '../icons/SadaIcons';
import { SadaAction } from './SadaAction';
import { RecitationList } from './RecitationList';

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
  const [trackIds, setTrackIds] = useState(() =>
    (playlist?.trackIds ?? []).filter((id) =>
      catalog.some((track) => track.id === id)
    )
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submission = useRef<SadaPlaylist>(undefined);
  const nameInput = useRef<HTMLInputElement>(null);
  const reorderFocus = useRef<HTMLButtonElement>(undefined);
  const [dropIndex, setDropIndex] = useState<number>();
  const query = search.trim().toLowerCase();
  const matches = catalog.filter(({ title, reciter, arabic, surah }) =>
    `${title} ${reciter} ${arabic} ${surah}`.toLowerCase().includes(query)
  );
  const selected = trackIds.map((id) =>
    catalog.find((track) => track.id === id)!
  );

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
    if (!name || !trackIds.length || busy) return;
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
              <p>Choose recitations to add.</p>
              {matches.length === 0 ? (
                <p>No matching recitations.</p>
              ) : (
                <RecitationList
                  key={query}
                  tracks={matches}
                  className="sada-playlist-tracks"
                  label="Recitations to add"
                  renderTrack={(track) => {
                    const checked = trackIds.includes(track.id);
                    return (
                      <label className="sada-track">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={busy}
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
              {error && <p role="alert">{error}</p>}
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
                  disabled={busy || !title.trim() || !trackIds.length}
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
