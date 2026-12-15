import { useId, type CSSProperties } from 'react';

const width = 244;
const height = 86;
const top = 48;
const strands = [
  [0, 2, 9, 6, 18, 30, 17, 23, 12, 4, 0],
  [0, 3, 6, 16, 12, 21, 36, 18, 10, 5, 0],
  [0, 4, 11, 5, 15, 34, 22, 12, 16, 6, 0],
  [0, 1, 5, 13, 25, 16, 29, 23, 10, 2, 0],
  [0, 2, 7, 4, 16, 24, 13, 18, 7, 4, 0],
  [0, 2, 4, 9, 18, 12, 19, 11, 14, 5, 0],
];

function strandPath(peaks: number[], index: number, amplitude: number) {
  const edge = 1.5 + (index % 3) * 1.25;
  const start = edge + 7;
  const end = width - start;
  const topEdge = top + edge;
  const bottomEdge = height - edge;
  const step = (end - start) / (peaks.length - 1);
  const tangent = step * 0.47;
  const wave = peaks.slice(1).map((peak, position) => {
    const x = start + step * position;
    const fromY = topEdge - peaks[position] * amplitude;
    const toY = topEdge - peak * amplitude;
    return `C${x + tangent} ${fromY} ${x + step - tangent} ${toY} ${x + step} ${toY}`;
  });
  const bottomBend = index % 2 === 0 ? 3 : -1;

  return [
    `M${start} ${topEdge}`,
    ...wave,
    `Q${width - edge} ${topEdge} ${width - edge} ${topEdge + 7}`,
    `L${width - edge} ${bottomEdge - 7}`,
    `Q${width - edge} ${bottomEdge} ${end} ${bottomEdge}`,
    `C${width * 0.7} ${bottomEdge - bottomBend} ${width * 0.35} ${bottomEdge - 1} ${start} ${bottomEdge}`,
    `Q${edge} ${bottomEdge} ${edge} ${bottomEdge - 7}`,
    `L${edge} ${topEdge + 7}`,
    `Q${edge} ${topEdge} ${start} ${topEdge}Z`,
  ].join(' ');
}

const wires = strands.map((peaks, index) => ({
  path: strandPath(peaks, index, 0.95),
  delay: `${-0.29 * index}s`,
  style: {
    '--window-tab-wave-low': `path('${strandPath(peaks, index, 0.48)}')`,
    '--window-tab-wave-high': `path('${strandPath(peaks, index, 1.12)}')`,
  } as CSSProperties,
}));

export function WindowTabAudioWave() {
  const maskId = useId();

  return (
    <svg
      className="window-tab-audio-wave"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        {wires.map(({ path, delay, style }, index) => (
          <path
            key={path}
            id={`${maskId}-wire-${index}`}
            className="window-tab-audio-wire"
            d={path}
            style={{ ...style, animationDelay: delay }}
          />
        ))}
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={width}
          height={height}
        >
          <g fill="none" stroke="white" strokeLinecap="round">
            {wires.map(({ path, delay }, index) => (
              <g key={path}>
                <use
                  href={`#${maskId}-wire-${index}`}
                  strokeWidth="0.95"
                  opacity="0.42"
                />
                <use
                  href={`#${maskId}-wire-${index}`}
                  className="window-tab-audio-current"
                  strokeWidth="1.4"
                  style={{ animationDelay: delay }}
                />
              </g>
            ))}
          </g>
        </mask>
      </defs>
      <foreignObject width={width} height={height} mask={`url(#${maskId})`}>
        <span className="window-tab-audio-wave-paint" />
      </foreignObject>
    </svg>
  );
}
