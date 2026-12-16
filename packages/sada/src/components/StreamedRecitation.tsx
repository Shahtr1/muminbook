import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type Dispatch,
} from 'react';
import type { PlaybackAction, PlaybackState } from '../playback';
import { useReportWindowAudio } from '@muminbook/web/ui/windows/hooks/useWindowAudioActivity';

export const StreamedRecitation = memo(
  function StreamedRecitation({
    sessionId,
    loadAudio,
    state,
    dispatch,
  }: {
    sessionId: string;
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
        () => {
          if (current) dispatch({ type: 'failed' });
        }
      );
      return () => {
        current = false;
      };
    }, [dispatch, loadAudio]);

    useEffect(() => {
      const audio = media.current;
      if (!audio || !ready) return;
      if (!active) {
        audio.pause();
        return;
      }
      let current = true;
      void audio.play().catch(() => {
        if (current) dispatch({ type: 'failed' });
      });
      return () => {
        current = false;
      };
    }, [active, dispatch, ready]);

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
        onError={() => dispatch({ type: 'failed' })}
      />
    );
  },
  (previous, next) => {
    const first = previous.state;
    const second = next.state;
    return (
      previous.sessionId === next.sessionId &&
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
