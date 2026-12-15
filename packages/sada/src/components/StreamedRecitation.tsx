import { useEffect, useRef, useState, type Dispatch } from 'react';
import type { PlaybackAction, PlaybackState } from '../playback';
import { useLayoutEffect } from 'react';

export function StreamedRecitation({
  loadAudio,
  state,
  dispatch,
}: {
  loadAudio: () => Promise<string>;
  state: PlaybackState;
  dispatch: Dispatch<PlaybackAction>;
}) {
  const media = useRef<HTMLAudioElement>(null);
  const [url, setUrl] = useState<string>();
  const [ready, setReady] = useState(false);
  const [initialPosition] = useState(state.position);
  const active = state.status === 'playing' || state.status === 'buffering';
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
      onPlaying={() => dispatch({ type: 'ready' })}
      onWaiting={() => dispatch({ type: 'waiting' })}
      onTimeUpdate={({ currentTarget }) =>
        dispatch({ type: 'mediaTime', value: currentTarget.currentTime })
      }
      onEnded={() => dispatch({ type: 'ended' })}
      onError={() => dispatch({ type: 'failed' })}
    />
  );
}
