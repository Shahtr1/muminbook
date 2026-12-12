import { useId } from 'react';
import { SVG, type IconProps } from './SVG';

const rearWall = 'M5 10 11 4h42l6 6-7 54H12Z';
const frontWall = 'M5 10h54l-7 50H12Z';
const recycleArrows =
  'M22.7 28.2 25 23.5q.9-1.8 3-1.8h9.5q1.6 0 2.4 1.5l2.1 4 2.1-1.3-2.9 9-9.1-2.7 2.5-1.4-2.6-5.1-3.1 6.1Z M16 35l9-3 3.3 9-2.7-1.3-1.7 3.2h5v7.4h-5.4q-2.1 0-3.2-1.8l-3.8-7.3q-.7-1.5.1-3.1l1.1-2.1Z M47.7 35.5l2.6 4.8q.7 1.3 0 2.7l-3.6 5.9q-.8 1.4-2.4 1.4h-6v3l-6.6-6.6 6.6-6.6v2.8h4.8l-2.1-3.6Z';

export const TrashSVG = ({
  activeColor = 'brand.500',
  dimensions = '25px',
  empty = true,
  monochrome = false,
  ...props
}: IconProps & { empty?: boolean; monochrome?: boolean }) => {
  const id = useId();
  const insideId = `${id}-inside`;
  const glassId = `${id}-glass`;

  return (
    <SVG
      {...props}
      dimensions={dimensions}
      activeColor={activeColor}
      viewBox="0 0 64 64"
    >
      <g color={monochrome ? 'inherit' : 'var(--chakra-colors-brand-500)'}>
        <defs>
          <linearGradient id={insideId} x2="100%" y2="100%">
            <stop stopColor="currentColor" stopOpacity=".16" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".48" />
          </linearGradient>
          <linearGradient id={glassId} x2="84%" y2="100%">
            <stop stopColor="currentColor" stopOpacity=".64" />
            <stop offset=".5" stopColor="currentColor" stopOpacity=".52" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".56" />
          </linearGradient>
        </defs>
        <g transform="translate(0 1) scale(1 .96)">
          <path
            d={rearWall}
            fill={`url(#${insideId})`}
            stroke="currentColor"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {!empty && (
            <g
              strokeLinejoin="round"
              stroke="currentColor"
              strokeOpacity=".36"
              strokeWidth=".7"
            >
              <path
                d="m10 2 9 1 5 5 4-7 9 5 7-4 1 7 4 2 3-9 4 10-5 14 4 5-7 14 2 10-7 5H19l-5-5 2-6-4-8 2-7-5-8 4-9Z"
                fill="color-mix(in srgb, currentColor 38%, white)"
              />
              <path
                d="m10 2 6 10 9-4-2 9-10 2Z M28 1l-2 12 10 2 5-7-5 3Z M44 2l-6 10 8 2 3-4Z M52 2l-1 12 5-2Z M13 20l9-4 7 5-10 5 3 8-8 1-5-8Z M47 17l7 6-7 9-5-8Z M50 35l-9 4 7 7 2 9-10 3 4-12-9 4-9-3 4 10-10 3-6-5 4-5-5-9 6-4 6 6 8-6 8-3Z"
                fill="color-mix(in srgb, currentColor 65%, white)"
              />
              <path
                d="m16 12 8 3 5-3 12 5-7 5-8-4-6 4Z M14 35l9-4-3 8 7 5-10 6 3 6-6-1 2-6-4-8Z M34 45l7 4-2 9-8 2 3-7-6-3Z M46 45l4 10-7 5 2-7Z"
                fill="color-mix(in srgb, currentColor 20%, white)"
              />
            </g>
          )}
          <path
            d={frontWall}
            fill={`url(#${glassId})`}
            stroke="currentColor"
            strokeOpacity=".85"
            strokeLinejoin="round"
          />
          <path d="M12 60l4-5h32l4 5v4H12Z" fill="currentColor" opacity=".64" />
          <path
            d="M12 60h40M5 10h54"
            fill="none"
            stroke="color-mix(in srgb, currentColor 55%, white)"
            strokeWidth=".8"
          />
          <path
            d={recycleArrows}
            fill="color-mix(in srgb, currentColor 34%, black)"
            fillOpacity=".92"
          />
        </g>
      </g>
    </SVG>
  );
};
