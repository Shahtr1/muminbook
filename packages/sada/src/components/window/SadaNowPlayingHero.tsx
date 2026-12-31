import { useSadaPlaybackSelector } from '../../playback/hooks/useSadaPlayback';
import type { OfflineSadaText } from '../../playback/hooks/useSadaNowPlayingAyah';
import { playbackFeedback } from '../../playback/playback';
import { RecitationDetails, RecitationMark } from '../RecitationDetails';
import { SadaNowPlayingAyat } from '../SadaNowPlayingAyat';

export function SadaNowPlayingHero({
  downloadsOnly,
  offlineText,
  allowOnlineText,
  offlineEditionKey,
}: {
  downloadsOnly: boolean;
  offlineText?: OfflineSadaText;
  allowOnlineText?: boolean;
  offlineEditionKey?: string;
}) {
  const { track, status } = useSadaPlaybackSelector((state) => ({
    track: state.queue[state.index],
    status: state.status,
  }));
  const feedback = track
    ? playbackFeedback[status]
    : 'Choose a recording in Browse';
  if (
    track?.recordingSetId &&
    status !== 'failed' &&
    (!downloadsOnly || offlineText)
  ) {
    return (
      <div className="sada-now-text">
        <div className="sada-now-recording">
          <RecitationDetails track={track} />
          {feedback && (
            <span className="sada-now-status" role="status">
              {feedback}
            </span>
          )}
        </div>
        <SadaNowPlayingAyat
          key={track.id}
          recordingSetId={track.recordingSetId}
          surah={track.surah}
          offlineText={downloadsOnly || track.local ? offlineText : undefined}
          allowOnlineText={allowOnlineText}
          offlineEditionKey={offlineEditionKey}
        />
      </div>
    );
  }
  return (
    <div className="sada-hero">
      <RecitationMark track={track} />
      <RecitationDetails track={track} />
      {feedback && (
        <span className="sada-now-status" role="status">
          {feedback}
        </span>
      )}
    </div>
  );
}
