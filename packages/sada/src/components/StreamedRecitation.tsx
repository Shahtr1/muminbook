import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
} from 'react';
import type { PlaybackAction, PlaybackState } from '../playback/playback';
import { useReportWindowAudio } from '@muminbook/web/ui/windows/hooks/useWindowAudioActivity';

export const StreamedRecitation = memo(
  function StreamedRecitation({
    sessionId,
    recordingId,
    loadAudio,
    state,
    dispatch,
  }: {
    sessionId: string;
    recordingId: string;
    loadAudio: () => Promise<string>;
    state: PlaybackState;
    dispatch: Dispatch<PlaybackAction>;
  }) {
    const media = useRef<HTMLAudioElement>(null);
    const [url, setUrl] = useState<string>();
    const [ready, setReady] = useState(false);
    const [mediaPlaying, setMediaPlaying] = useState(false);
    const [initialPosition] = useState(state.position);
    const active = state.status === 'playing' || state.status === 'buffering';
    useReportWindowAudio(
      mediaPlaying &&
        state.status === 'playing' &&
        !state.muted &&
        state.volume > 0
        ? sessionId
        : undefined
    );
    useLayoutEffect(() => {
      const audio = media.current;
      return () => audio?.pause();
    }, []);

    useEffect(() => {
      let current = true;
      void loadAudio().then(
        (source) => {
          if (current) setUrl(source);
        },
        (error: unknown) => {
          if (!current) return;
          if (import.meta.env.DEV)
            console.warn('[Sada] Recitation audio unavailable', {
              recordingId,
              stage: 'recording request',
              code:
                typeof error === 'object' && error && 'code' in error
                  ? error.code
                  : undefined,
              status:
                typeof error === 'object' && error && 'status' in error
                  ? error.status
                  : undefined,
            });
          dispatch({ type: 'failed' });
        }
      );
      return () => {
        current = false;
      };
    }, [dispatch, loadAudio, recordingId]);

    useEffect(() => {
      const audio = media.current;
      if (!audio || !ready) return;
      if (!active) {
        audio.pause();
        return;
      }
      let current = true;
      void audio.play().catch((error: unknown) => {
        if (!current) return;
        if (import.meta.env.DEV)
          console.warn('[Sada] Recitation audio unavailable', {
            recordingId,
            stage: 'playback',
            reason: error instanceof DOMException ? error.name : undefined,
          });
        dispatch({ type: 'failed' });
      });
      return () => {
        current = false;
      };
    }, [active, dispatch, ready, recordingId]);

    useEffect(() => {
      if (media.current && ready && state.seekRequest)
        media.current.currentTime = state.seekRequest.position;
    }, [ready, state.seekRequest]);

    useEffect(() => {
      if (!media.current) return;
      media.current.volume = state.volume / 100;
      media.current.muted = state.muted;
    }, [state.volume, state.muted]);

    return (
      <audio
        ref={media}
        src={url}
        preload="metadata"
        onLoadedMetadata={({ currentTarget }) => {
          if (Number.isFinite(currentTarget.duration))
            dispatch({ type: 'mediaDuration', value: currentTarget.duration });
          const position = state.seekRequest?.position ?? initialPosition;
          if (position) currentTarget.currentTime = position;
          setReady(true);
        }}
        onPlaying={() => {
          setMediaPlaying(true);
          dispatch({ type: 'ready' });
        }}
        onPause={() => setMediaPlaying(false)}
        onWaiting={() => {
          setMediaPlaying(false);
          dispatch({ type: 'waiting' });
        }}
        onTimeUpdate={({ currentTarget }) =>
          dispatch({ type: 'mediaTime', value: currentTarget.currentTime })
        }
        onEnded={() => dispatch({ type: 'ended' })}
        onError={({ currentTarget }) => {
          if (import.meta.env.DEV)
            console.warn('[Sada] Recitation audio unavailable', {
              recordingId,
              stage: 'media stream',
              mediaErrorCode: currentTarget.error?.code,
            });
          dispatch({ type: 'failed' });
        }}
      />
    );
  },
  (previous, next) => {
    const first = previous.state;
    const second = next.state;
    return (
      previous.sessionId === next.sessionId &&
      previous.recordingId === next.recordingId &&
      previous.loadAudio === next.loadAudio &&
      previous.dispatch === next.dispatch &&
      first.queue === second.queue &&
      first.index === second.index &&
      first.status === second.status &&
      first.mediaRevision === second.mediaRevision &&
      first.cued === second.cued &&
      first.seekRequest === second.seekRequest &&
      first.volume === second.volume &&
      first.muted === second.muted
    );
  }
);
