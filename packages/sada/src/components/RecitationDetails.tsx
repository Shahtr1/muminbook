import type { Recitation } from '../library/catalog';
import type { ReactNode } from 'react';

export function RecitationMark({ track }: { track?: Recitation }) {
  return (
    <div className="sada-mark" aria-hidden="true">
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

export function RecitationDetails({
  track,
  trailing,
}: {
  track?: Recitation;
  trailing?: ReactNode;
}) {
  return (
    <span className="sada-details">
      <strong>{track?.title ?? 'No recitation selected'}</strong>
      {track &&
        (trailing ? (
          <span className="sada-track-meta">
            <span className="sada-track-reciter">{track.reciter}</span>
            {trailing}
          </span>
        ) : (
          <span>{track.reciter}</span>
        ))}
    </span>
  );
}
