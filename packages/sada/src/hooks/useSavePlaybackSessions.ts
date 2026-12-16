import { useEffect } from 'react';
import type { PlaybackState } from '../playback';
import { PlaybackStore, type PlaybackSessionChange } from '../playbackStore';
import { savePlaybackSession } from '../playbackStorage';

export function useSavePlaybackSessions(
  accountId: string | undefined,
  store: PlaybackStore
) {
  useEffect(() => {
    if (!accountId) return;
    const pending = new Map<string, PlaybackState>();
    let timer: number | undefined;

    const flush = () => {
      window.clearTimeout(timer);
      timer = undefined;
      for (const [id, state] of pending)
        savePlaybackSession(accountId, id, state);
      pending.clear();
    };
    const saveChanges = (changes: readonly PlaybackSessionChange[]) => {
      let saveNow = false;
      for (const { session, previous, state } of changes) {
        pending.set(session, state);
        saveNow ||= state.status !== 'playing' || previous.status !== 'playing';
      }
      if (saveNow) flush();
      else if (pending.size && timer === undefined)
        timer = window.setTimeout(flush, 5000);
    };
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') flush();
    };

    const unsubscribe = store.subscribeAll(saveChanges);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', saveWhenHidden);
    return () => {
      unsubscribe();
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', saveWhenHidden);
      flush();
    };
  }, [accountId, store]);
}
