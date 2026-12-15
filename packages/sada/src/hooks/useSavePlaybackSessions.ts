import { useLayoutEffect, useRef } from 'react';
import type { PlaybackState } from '../playback';
import { savePlaybackSession } from '../playbackStorage';

export function useSavePlaybackSessions(
  accountId: string | undefined,
  sessions: ReadonlyMap<string, PlaybackState>
) {
  const previous = useRef(sessions);
  const pending = useRef(new Map<string, PlaybackState>());
  const timer = useRef<number | undefined>(undefined);
  const flush = useRef<() => void>(undefined);

  useLayoutEffect(() => {
    if (!accountId) return;
    const saves = pending.current;
    const save = () => {
      window.clearTimeout(timer.current);
      timer.current = undefined;
      for (const [id, state] of saves)
        savePlaybackSession(accountId, id, state);
      saves.clear();
    };
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') save();
    };
    flush.current = save;
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', saveWhenHidden);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', saveWhenHidden);
      save();
      flush.current = undefined;
    };
  }, [accountId]);

  useLayoutEffect(() => {
    if (!accountId || !flush.current) return;
    let saveNow = false;
    for (const [id, state] of sessions) {
      const last = previous.current.get(id);
      if (last === state) continue;
      pending.current.set(id, state);
      saveNow ||= state.status !== 'playing' || last?.status !== 'playing';
    }
    previous.current = sessions;
    if (saveNow) flush.current();
    else if (pending.current.size && timer.current === undefined)
      timer.current = window.setTimeout(flush.current, 500);
  }, [accountId, sessions]);
}
