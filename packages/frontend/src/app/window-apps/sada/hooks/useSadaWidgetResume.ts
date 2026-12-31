import {
  useSadaPlaybackDispatch,
  useSadaPlaybackSelector,
} from '@muminbook/sada';
import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { useEffect, useSyncExternalStore } from 'react';
import { androidSavedAudio, type DownloadStatus } from '../androidDownloads';
import { forgetAndroidPlayback } from '../androidPlayback';
import { androidSadaWidgetPath } from '../sadaPaths';
import {
  consumeSadaWidgetControl,
  getSadaWidgetControl,
  sadaWidgetPlaybackTarget,
  subscribeToSadaWidgetControl,
} from '../sadaWidgetControl';

export function useSadaWidgetResume({
  access,
  status,
  downloadsPending,
  onPlay,
}: {
  access:
    'offline' | 'checking' | 'starting' | 'guest' | 'unavailable' | 'ready';
  status: DownloadStatus;
  downloadsPending: boolean;
  onPlay: (sessionId: string) => void;
}) {
  const command = useSyncExternalStore(
    subscribeToSadaWidgetControl,
    getSadaWidgetControl
  );
  const toast = useXToast();
  const { target, current } = useSadaPlaybackSelector(
    (state) => ({
      target: command && sadaWidgetPlaybackTarget(state, command),
      current: state.queue[state.index]?.id,
    }),
    command?.sessionId
  );
  const dispatch = useSadaPlaybackDispatch(command?.sessionId);

  useEffect(() => {
    return () => {
      const pending = getSadaWidgetControl();
      if (
        pending &&
        `${window.location.pathname}${window.location.search}` !==
          androidSadaWidgetPath
      )
        consumeSadaWidgetControl(pending);
    };
  }, []);

  useEffect(() => {
    if (!command || downloadsPending) return;
    if (!target) {
      if (!consumeSadaWidgetControl(command)) return;
      const stale = current !== command.recordingId;
      if (stale) forgetAndroidPlayback(command.sessionId, command.recordingId);
      queueMicrotask(() =>
        toast.info(
          stale
            ? 'This recitation is no longer in the playback queue.'
            : 'There is no next recitation in this queue.'
        )
      );
      return;
    }

    const saved = androidSavedAudio(status[target.id]);
    if (!saved && (access === 'checking' || access === 'starting')) return;
    if (!consumeSadaWidgetControl(command)) return;
    if (saved || access === 'ready') {
      dispatch({ type: command.action });
      onPlay(command.sessionId);
    } else {
      queueMicrotask(() =>
        toast.info(
          access === 'offline'
            ? 'Connect to the internet to play this recitation.'
            : access === 'guest'
              ? 'Log in to play this recitation online.'
              : 'Sada online is unavailable. Try playback again after reconnecting.'
        )
      );
    }
  }, [
    access,
    command,
    current,
    dispatch,
    downloadsPending,
    onPlay,
    status,
    target,
    toast,
  ]);
}
