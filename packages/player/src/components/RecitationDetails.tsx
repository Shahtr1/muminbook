import type { Recitation } from '../catalog';

export function RecitationMark({ track }: { track?: Recitation }) {
  return (
    <div className="player-mark" aria-hidden="true">
      {track ? (
        <>
          <span lang="ar" dir="rtl">
            {track.arabic}
          </span>
          <small>
            {String(track.surah).padStart(3, '0')} ·{' '}
            {track.reciter.split(' ').at(-1)}
          </small>
        </>
      ) : (
        <span lang="ar" dir="rtl">
          القرآن
        </span>
      )}
    </div>
  );
}

export function RecitationDetails({ track }: { track?: Recitation }) {
  return (
    <span className="player-details">
      <strong>{track?.title ?? 'No recitation selected'}</strong>
      {track && <span>{track.reciter}</span>}
    </span>
  );
}
