import { useId } from 'react';
import colors from '../theme/colors';
import { SVG, type IconProps } from './SVG';

const rearWall =
  'M5 19c9 2 20-1 28-6 5-3 7-7 12-9 6-2 13 0 15 5 2 5 0 10-3 14l-8 27H14Z M45.5 9.2a5.2 2.9 12 1 0 10.2 2.2 5.2 2.9 12 1 0-10.2-2.2Z';
const frontWall =
  'M4 20C2.8 14 4 9 8 7.5c5-2 9 2 13 6C27 20 33.5 24 41 23c8-1 15-4.5 19.5-11L53 47c-1 5-5 9-13 12-10 3.5-23 3.5-29-2-2-2-2.5-6-3-10Z M7.3 14a5 3.2 28 1 0 8.8 4.7 5 3.2 28 1 0-8.8-4.7Z';
const recycleArrow =
  'M22 40.5a11.2 11.2 0 0 1 17-9l3.2-3.2.3 11.4-11.5.7 3.8-3.8a7.6 7.6 0 0 0-12 4.3c-.1.6-.8.4-.8-.4Z';

const { brand } = colors;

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
  const paperOutline = monochrome ? 'currentColor' : brand[600];

  return (
    <SVG
      {...props}
      dimensions={dimensions}
      activeColor={activeColor}
      viewBox="0 0 64 64"
    >
      {!monochrome && (
        <defs>
          <linearGradient id={insideId} x1="90%" y1="0%" x2="10%" y2="90%">
            <stop stopColor={brand[200]} />
            <stop offset=".5" stopColor={brand[500]} />
            <stop offset="1" stopColor={brand[700]} />
          </linearGradient>
          <linearGradient id={glassId} x1="65%" y1="12%" x2="23%" y2="100%">
            <stop stopColor={brand[50]} />
            <stop offset=".58" stopColor={brand[100]} />
            <stop offset="1" stopColor={brand[400]} />
          </linearGradient>
        </defs>
      )}
      <path
        d={rearWall}
        fillRule="evenodd"
        fill={monochrome ? 'currentColor' : `url(#${insideId})`}
        fillOpacity={monochrome ? 0.34 : undefined}
      />
      {!empty && (
        <g stroke={paperOutline} strokeWidth=".9" strokeLinejoin="round">
          {/* Stagger the sheets so their corners remain visible above the rim. */}
          <path
            d="m12 14 5-8 10 5-3 13Z M27 10l2-8 10 2 3 5-3 13-11-2Z M43 17l4-4 7 2-3 9-10 2Z"
            fill={monochrome ? undefined : brand[100]}
          />
          <path
            d="m17 18 3-9 11 4-2 12Z M34 19l4-13 7 2 2 4-3 13Z"
            fill={monochrome ? undefined : '#fff'}
          />
          <path
            d="m23 19 6-7 7 4 1 10-12-1Z M34 25l4-11 8 3 1 4-4 6Z M44 24l4-6 7 3-5 6Z"
            fill={monochrome ? undefined : brand[50]}
          />
          {!monochrome && (
            <path
              d="m21.5 13 4 1.5m-5 1 3.5 1.3m6.5-11 5.5 1.2m-6 1.3 3.5.8m5.7 8 3.6 1.2m-4.4 1 4.2 1.5"
              fill="none"
              stroke={brand[400]}
              strokeLinecap="round"
            />
          )}
        </g>
      )}
      <path
        d={frontWall}
        fillRule="evenodd"
        fill={monochrome ? 'currentColor' : `url(#${glassId})`}
        fillOpacity={monochrome ? 0.15 : undefined}
        stroke={monochrome ? 'currentColor' : brand[600]}
        strokeWidth={monochrome ? 2 : 0.8}
        strokeLinejoin="round"
      />
      {!monochrome && (
        <path
          d="M11.7 55.7c2.5-5.5 10.2-8 19.3-9.2 8.5-1 17 .2 21 2.7-2 4.2-6.4 7.3-12.2 9.5-10.2 3.5-22.5 3.2-28.1-3Z"
          fill={brand[50]}
          fillOpacity=".48"
          stroke={brand[50]}
          strokeOpacity=".65"
          strokeWidth=".7"
        />
      )}
      <path d={recycleArrow} fill={monochrome ? 'currentColor' : undefined} />
      <path
        d={recycleArrow}
        fill={monochrome ? 'currentColor' : undefined}
        transform="rotate(180 32.5 41.5)"
      />
    </SVG>
  );
};
