import { Dialog, Portal } from '@chakra-ui/react';
import { useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { recitations } from '../catalog';
import { usePlayerPalette } from '../hooks/usePlayerPalette';
import type { PlayerPlaylist } from '../playerWorkspace';
import { RecitationDetails } from './RecitationDetails';
import { LuArrowDown, LuArrowUp, LuGripVertical } from '../icons/PlayerIcons';
import { PlayerAction } from './PlayerAction';
import { RecitationList } from './RecitationList';

export function PlaylistEditor({
  playlist,
  onSave,
  onClose,
  trigger,
}: {
  playlist?: PlayerPlaylist;
  onSave: (playlist: PlayerPlaylist) => Promise<unknown>;
  onClose: () => void;
  trigger: HTMLButtonElement | null;
}) {
  const palette = usePlayerPalette();
  const [title, setTitle] = useState(playlist?.title ?? '');
  const [search, setSearch] = useState('');
  const [trackIds, setTrackIds] = useState(() =>
    (playlist?.trackIds ?? []).filter((id) =>
      recitations.some((track) => track.id === id)
    )
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submission = useRef<PlayerPlaylist>(undefined);
  const nameInput = useRef<HTMLInputElement>(null);
  const [dropIndex, setDropIndex] = useState<number>();
  const query = search.trim().toLowerCase();
  const matches = recitations.filter(({ title, reciter, arabic, surah }) =>
    `${title} ${reciter} ${arabic} ${surah}`.toLowerCase().includes(query)
  );
  const selected = trackIds.map((id) =>
    recitations.find((track) => track.id === id)!
  );

  function move(from: number, to: number) {
    if (to < 0 || to >= trackIds.length || from === to) return;
    submission.current = undefined;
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
        <Dialog.Backdrop className="player-queue-backdrop" style={palette} />
        <Dialog.Positioner className="player-playlist-positioner">
          <Dialog.Content
            className="player-ui player-playlist-dialog player-scroll"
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
                  placeholder="Search recitations to add"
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
                  className="player-playlist-tracks"
                  label="Recitations to add"
                  renderTrack={(track) => {
                    const index = trackIds.indexOf(track.id);
                    return (
                      <label className="player-track">
                        <input
                          type="checkbox"
                          checked={index !== -1}
                          disabled={busy}
                          onChange={() => {
                            submission.current = undefined;
                            setTrackIds((ids) =>
                              index === -1
                                ? [...ids, track.id]
                                : ids.filter((id) => id !== track.id)
                            );
                          }}
                        />
                        <RecitationDetails track={track} />
                        {index !== -1 && (
                          <span aria-label={`Position ${index + 1}`}>
                            {index + 1}
                          </span>
                        )}
                      </label>
                    );
                  }}
                />
              )}
              {selected.length > 0 && (
                <ol
                  className="player-playlist-order player-scroll"
                  aria-label="Playlist order"
                >
                  {selected.map((track, index) => (
                    <li
                      key={track.id}
                      className="player-track"
                      data-playlist-order={index}
                      data-drop-target={index === dropIndex || undefined}
                    >
                      <PlayerAction
                        label={`Drag ${track.title}`}
                        className="player-playlist-grip"
                        disabled={busy}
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
                      </PlayerAction>
                      <RecitationDetails track={track} />
                      <PlayerAction
                        label={`Move ${track.title} up`}
                        disabled={busy || index === 0}
                        onClick={() => move(index, index - 1)}
                      >
                        <LuArrowUp />
                      </PlayerAction>
                      <PlayerAction
                        label={`Move ${track.title} down`}
                        disabled={busy || index === selected.length - 1}
                        onClick={() => move(index, index + 1)}
                      >
                        <LuArrowDown />
                      </PlayerAction>
                    </li>
                  ))}
                </ol>
              )}
              {error && <p role="alert">{error}</p>}
              <footer>
                <button
                  type="button"
                  className="player-playlist-button"
                  disabled={busy}
                  onClick={onClose}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="player-playlist-button"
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
