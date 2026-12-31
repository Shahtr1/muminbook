import { Spinner } from '@chakra-ui/react';
import { formatTime, type Recitation } from '../library/catalog';
import { LuAudioLines } from '../icons/SadaIcons';
import { playbackFeedback, type PlaybackStatus } from '../playback/playback';
import { RecitationDetails } from './RecitationDetails';

export function SadaTrackRow({
  track,
  onSelect,
  status,
  duration = track.duration,
}: {
  track: Recitation;
  onSelect: () => void;
  status?: PlaybackStatus;
  duration?: number;
}) {
  const buffering = status === 'buffering';
  return (
    <button
      type="button"
      className="sada-track"
      aria-current={status ? 'true' : undefined}
      aria-busy={buffering || undefined}
      onClick={onSelect}
    >
      <span className="sada-track-number" aria-hidden="true">
        {buffering ? (
          <Spinner
            as="span"
            data-sada-track-loading=""
            boxSize="18px"
            borderWidth="2px"
            color="currentColor"
            _motionReduce={{ animation: 'none' }}
          />
        ) : status ? (
          <LuAudioLines />
        ) : (
          String(track.surah).padStart(3, '0')
        )}
      </span>
      <RecitationDetails
        track={track}
        trailing={
          <span className="sada-duration">
            {duration > 0 ? formatTime(duration) : ''}
          </span>
        }
      />
      {status === 'failed' && (
        <span className="sada-track-status">{playbackFeedback.failed}</span>
      )}
    </button>
  );
}
