import type { CSSProperties } from 'react';
import './windowTabAudioIndicator.css';

const barHeights = [
  2, 4, 7, 10, 8, 5, 7, 4, 3, 5, 4, 7, 5, 4, 6, 8, 6, 5, 8, 13, 17, 11, 7, 5, 8,
  6, 4, 6, 7, 5, 4, 3, 5, 6, 4, 3, 5, 8, 7, 4, 2,
];

const bars = barHeights.map(
  (height, index) =>
    ({
      '--window-tab-audio-bar-height': `${height}px`,
      '--window-tab-audio-bar-position': `${(index / (barHeights.length - 1)) * 100}%`,
      '--window-tab-audio-bar-delay': `${-((index * 149) % 920)}ms`,
    }) as CSSProperties
);

export function WindowTabAudioIndicator() {
  return (
    <span
      className="window-tab-audio"
      aria-hidden="true"
      data-window-tab-audio=""
    >
      <span
        className="window-tab-audio-bars"
        style={{ '--window-tab-audio-bar-count': bars.length } as CSSProperties}
      >
        {bars.map((style, index) => (
          <span key={index} style={style} />
        ))}
      </span>
    </span>
  );
}
